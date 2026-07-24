import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '@prisma/client';
import { CurrentUser, AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { QuotationsService } from './quotations.service';
import { ChangeQuotationStatusDto, ConvertQuotationDto, CreateQuotationDto } from './quotations.dto';

@ApiTags('Quotations')
@ApiCookieAuth('access_token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('quotations')
export class QuotationsController {
  constructor(private readonly quotations: QuotationsService) {}

  @Get()
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.quotations.list(user.branchId!);
  }

  @Get(':id')
  get(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.quotations.get(user.branchId!, id);
  }

  @Post()
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.MANAGER, Role.ACCOUNTANT, Role.OPERATIONS)
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateQuotationDto) {
    return this.quotations.create(user.branchId!, dto);
  }

  @Patch(':id/status')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.MANAGER, Role.ACCOUNTANT)
  changeStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: ChangeQuotationStatusDto,
  ) {
    return this.quotations.changeStatus(user.branchId!, id, dto);
  }

  @Post(':id/revisions')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.MANAGER, Role.ACCOUNTANT, Role.OPERATIONS)
  createRevision(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.quotations.createRevision(user.branchId!, id);
  }

  @Post(':id/convert-to-contract')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.MANAGER, Role.ACCOUNTANT)
  convert(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() dto: ConvertQuotationDto) {
    return this.quotations.convertToContract(user.branchId!, id, dto);
  }
}
