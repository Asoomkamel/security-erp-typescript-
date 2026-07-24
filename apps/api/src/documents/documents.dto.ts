import { ApiProperty } from '@nestjs/swagger';
import { DocumentEntityType } from '@prisma/client';
import { IsEnum, IsUUID } from 'class-validator';

export class RequestPdfDto {
  @ApiProperty({ enum: DocumentEntityType })
  @IsEnum(DocumentEntityType)
  entityType!: DocumentEntityType;

  @ApiProperty()
  @IsUUID()
  entityId!: string;
}
