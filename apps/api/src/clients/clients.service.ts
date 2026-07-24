import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SequencesService } from '../sequences/sequences.service';
import { CreateClientDto, UpdateClientDto } from './clients.dto';

@Injectable()
export class ClientsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sequences: SequencesService,
  ) {}

  async list(branchId: string, query = '', page = 1, pageSize = 20) {
    const where = {
      branchId,
      ...(query
        ? {
            OR: [
              { name: { contains: query, mode: 'insensitive' as const } },
              { legalName: { contains: query, mode: 'insensitive' as const } },
              { code: { contains: query, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.client.findMany({
        where,
        include: { _count: { select: { sites: true, contracts: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.client.count({ where }),
    ]);
    return { data, meta: { page, pageSize, total, pageCount: Math.ceil(total / pageSize) } };
  }

  async get(branchId: string, id: string) {
    const client = await this.prisma.client.findFirst({
      where: { id, branchId },
      include: {
        sites: true,
        contracts: { orderBy: { createdAt: 'desc' }, take: 10 },
        quotations: { orderBy: { createdAt: 'desc' }, take: 10 },
      },
    });
    if (!client) throw new NotFoundException('Client not found.');
    return client;
  }

  async create(branchId: string, dto: CreateClientDto) {
    const code = await this.sequences.next(branchId, 'CLIENT', 'CLI', 4, false);
    return this.prisma.client.create({
      data: {
        ...dto,
        branchId,
        code,
      },
    });
  }

  async update(branchId: string, id: string, dto: UpdateClientDto) {
    await this.get(branchId, id);
    return this.prisma.client.update({ where: { id }, data: dto });
  }
}
