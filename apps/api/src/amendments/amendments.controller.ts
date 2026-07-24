import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { CurrentUser, type AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { AmendmentsService } from './amendments.service';
import { ChangeAmendmentStatusDto, CreateAmendmentDto } from './amendments.dto';

@ApiTags('Contract amendments')
@ApiCookieAuth('access_token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('amendments')
export class AmendmentsController {
  constructor(private readonly amendments: AmendmentsService) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.amendments.list(user.branchId!);
  }

  @Post()
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.MANAGER, Role.OPERATIONS, Role.ACCOUNTANT)
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateAmendmentDto) {
    return this.amendments.create(user.branchId!, dto);
  }

  @Patch(':id/status')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.MANAGER)
  changeStatus(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() dto: ChangeAmendmentStatusDto) {
    return this.amendments.changeStatus(user.branchId!, id, dto);
  }
}
