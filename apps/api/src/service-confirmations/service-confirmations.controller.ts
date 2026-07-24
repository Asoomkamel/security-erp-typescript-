import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '@prisma/client';
import { ChangeServiceConfirmationStatusDto, CreateServiceConfirmationDto } from './service-confirmations.dto';
import { ServiceConfirmationsService } from './service-confirmations.service';

@ApiTags('Service confirmations')
@ApiCookieAuth('access_token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('service-confirmations')
export class ServiceConfirmationsController {
  constructor(private readonly confirmations: ServiceConfirmationsService) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.confirmations.list(user.branchId!);
  }

  @Get(':id')
  get(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.confirmations.get(user.branchId!, id);
  }

  @Post()
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.MANAGER, Role.OPERATIONS)
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateServiceConfirmationDto) {
    return this.confirmations.create(user.branchId!, dto);
  }

  @Patch(':id/status')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.MANAGER, Role.OPERATIONS, Role.ACCOUNTANT)
  changeStatus(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() dto: ChangeServiceConfirmationStatusDto) {
    return this.confirmations.changeStatus(user.branchId!, id, dto);
  }
}
