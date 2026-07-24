import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { CurrentUser, type AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CreateEvaluationDto } from './evaluations.dto';
import { EvaluationsService } from './evaluations.service';

@ApiTags('Guard evaluations')
@ApiCookieAuth('access_token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('evaluations')
export class EvaluationsController {
  constructor(private readonly evaluations: EvaluationsService) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.evaluations.list(user.branchId!);
  }

  @Post()
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.MANAGER, Role.HR, Role.OPERATIONS)
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateEvaluationDto) {
    return this.evaluations.create(user.branchId!, dto);
  }
}
