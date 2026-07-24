import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ContractStatus, QuotationStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { SequencesService } from '../sequences/sequences.service';
import { ChangeQuotationStatusDto, ConvertQuotationDto, CreateQuotationDto } from './quotations.dto';
import { calculateQuotationTotals } from './quotation-totals';

@Injectable()
export class QuotationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sequences: SequencesService,
  ) {}

  list(branchId: string) {
    return this.prisma.quotation.findMany({
      where: { branchId },
      include: { client: true, _count: { select: { items: true } }, contract: { select: { id: true, number: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async get(branchId: string, id: string) {
    const quotation = await this.prisma.quotation.findFirst({
      where: { id, branchId },
      include: { client: true, items: true, contract: true, documents: { orderBy: { createdAt: 'desc' } } },
    });
    if (!quotation) throw new NotFoundException('Quotation not found.');
    return quotation;
  }

  async create(branchId: string, dto: CreateQuotationDto) {
    const client = await this.prisma.client.findFirst({ where: { id: dto.clientId, branchId, isActive: true } });
    if (!client) throw new BadRequestException('Client is not available in this branch.');
    const number = await this.sequences.next(branchId, 'QUOTATION', 'QT');
    const totals = calculateQuotationTotals(dto.items);
    const { items, subtotal, taxTotal, grandTotal } = totals;

    return this.prisma.quotation.create({
      data: {
        branchId,
        clientId: dto.clientId,
        number,
        title: dto.title,
        validUntil: new Date(dto.validUntil),
        notes: dto.notes,
        terms: dto.terms,
        subtotal,
        taxTotal,
        grandTotal,
        items: { create: items },
      },
      include: { client: true, items: true },
    });
  }

  async changeStatus(branchId: string, id: string, dto: ChangeQuotationStatusDto) {
    const quotation = await this.get(branchId, id);
    if (quotation.status === QuotationStatus.CONVERTED) {
      throw new BadRequestException('Converted quotations cannot change status.');
    }
    return this.prisma.quotation.update({
      where: { id },
      data: {
        status: dto.status,
        acceptedAt: dto.status === QuotationStatus.ACCEPTED ? new Date() : quotation.acceptedAt,
      },
    });
  }

  async createRevision(branchId: string, id: string) {
    const quotation = await this.get(branchId, id);
    return this.prisma.quotation.create({
      data: {
        branchId,
        clientId: quotation.clientId,
        number: quotation.number,
        revision: quotation.revision + 1,
        title: quotation.title,
        validUntil: quotation.validUntil,
        currency: quotation.currency,
        subtotal: quotation.subtotal,
        taxTotal: quotation.taxTotal,
        grandTotal: quotation.grandTotal,
        notes: quotation.notes,
        terms: quotation.terms,
        items: {
          create: quotation.items.map((item) => ({
            description: item.description,
            quantity: item.quantity,
            unit: item.unit,
            unitPrice: item.unitPrice,
            taxRate: item.taxRate,
            lineSubtotal: item.lineSubtotal,
            lineTax: item.lineTax,
            lineTotal: item.lineTotal,
          })),
        },
      },
      include: { items: true },
    });
  }

  async convertToContract(branchId: string, id: string, dto: ConvertQuotationDto) {
    const quotation = await this.get(branchId, id);
    if (quotation.status !== QuotationStatus.ACCEPTED && quotation.status !== QuotationStatus.SENT) {
      throw new BadRequestException('Only accepted or sent quotations can be converted.');
    }
    if (quotation.contract) throw new BadRequestException('A contract already exists for this quotation.');
    const number = await this.sequences.next(branchId, 'CONTRACT', 'CON');
    return this.prisma.$transaction(async (tx) => {
      const contract = await tx.contract.create({
        data: {
          branchId,
          clientId: quotation.clientId,
          quotationId: quotation.id,
          number,
          title: quotation.title,
          status: ContractStatus.DRAFT,
          startDate: new Date(dto.startDate),
          endDate: new Date(dto.endDate),
          billingCycle: dto.billingCycle ?? 'MONTHLY',
          currency: quotation.currency,
          contractValue: quotation.grandTotal,
          terms: quotation.terms,
        },
      });
      await tx.quotation.update({
        where: { id: quotation.id },
        data: { status: QuotationStatus.CONVERTED, convertedAt: new Date() },
      });
      return contract;
    });
  }
}
