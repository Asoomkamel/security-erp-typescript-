import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ApprovalStatus } from '@prisma/client';
import { IsDateString, IsEnum, IsNumber, IsObject, IsOptional, IsString, IsUUID, MinLength } from 'class-validator';

export class CreateAmendmentDto {
  @ApiProperty()
  @IsUUID()
  contractId!: string;

  @ApiProperty()
  @IsString()
  @MinLength(2)
  title!: string;

  @ApiProperty()
  @IsDateString()
  effectiveDate!: string;

  @ApiPropertyOptional({ default: 0 })
  @IsOptional()
  @IsNumber()
  financialImpact?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  reason?: string;

  @ApiProperty({ description: 'Structured before/after amendment details.' })
  @IsObject()
  details!: Record<string, unknown>;
}

export class ChangeAmendmentStatusDto {
  @ApiProperty({ enum: ApprovalStatus })
  @IsEnum(ApprovalStatus)
  status!: ApprovalStatus;
}
