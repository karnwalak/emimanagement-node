import { IsString, IsNumber, IsEnum, IsDateString, IsOptional, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateEmiDto {
  @ApiPropertyOptional({ enum: ['pending', 'paid', 'overdue', 'partially_paid'] })
  @IsEnum(['pending', 'paid', 'overdue', 'partially_paid'])
  @IsOptional()
  status?: string;

  @ApiPropertyOptional({ example: '2024-02-01' })
  @IsDateString()
  @IsOptional()
  paidDate?: string;

  @ApiPropertyOptional()
  @IsNumber()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  paidAmount?: number;

  @ApiPropertyOptional({ example: 'TXN123456' })
  @IsString()
  @IsOptional()
  transactionRef?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  paymentNotes?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  remarks?: string;
}
