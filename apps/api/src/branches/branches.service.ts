import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { CreateBranchDto, UpdateBranchDto } from './branches.dto';

@Injectable()
export class BranchesService {
  constructor(private readonly prisma: PrismaService) {}

  list(user: AuthenticatedUser) {
    return this.prisma.branch.findMany({
      where: user.role === Role.SUPER_ADMIN ? {} : { id: user.branchId ?? '__none__' },
      include: {
        _count: { select: { users: true, clients: true, workers: true, contracts: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async create(dto: CreateBranchDto) {
    const code = dto.code.trim().toUpperCase();
    const exists = await this.prisma.branch.findUnique({ where: { code } });
    if (exists) throw new BadRequestException('Branch code already exists.');
    return this.prisma.branch.create({
      data: { code, name: dto.name.trim(), isActive: dto.isActive ?? true },
    });
  }

  async update(id: string, dto: UpdateBranchDto) {
    const branch = await this.prisma.branch.findUnique({ where: { id } });
    if (!branch) throw new NotFoundException('Branch not found.');
    return this.prisma.branch.update({
      where: { id },
      data: {
        ...(dto.code !== undefined ? { code: dto.code.trim().toUpperCase() } : {}),
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
    });
  }
}
