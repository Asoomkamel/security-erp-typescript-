import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SequencesService } from '../sequences/sequences.service';
import { ChangeContractStatusDto, CreateContractDto } from './contracts.dto';

@Injectable()
export class ContractsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sequences: SequencesService,
  ) {}

  list(branchId: string) {
    return this.prisma.contract.findMany({
      where: { branchId },
      include: {
        client: true,
        _count: { select: { sites: true, schedules: true, invoices: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async get(branchId: string, id: string) {
    const contract = await this.prisma.contract.findFirst({
      where: { id, branchId },
      include: {
        client: true,
        quotation: true,
        sites: { include: { site: true } },
        amendments: { orderBy: { createdAt: 'desc' } },
        schedules: { include: { site: true, worker: true }, orderBy: { startsAt: 'desc' }, take: 50 },
        invoices: { orderBy: { issueDate: 'desc' }, take: 20 },
        documents: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!contract) throw new NotFoundException('Contract not found.');
    return contract;
  }

  async create(branchId: string, dto: CreateContractDto) {
    const client = await this.prisma.client.findFirst({ where: { id: dto.clientId, branchId, isActive: true } });
    if (!client) throw new BadRequestException('Client is not available in this branch.');
    const startDate = new Date(dto.startDate);
    const endDate = new Date(dto.endDate);
    if (startDate >= endDate) throw new BadRequestException('Contract end date must be after its start date.');
    const number = await this.sequences.next(branchId, 'CONTRACT', 'CON');
    return this.prisma.contract.create({
      data: {
        branchId,
        clientId: dto.clientId,
        number,
        title: dto.title,
        startDate,
        endDate,
        billingCycle: dto.billingCycle ?? 'MONTHLY',
        contractValue: dto.contractValue,
        terms: dto.terms,
      },
      include: { client: true },
    });
  }

  async changeStatus(branchId: string, id: string, dto: ChangeContractStatusDto) {
    await this.get(branchId, id);
    return this.prisma.contract.update({
      where: { id },
      data: {
        status: dto.status,
        approvedAt: dto.status === 'ACTIVE' ? new Date() : undefined,
      },
    });
  }
}
