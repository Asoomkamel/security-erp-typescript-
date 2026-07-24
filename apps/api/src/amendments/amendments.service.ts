import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { ApprovalStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { SequencesService } from '../sequences/sequences.service';
import { ChangeAmendmentStatusDto, CreateAmendmentDto } from './amendments.dto';

@Injectable()
export class AmendmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sequences: SequencesService,
  ) {}

  list(branchId: string) {
    return this.prisma.contractAmendment.findMany({
      where: { contract: { branchId } },
      include: { contract: { include: { client: true } }, _count: { select: { documents: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(branchId: string, dto: CreateAmendmentDto) {
    const contract = await this.prisma.contract.findFirst({ where: { id: dto.contractId, branchId } });
    if (!contract) throw new BadRequestException('Contract is not available in this branch.');
    const number = await this.sequences.next(branchId, 'CONTRACT_AMENDMENT', 'AMD');
    return this.prisma.contractAmendment.create({
      data: {
        contractId: contract.id,
        number,
        title: dto.title,
        effectiveDate: new Date(dto.effectiveDate),
        financialImpact: dto.financialImpact ?? 0,
        reason: dto.reason,
        details: dto.details as any,
      },
      include: { contract: { include: { client: true } } },
    });
  }

  async changeStatus(branchId: string, id: string, dto: ChangeAmendmentStatusDto) {
    const amendment = await this.prisma.contractAmendment.findFirst({
      where: { id, contract: { branchId } },
    });
    if (!amendment) throw new NotFoundException('Contract amendment not found.');
    if (amendment.status === ApprovalStatus.CANCELLED) {
      throw new BadRequestException('Cancelled amendments cannot change status.');
    }
    return this.prisma.contractAmendment.update({
      where: { id },
      data: {
        status: dto.status,
        approvedAt: dto.status === ApprovalStatus.APPROVED ? new Date() : undefined,
      },
    });
  }
}
