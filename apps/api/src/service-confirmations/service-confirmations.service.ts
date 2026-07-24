import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ServiceConfirmationStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ChangeServiceConfirmationStatusDto, CreateServiceConfirmationDto } from './service-confirmations.dto';

@Injectable()
export class ServiceConfirmationsService {
  constructor(private readonly prisma: PrismaService) {}

  list(branchId: string) {
    return this.prisma.serviceConfirmation.findMany({
      where: { contract: { branchId } },
      include: {
        contract: { select: { id: true, number: true, title: true } },
        client: { select: { id: true, name: true } },
        site: { select: { id: true, name: true } },
        _count: { select: { evaluations: true, invoices: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async get(branchId: string, id: string) {
    const item = await this.prisma.serviceConfirmation.findFirst({
      where: { id, contract: { branchId } },
      include: { contract: true, client: true, site: true, evaluations: { include: { worker: true } }, invoices: true, documents: true },
    });
    if (!item) throw new NotFoundException('Service confirmation not found.');
    return item;
  }

  async create(branchId: string, dto: CreateServiceConfirmationDto) {
    const contract = await this.prisma.contract.findFirst({ where: { id: dto.contractId, branchId, clientId: dto.clientId } });
    if (!contract) throw new BadRequestException('Contract and client do not match this branch.');
    if (dto.siteId) {
      const site = await this.prisma.site.findFirst({ where: { id: dto.siteId, clientId: dto.clientId } });
      if (!site) throw new BadRequestException('Site does not belong to this client.');
    }
    const periodStart = new Date(dto.periodStart);
    const periodEnd = new Date(dto.periodEnd);
    if (periodStart > periodEnd) throw new BadRequestException('Service period end must not be before its start.');
    return this.prisma.serviceConfirmation.create({
      data: {
        contractId: dto.contractId,
        clientId: dto.clientId,
        siteId: dto.siteId,
        periodStart,
        periodEnd,
        scheduledGuards: dto.scheduledGuards ?? 0,
        actualGuards: dto.actualGuards ?? 0,
        scheduledShifts: dto.scheduledShifts ?? 0,
        actualShifts: dto.actualShifts ?? 0,
        overtimeHours: dto.overtimeHours ?? 0,
        deductions: dto.deductions ?? 0,
        clientContact: dto.clientContact,
        clientFeedback: dto.clientFeedback,
        status: ServiceConfirmationStatus.RECEIVED,
      },
      include: { contract: true, client: true, site: true },
    });
  }

  async changeStatus(branchId: string, id: string, dto: ChangeServiceConfirmationStatusDto) {
    await this.get(branchId, id);
    return this.prisma.serviceConfirmation.update({
      where: { id },
      data: {
        status: dto.status,
        approvedAt: dto.status === ServiceConfirmationStatus.APPROVED ? new Date() : undefined,
      },
    });
  }
}
