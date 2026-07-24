import { Body, Controller, Get, Param, Post, Res, StreamableFile, UseGuards } from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '@prisma/client';
import { CurrentUser, AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { DocumentsService } from './documents.service';
import { RequestPdfDto } from './documents.dto';

@ApiTags('Documents and PDF')
@ApiCookieAuth('access_token')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('documents')
export class DocumentsController {
  constructor(private readonly documents: DocumentsService) {}


  @Post('pdf/direct')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.MANAGER, Role.ACCOUNTANT, Role.OPERATIONS)
  async directPdf(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: RequestPdfDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.documents.renderPdfDirect(user.branchId!, dto.entityType, dto.entityId);
    response.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${result.fileName}"`,
      'Cache-Control': 'private, no-store',
    });
    return new StreamableFile(result.buffer);
  }

  @Post('pdf')
  @Roles(Role.SUPER_ADMIN, Role.ADMIN, Role.MANAGER, Role.ACCOUNTANT, Role.OPERATIONS)
  requestPdf(@CurrentUser() user: AuthenticatedUser, @Body() dto: RequestPdfDto) {
    return this.documents.requestPdf(user.branchId!, user.id, dto.entityType, dto.entityId);
  }

  @Get(':id')
  get(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.documents.get(user.branchId!, id);
  }

  @Get(':id/file')
  async file(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.documents.getFile(user.branchId!, id);
    response.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${result.document.fileName}"`,
      'Cache-Control': 'private, no-store',
    });
    return new StreamableFile(result.buffer);
  }
}
