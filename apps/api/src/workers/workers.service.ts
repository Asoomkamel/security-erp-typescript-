import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, WorkerStatus, WorkerType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { SequencesService } from '../sequences/sequences.service';
import { CreateWorkerDto, UpdateWorkerDto } from './workers.dto';

@Injectable()
export class WorkersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sequences: SequencesService,
  ) {}

  async list(branchId: string, query = '', type?: WorkerType, status?: WorkerStatus) {
    const where: Prisma.WorkerWhereInput = {
      branchId,
      ...(type ? { workerType: type } : {}),
      ...(status ? { status } : {}),
      ...(query
        ? {
            OR: [
              { fullName: { contains: query, mode: 'insensitive' } },
              { employeeNo: { contains: query, mode: 'insensitive' } },
              { nationalId: { contains: query, mode: 'insensitive' } },
            ],
          }
        : {}),
    };
    return this.prisma.worker.findMany({
      where,
      include: {
        provider: { select: { id: true, name: true } },
        schedules: {
          where: { startsAt: { lte: new Date() }, endsAt: { gte: new Date() } },
          include: { site: { select: { name: true } } },
          take: 1,
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async get(branchId: string, id: string) {
    const worker = await this.prisma.worker.findFirst({
      where: { id, branchId },
      include: {
        provider: true,
        schedules: { include: { site: true, contract: true }, orderBy: { startsAt: 'desc' }, take: 20 },
        evaluations: { orderBy: { evaluationDate: 'desc' }, take: 20 },
      },
    });
    if (!worker) throw new NotFoundException('Worker not found.');
    return worker;
  }

  async create(branchId: string, dto: CreateWorkerDto) {
    if (dto.providerId) {
      const provider = await this.prisma.guardProvider.findFirst({ where: { id: dto.providerId, branchId, isActive: true } });
      if (!provider) throw new NotFoundException('Guard provider not found in this branch.');
    }
    const employeeNo = await this.sequences.next(branchId, 'WORKER', 'WRK', 5, false);
    return this.prisma.worker.create({
      data: {
        branchId,
        employeeNo,
        fullName: dto.fullName,
        nationalId: dto.nationalId,
        workerType: dto.workerType,
        paymentFrequency: dto.paymentFrequency,
        payRate: dto.payRate,
        phone: dto.phone,
        email: dto.email || null,
        licenseNumber: dto.licenseNumber,
        licenseExpiry: dto.licenseExpiry ? new Date(dto.licenseExpiry) : null,
        providerId: dto.providerId,
      },
    });
  }

  async update(branchId: string, id: string, dto: UpdateWorkerDto) {
    await this.get(branchId, id);
    if (dto.providerId) {
      const provider = await this.prisma.guardProvider.findFirst({ where: { id: dto.providerId, branchId, isActive: true } });
      if (!provider) throw new NotFoundException('Guard provider not found in this branch.');
    }
    return this.prisma.worker.update({
      where: { id },
      data: {
        ...(dto.fullName !== undefined ? { fullName: dto.fullName } : {}),
        ...(dto.nationalId !== undefined ? { nationalId: dto.nationalId || null } : {}),
        ...(dto.workerType !== undefined ? { workerType: dto.workerType } : {}),
        ...(dto.paymentFrequency !== undefined ? { paymentFrequency: dto.paymentFrequency } : {}),
        ...(dto.payRate !== undefined ? { payRate: dto.payRate } : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone || null } : {}),
        ...(dto.email !== undefined ? { email: dto.email || null } : {}),
        ...(dto.licenseNumber !== undefined ? { licenseNumber: dto.licenseNumber || null } : {}),
        ...(dto.licenseExpiry !== undefined
          ? { licenseExpiry: dto.licenseExpiry ? new Date(dto.licenseExpiry) : null }
          : {}),
        ...(dto.providerId !== undefined ? { providerId: dto.providerId || null } : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
      },
    });
  }
}
