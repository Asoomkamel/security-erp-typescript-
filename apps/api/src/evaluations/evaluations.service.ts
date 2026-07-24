import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateEvaluationDto } from './evaluations.dto';

@Injectable()
export class EvaluationsService {
  constructor(private readonly prisma: PrismaService) {}

  list(branchId: string) {
    return this.prisma.guardEvaluation.findMany({
      where: { worker: { branchId } },
      include: {
        worker: { select: { id: true, employeeNo: true, fullName: true, workerType: true } },
        serviceConfirmation: { include: { client: { select: { name: true } }, site: { select: { name: true } } } },
      },
      orderBy: { evaluationDate: 'desc' },
    });
  }

  async create(branchId: string, dto: CreateEvaluationDto) {
    const worker = await this.prisma.worker.findFirst({ where: { id: dto.workerId, branchId } });
    if (!worker) throw new BadRequestException('Worker is not available in this branch.');
    if (dto.serviceConfirmationId) {
      const confirmation = await this.prisma.serviceConfirmation.findFirst({
        where: { id: dto.serviceConfirmationId, contract: { branchId } },
      });
      if (!confirmation) throw new BadRequestException('Service confirmation is not available in this branch.');
    }
    const scores = [dto.punctuality, dto.appearance, dto.conduct, dto.instructionCompliance, dto.responsiveness];
    const overallRating = scores.reduce((sum, score) => sum + score, 0) / scores.length;
    return this.prisma.guardEvaluation.create({
      data: {
        ...dto,
        evaluationDate: new Date(dto.evaluationDate),
        overallRating,
        replacementRequested: dto.replacementRequested ?? false,
      },
      include: { worker: true, serviceConfirmation: true },
    });
  }
}
