import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InvoiceStatus, InvoiceType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { SequencesService } from '../sequences/sequences.service';
import { ChangeInvoiceStatusDto, CreateInvoiceDto, RecordPaymentDto } from './invoices.dto';

@Injectable()
export class InvoicesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sequences: SequencesService,
  ) {}

  list(branchId: string) {
    return this.prisma.invoice.findMany({
      where: { branchId },
      include: { client: true, contract: { select: { id: true, number: true } }, _count: { select: { items: true, payments: true } } },
      orderBy: { issueDate: 'desc' },
    });
  }

  async get(branchId: string, id: string) {
    const invoice = await this.prisma.invoice.findFirst({
      where: { id, branchId },
      include: { client: true, contract: true, serviceConfirmation: true, items: true, payments: true, documents: true },
    });
    if (!invoice) throw new NotFoundException('Invoice not found.');
    return invoice;
  }

  async create(branchId: string, dto: CreateInvoiceDto) {
    await this.assertReferences(branchId, dto);
    const prefix = dto.type === InvoiceType.SALES ? 'INV' : dto.type === InvoiceType.PURCHASE ? 'PINV' : dto.type === InvoiceType.CREDIT_NOTE ? 'CN' : 'DN';
    const number = await this.sequences.next(branchId, `INVOICE:${dto.type}`, prefix);
    const items = dto.items.map((item) => {
      const taxRate = item.taxRate ?? 15;
      const lineSubtotal = item.quantity * item.unitPrice;
      const lineTax = lineSubtotal * taxRate / 100;
      return { ...item, taxRate, lineSubtotal, lineTax, lineTotal: lineSubtotal + lineTax };
    });
    const subtotal = items.reduce((sum, item) => sum + item.lineSubtotal, 0);
    const taxTotal = items.reduce((sum, item) => sum + item.lineTax, 0);
    return this.prisma.invoice.create({
      data: {
        branchId,
        clientId: dto.clientId,
        contractId: dto.contractId,
        serviceConfirmationId: dto.serviceConfirmationId,
        type: dto.type,
        number,
        issueDate: new Date(dto.issueDate),
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
        notes: dto.notes,
        subtotal,
        taxTotal,
        grandTotal: subtotal + taxTotal,
        items: { create: items },
      },
      include: { client: true, items: true },
    });
  }

  private async assertReferences(branchId: string, dto: CreateInvoiceDto) {
    if (dto.clientId) {
      const client = await this.prisma.client.findFirst({ where: { id: dto.clientId, branchId } });
      if (!client) throw new BadRequestException('Client is not available in this branch.');
    }
    if (dto.contractId) {
      const contract = await this.prisma.contract.findFirst({ where: { id: dto.contractId, branchId } });
      if (!contract) throw new BadRequestException('Contract is not available in this branch.');
      if (dto.clientId && contract.clientId !== dto.clientId) {
        throw new BadRequestException('Contract and client do not match.');
      }
    }
    if (dto.serviceConfirmationId) {
      const confirmation = await this.prisma.serviceConfirmation.findFirst({
        where: { id: dto.serviceConfirmationId, contract: { branchId } },
      });
      if (!confirmation) throw new BadRequestException('Service confirmation is not available in this branch.');
      if (dto.contractId && confirmation.contractId !== dto.contractId) {
        throw new BadRequestException('Service confirmation and contract do not match.');
      }
    }
  }

  async createFromConfirmation(branchId: string, confirmationId: string) {
    const confirmation = await this.prisma.serviceConfirmation.findFirst({
      where: { id: confirmationId, contract: { branchId }, status: 'APPROVED' },
      include: { contract: true, client: true },
    });
    if (!confirmation) throw new BadRequestException('Approved service confirmation not found.');
    const existing = await this.prisma.invoice.findFirst({ where: { serviceConfirmationId: confirmation.id, type: InvoiceType.SALES, status: { not: InvoiceStatus.CANCELLED } } });
    if (existing) throw new BadRequestException('An invoice already exists for this service confirmation.');
    const quantity = Math.max(confirmation.actualShifts, 1);
    const rate = Number(confirmation.contract.contractValue) / 12 / quantity;
    return this.create(branchId, {
      type: InvoiceType.SALES,
      clientId: confirmation.clientId,
      contractId: confirmation.contractId,
      serviceConfirmationId: confirmation.id,
      issueDate: new Date().toISOString(),
      dueDate: new Date(Date.now() + confirmation.client.paymentTermsDays * 24 * 60 * 60 * 1000).toISOString(),
      notes: `فاتورة عن فترة الخدمة ${confirmation.periodStart.toISOString().slice(0, 10)} إلى ${confirmation.periodEnd.toISOString().slice(0, 10)}`,
      items: [{ description: 'خدمات حراسة أمنية معتمدة', quantity, unit: 'وردية', unitPrice: rate, taxRate: 15 }],
    });
  }

  async changeStatus(branchId: string, id: string, dto: ChangeInvoiceStatusDto) {
    await this.get(branchId, id);
    return this.prisma.invoice.update({ where: { id }, data: { status: dto.status } });
  }

  async recordPayment(branchId: string, id: string, dto: RecordPaymentDto) {
    const invoice = await this.get(branchId, id);
    const newPaid = Number(invoice.paidAmount) + dto.amount;
    if (newPaid > Number(invoice.grandTotal) + 0.01) throw new BadRequestException('Payment exceeds the invoice balance.');
    const paymentNumber = await this.sequences.next(branchId, 'PAYMENT', 'PAY');
    return this.prisma.$transaction(async (tx) => {
      const payment = await tx.payment.create({
        data: {
          branchId,
          invoiceId: invoice.id,
          number: paymentNumber,
          paidAt: new Date(dto.paidAt),
          amount: dto.amount,
          method: dto.method,
          reference: dto.reference,
        },
      });
      await tx.invoice.update({
        where: { id: invoice.id },
        data: {
          paidAmount: newPaid,
          status: newPaid >= Number(invoice.grandTotal) ? InvoiceStatus.PAID : InvoiceStatus.PARTIALLY_PAID,
        },
      });
      return payment;
    });
  }
}
