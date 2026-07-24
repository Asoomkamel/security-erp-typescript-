import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SequencesService {
  constructor(private readonly prisma: PrismaService) {}

  async nextValue(
    branchId: string,
    entityType: string,
    prefix: string,
    year = 0,
  ): Promise<number> {
    const sequence = await this.prisma.numberSequence.upsert({
      where: { branchId_entityType_year: { branchId, entityType, year } },
      create: { branchId, entityType, year, prefix, current: 1 },
      update: { current: { increment: 1 }, prefix },
      select: { current: true },
    });
    return sequence.current;
  }

  async next(
    branchId: string,
    entityType: string,
    prefix: string,
    digits = 5,
    includeYear = true,
  ): Promise<string> {
    const year = includeYear ? new Date().getFullYear() : 0;
    const value = await this.nextValue(branchId, entityType, prefix, year);
    const suffix = String(value).padStart(digits, '0');
    return includeYear ? `${prefix}-${year}-${suffix}` : `${prefix}-${suffix}`;
  }
}
