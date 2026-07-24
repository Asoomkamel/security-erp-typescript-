import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import * as argon2 from 'argon2';
import { PrismaService } from '../prisma/prisma.service';
import type { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { CreateUserDto, ResetPasswordDto, UpdateUserDto } from './users.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  list(actor: AuthenticatedUser) {
    return this.prisma.user.findMany({
      where: actor.role === Role.SUPER_ADMIN ? {} : { branchId: actor.branchId ?? '__none__' },
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
        branch: { select: { id: true, code: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(actor: AuthenticatedUser, dto: CreateUserDto) {
    const branchId = actor.role === Role.SUPER_ADMIN ? dto.branchId ?? actor.branchId : actor.branchId;
    if (!branchId) throw new BadRequestException('A branch is required.');
    if (actor.role !== Role.SUPER_ADMIN && dto.role === Role.SUPER_ADMIN) {
      throw new ForbiddenException('Only a super administrator can create another super administrator.');
    }
    const branch = await this.prisma.branch.findUnique({ where: { id: branchId } });
    if (!branch?.isActive) throw new BadRequestException('The selected branch is unavailable.');
    const email = dto.email.trim().toLowerCase();
    if (await this.prisma.user.findUnique({ where: { email } })) {
      throw new BadRequestException('Email is already registered.');
    }
    return this.prisma.user.create({
      data: {
        branchId,
        fullName: dto.fullName.trim(),
        email,
        role: dto.role,
        passwordHash: await argon2.hash(dto.password),
        preference: { create: {} },
      },
      select: { id: true, fullName: true, email: true, role: true, isActive: true, branchId: true },
    });
  }

  async update(actor: AuthenticatedUser, id: string, dto: UpdateUserDto) {
    const user = await this.getEditable(actor, id);
    if (actor.role !== Role.SUPER_ADMIN && (dto.role === Role.SUPER_ADMIN || user.role === Role.SUPER_ADMIN)) {
      throw new ForbiddenException('Only a super administrator can modify super administrator accounts.');
    }
    const branchId = actor.role === Role.SUPER_ADMIN ? dto.branchId : undefined;
    return this.prisma.user.update({
      where: { id },
      data: {
        ...(dto.fullName !== undefined ? { fullName: dto.fullName.trim() } : {}),
        ...(dto.email !== undefined ? { email: dto.email.trim().toLowerCase() } : {}),
        ...(dto.role !== undefined ? { role: dto.role } : {}),
        ...(branchId !== undefined ? { branchId } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        ...(dto.password !== undefined ? { passwordHash: await argon2.hash(dto.password) } : {}),
      },
      select: { id: true, fullName: true, email: true, role: true, isActive: true, branchId: true },
    });
  }

  async resetPassword(actor: AuthenticatedUser, id: string, dto: ResetPasswordDto) {
    await this.getEditable(actor, id);
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id }, data: { passwordHash: await argon2.hash(dto.password) } }),
      this.prisma.refreshToken.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } }),
    ]);
    return { success: true };
  }

  private async getEditable(actor: AuthenticatedUser, id: string) {
    const user = await this.prisma.user.findFirst({
      where: {
        id,
        ...(actor.role === Role.SUPER_ADMIN ? {} : { branchId: actor.branchId ?? '__none__' }),
      },
    });
    if (!user) throw new NotFoundException('User not found.');
    return user;
  }
}
