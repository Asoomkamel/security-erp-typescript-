import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  record(input: {
    branchId?: string | null;
    userId?: string | null;
    action: string;
    entityType: string;
    entityId?: string | null;
    oldValues?: Prisma.InputJsonValue;
    newValues?: Prisma.InputJsonValue;
    ipAddress?: string;
    userAgent?: string;
  }) {
    return this.prisma.auditLog.create({ data: input });
  }

  list(branchId: string, take = 100) {
    return this.prisma.auditLog.findMany({
      where: { branchId },
      include: { user: { select: { id: true, fullName: true, email: true } } },
      orderBy: { createdAt: 'desc' },
      take: Math.min(take, 500),
    });
  }
}
