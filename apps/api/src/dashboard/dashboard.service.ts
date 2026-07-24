import { Injectable } from '@nestjs/common';
import { ContractStatus, IncidentStatus, InvoiceStatus, WorkerStatus, WorkerType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async summary(branchId: string, from?: string, to?: string) {
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    const reportStart = from ? new Date(`${from}T00:00:00`) : monthStart;
    const reportEnd = to ? new Date(`${to}T23:59:59.999`) : new Date();

    const [
      activeGuards,
      guardsOnLeave,
      openIncidents,
      monthlyRevenue,
      activeContracts,
      expiringContracts,
      recentIncidents,
      schedules,
    ] = await this.prisma.$transaction([
      this.prisma.worker.count({
        where: {
          branchId,
          workerType: { in: [WorkerType.INTERNAL_GUARD, WorkerType.EXTERNAL_GUARD, WorkerType.SUPPLIER_GUARD] },
          status: WorkerStatus.ACTIVE,
        },
      }),
      this.prisma.worker.count({
        where: {
          branchId,
          workerType: { in: [WorkerType.INTERNAL_GUARD, WorkerType.EXTERNAL_GUARD, WorkerType.SUPPLIER_GUARD] },
          status: WorkerStatus.ON_LEAVE,
        },
      }),
      this.prisma.incident.count({
        where: { branchId, status: { in: [IncidentStatus.NEW, IncidentStatus.IN_REVIEW] } },
      }),
      this.prisma.invoice.aggregate({
        where: {
          branchId,
          type: 'SALES',
          issueDate: { gte: reportStart, lte: reportEnd },
          status: { not: InvoiceStatus.CANCELLED },
        },
        _sum: { grandTotal: true },
      }),
      this.prisma.contract.count({ where: { branchId, status: ContractStatus.ACTIVE } }),
      this.prisma.contract.findMany({
        where: {
          branchId,
          status: ContractStatus.ACTIVE,
          endDate: { lte: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000) },
        },
        include: { client: { select: { name: true } } },
        orderBy: { endDate: 'asc' },
        take: 6,
      }),
      this.prisma.incident.findMany({
        where: { branchId },
        include: { client: { select: { name: true } }, site: { select: { name: true } } },
        orderBy: { createdAt: 'desc' },
        take: 6,
      }),
      this.prisma.serviceSchedule.findMany({
        where: {
          contract: { branchId },
          startsAt: { gte: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000) },
        },
        select: { startsAt: true, status: true },
        take: 500,
      }),
    ]);

    const coverage = Array.from({ length: 7 }, (_, index) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - index));
      const dateKey = date.toISOString().slice(0, 10);
      const planned = schedules.filter((schedule) => schedule.startsAt.toISOString().slice(0, 10) === dateKey).length;
      const completed = schedules.filter(
        (schedule) => schedule.startsAt.toISOString().slice(0, 10) === dateKey && schedule.status === 'COMPLETED',
      ).length;
      return { date: dateKey, planned, completed };
    });

    return {
      kpis: {
        activeGuards,
        guardsOnLeave,
        openIncidents,
        monthlyRevenue: Number(monthlyRevenue._sum.grandTotal ?? 0),
        activeContracts,
      },
      coverage,
      expiringContracts,
      recentIncidents,
    };
  }
}
