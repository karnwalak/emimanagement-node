import { IsString, IsEnum, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class UpdateLoanDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  loanName?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  lenderName?: string;

  @ApiPropertyOptional({ enum: ['home', 'personal', 'car', 'education', 'business', 'other'] })
  @IsEnum(['home', 'personal', 'car', 'education', 'business', 'other'])
  @IsOptional()
  loanType?: string;

  @ApiPropertyOptional({ enum: ['active', 'closed', 'defaulted', 'foreclosed'] })
  @IsEnum(['active', 'closed', 'defaulted', 'foreclosed'])
  @IsOptional()
  status?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  notes?: string;
}
