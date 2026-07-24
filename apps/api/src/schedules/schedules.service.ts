import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateScheduleDto, UpdateScheduleStatusDto } from './schedules.dto';

@Injectable()
export class SchedulesService {
  constructor(private readonly prisma: PrismaService) {}

  list(branchId: string, from: Date, to: Date) {
    return this.prisma.serviceSchedule.findMany({
      where: {
        contract: { branchId },
        startsAt: { lt: to },
        endsAt: { gt: from },
      },
      include: {
        contract: { select: { id: true, number: true, title: true } },
        site: { select: { id: true, name: true } },
        worker: { select: { id: true, fullName: true, employeeNo: true, workerType: true } },
      },
      orderBy: { startsAt: 'asc' },
    });
  }

  async create(branchId: string, dto: CreateScheduleDto) {
    const startsAt = new Date(dto.startsAt);
    const endsAt = new Date(dto.endsAt);
    if (startsAt >= endsAt) throw new BadRequestException('The shift end must be after its start.');

    const contract = await this.prisma.contract.findFirst({ where: { id: dto.contractId, branchId } });
    if (!contract) throw new BadRequestException('Contract is not available in this branch.');
    const site = await this.prisma.site.findFirst({ where: { id: dto.siteId, client: { branchId } } });
    if (!site) throw new BadRequestException('Site is not available in this branch.');

    if (dto.workerId) {
      const worker = await this.prisma.worker.findFirst({ where: { id: dto.workerId, branchId, status: 'ACTIVE' } });
      if (!worker) throw new BadRequestException('Worker is not active in this branch.');
      const conflict = await this.prisma.serviceSchedule.findFirst({
        where: {
          workerId: dto.workerId,
          status: { not: 'CANCELLED' },
          startsAt: { lt: endsAt },
          endsAt: { gt: startsAt },
        },
      });
      if (conflict) {
        throw new BadRequestException({
          code: 'SCHEDULE_CONFLICT',
          message: 'The worker already has an overlapping schedule.',
          conflictId: conflict.id,
        });
      }
    }

    return this.prisma.serviceSchedule.create({
      data: {
        contractId: dto.contractId,
        siteId: dto.siteId,
        workerId: dto.workerId,
        startsAt,
        endsAt,
        shiftName: dto.shiftName,
        isReplacement: dto.isReplacement ?? false,
        notes: dto.notes,
      },
      include: { worker: true, site: true, contract: true },
    });
  }

  async updateStatus(branchId: string, id: string, dto: UpdateScheduleStatusDto) {
    const schedule = await this.prisma.serviceSchedule.findFirst({
      where: { id, contract: { branchId } },
      select: { id: true },
    });
    if (!schedule) throw new NotFoundException('Schedule not found in this branch.');

    return this.prisma.serviceSchedule.update({
      where: { id: schedule.id },
      data: { status: dto.status },
    });
  }
}
