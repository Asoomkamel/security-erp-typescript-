import { Injectable, NotFoundException } from '@nestjs/common';
import { IncidentStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { SequencesService } from '../sequences/sequences.service';
import { CreateIncidentDto, MoveIncidentDto } from './incidents.dto';

@Injectable()
export class IncidentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sequences: SequencesService,
  ) {}

  list(branchId: string) {
    return this.prisma.incident.findMany({
      where: { branchId },
      include: {
        client: { select: { id: true, name: true } },
        site: { select: { id: true, name: true } },
        worker: { select: { id: true, fullName: true } },
        assignedTo: { select: { id: true, fullName: true } },
        _count: { select: { timeline: true } },
      },
      orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async get(branchId: string, id: string) {
    const incident = await this.prisma.incident.findFirst({
      where: { id, branchId },
      include: { client: true, site: true, worker: true, timeline: { orderBy: { createdAt: 'desc' } } },
    });
    if (!incident) throw new NotFoundException('Incident not found.');
    return incident;
  }

  async create(branchId: string, createdById: string, dto: CreateIncidentDto) {
    if (dto.clientId) {
      const client = await this.prisma.client.findFirst({ where: { id: dto.clientId, branchId } });
      if (!client) throw new NotFoundException('Client not found in this branch.');
    }
    if (dto.siteId) {
      const site = await this.prisma.site.findFirst({ where: { id: dto.siteId, client: { branchId } } });
      if (!site) throw new NotFoundException('Site not found in this branch.');
    }
    if (dto.workerId) {
      const worker = await this.prisma.worker.findFirst({ where: { id: dto.workerId, branchId } });
      if (!worker) throw new NotFoundException('Worker not found in this branch.');
    }
    const number = await this.sequences.next(branchId, 'INCIDENT', 'INC');
    return this.prisma.incident.create({
      data: {
        branchId,
        createdById,
        number,
        title: dto.title,
        description: dto.description,
        priority: dto.priority,
        clientId: dto.clientId,
        siteId: dto.siteId,
        workerId: dto.workerId,
        timeline: { create: [{ eventType: 'CREATED', message: 'Incident created.' }] },
      },
    });
  }

  async move(branchId: string, id: string, actorId: string, dto: MoveIncidentDto) {
    const incident = await this.get(branchId, id);
    const resolvedAt = (dto.status === IncidentStatus.RESOLVED || dto.status === IncidentStatus.CLOSED)
      ? new Date()
      : incident.resolvedAt;
    return this.prisma.incident.update({
      where: { id },
      data: {
        status: dto.status,
        resolvedAt,
        timeline: {
          create: {
            eventType: 'STATUS_CHANGED',
            message: dto.note ?? `Status changed to ${dto.status}.`,
            metadata: { actorId, previousStatus: incident.status, status: dto.status },
          },
        },
      },
      include: { timeline: { orderBy: { createdAt: 'desc' } } },
    });
  }
}
