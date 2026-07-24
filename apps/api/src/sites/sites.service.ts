import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { SequencesService } from '../sequences/sequences.service';
import { CreateSiteDto } from './sites.dto';

@Injectable()
export class SitesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sequences: SequencesService,
  ) {}

  list(branchId: string) {
    return this.prisma.site.findMany({
      where: { client: { branchId } },
      include: { client: { select: { id: true, name: true } }, _count: { select: { schedules: true, contractSites: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(branchId: string, clientId: string, dto: CreateSiteDto) {
    const client = await this.prisma.client.findFirst({ where: { id: clientId, branchId } });
    if (!client) throw new NotFoundException('Client not found.');
    const code = await this.sequences.next(branchId, `SITE:${clientId}`, 'SITE', 4, false);
    return this.prisma.site.create({
      data: { clientId, code, ...dto },
    });
  }
}
