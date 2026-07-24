import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsDateString, IsInt, IsOptional, IsString, IsUUID, Max, Min } from 'class-validator';

export class CreateEvaluationDto {
  @ApiProperty()
  @IsUUID()
  workerId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  serviceConfirmationId?: string;

  @ApiProperty()
  @IsDateString()
  evaluationDate!: string;

  @ApiProperty() @IsInt() @Min(1) @Max(5) punctuality!: number;
  @ApiProperty() @IsInt() @Min(1) @Max(5) appearance!: number;
  @ApiProperty() @IsInt() @Min(1) @Max(5) conduct!: number;
  @ApiProperty() @IsInt() @Min(1) @Max(5) instructionCompliance!: number;
  @ApiProperty() @IsInt() @Min(1) @Max(5) responsiveness!: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  comments?: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  replacementRequested?: boolean;
}
