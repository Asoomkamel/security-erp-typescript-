import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { SettlementStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { SequencesService } from '../sequences/sequences.service';
import { ChangeSettlementStatusDto, CreateSettlementDto } from './settlements.dto';

@Injectable()
export class SettlementsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sequences: SequencesService,
  ) {}

  list(branchId: string) {
    return this.prisma.settlement.findMany({
      where: { branchId },
      include: { provider: true, _count: { select: { lines: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async get(branchId: string, id: string) {
    const settlement = await this.prisma.settlement.findFirst({
      where: { id, branchId },
      include: { provider: true, lines: { include: { worker: true } }, documents: true },
    });
    if (!settlement) throw new NotFoundException('Settlement not found.');
    return settlement;
  }

  async create(branchId: string, dto: CreateSettlementDto) {
    if (dto.providerId) {
      const provider = await this.prisma.guardProvider.findFirst({ where: { id: dto.providerId, branchId, isActive: true } });
      if (!provider) throw new BadRequestException('Guard provider is not available in this branch.');
    }
    const workerIds = dto.lines.map((line) => line.workerId).filter((id): id is string => Boolean(id));
    if (workerIds.length) {
      const workerCount = await this.prisma.worker.count({ where: { id: { in: workerIds }, branchId } });
      if (workerCount !== new Set(workerIds).size) throw new BadRequestException('One or more workers are outside this branch.');
    }
    const periodStart = new Date(dto.periodStart);
    const periodEnd = new Date(dto.periodEnd);
    if (periodStart > periodEnd) throw new BadRequestException('Settlement period is invalid.');
    const number = await this.sequences.next(branchId, 'SETTLEMENT', 'SET');
    const lines = dto.lines.map((line) => ({ ...line, amount: line.quantity * line.rate }));
    const subtotal = lines.reduce((sum, line) => sum + line.amount, 0);
    const deductions = dto.deductions ?? 0;
    return this.prisma.settlement.create({
      data: {
        branchId,
        providerId: dto.providerId,
        number,
        periodStart,
        periodEnd,
        subtotal,
        deductions,
        netAmount: Math.max(0, subtotal - deductions),
        lines: { create: lines },
      },
      include: { provider: true, lines: true },
    });
  }

  async changeStatus(branchId: string, id: string, dto: ChangeSettlementStatusDto) {
    await this.get(branchId, id);
    return this.prisma.settlement.update({
      where: { id },
      data: {
        status: dto.status,
        approvedAt: dto.status === SettlementStatus.APPROVED ? new Date() : undefined,
      },
    });
  }
}
