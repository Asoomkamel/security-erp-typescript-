import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '@prisma/client';
import { CurrentUser, AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { SitesService } from './sites.service';
import { CreateSiteDto } from './sites.dto';

@ApiTags('Sites')
@ApiCookieAuth('access_token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class SitesController {
  constructor(private readonly sites: SitesService) {}

  @Get('sites')
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.sites.list(user.branchId!);
  }

  @Post('clients/:clientId/sites')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.MANAGER, Role.OPERATIONS)
  create(@CurrentUser() user: AuthenticatedUser, @Param('clientId') clientId: string, @Body() dto: CreateSiteDto) {
    return this.sites.create(user.branchId!, clientId, dto);
  }
}
