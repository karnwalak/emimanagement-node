import {
  IsString, IsNumber, IsEnum, IsDateString, IsOptional, IsNotEmpty, Min, Max,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateLoanDto {
  @ApiProperty({ example: 'Home Loan HDFC' })
  @IsString()
  @IsNotEmpty()
  loanName: string;

  @ApiProperty({ example: 'HDFC Bank' })
  @IsString()
  @IsNotEmpty()
  lenderName: string;

  @ApiProperty({ enum: ['home', 'personal', 'car', 'education', 'business', 'other'] })
  @IsEnum(['home', 'personal', 'car', 'education', 'business', 'other'])
  @IsOptional()
  loanType?: string = 'other';

  @ApiProperty({ example: 2000000 })
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  principalAmount: number;

  @ApiProperty({ example: 8.5 })
  @IsNumber()
  @Min(0)
  @Max(100)
  @Type(() => Number)
  annualInterestRate: number;

  @ApiProperty({ example: '2024-01-01' })
  @IsDateString()
  startDate: string;

  @ApiPropertyOptional({ example: 240, description: 'Tenure in months (required if emiAmount not provided)' })
  @IsNumber()
  @Min(1)
  @Max(600)
  @IsOptional()
  @Type(() => Number)
  tenureMonths?: number;

  @ApiPropertyOptional({ example: 17356, description: 'EMI amount (required if tenureMonths not provided)' })
  @IsNumber()
  @Min(1)
  @IsOptional()
  @Type(() => Number)
  emiAmount?: number;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  notes?: string;
}
