import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProviderDto } from './providers.dto';

@Injectable()
export class ProvidersService {
  constructor(private readonly prisma: PrismaService) {}

  list(branchId: string) {
    return this.prisma.guardProvider.findMany({
      where: { branchId },
      include: { _count: { select: { workers: true, settlements: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  create(branchId: string, dto: CreateProviderDto) {
    return this.prisma.guardProvider.create({
      data: {
        branchId,
        ...dto,
        licenseExpiry: dto.licenseExpiry ? new Date(dto.licenseExpiry) : null,
      },
    });
  }
}
