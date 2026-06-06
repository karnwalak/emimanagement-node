import { Controller, Get, Param, Query, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { ReportsService } from './reports.service';
import { JwtAuthGuard } from '../auth/guards/jwt.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';

@ApiTags('Reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Get('loan-summary/excel')
  @ApiOperation({ summary: 'Export all loans as Excel' })
  exportLoanSummaryExcel(@CurrentUser('_id') userId: string, @Res() res: Response) {
    return this.reportsService.exportLoanSummaryExcel(userId, res);
  }

  @Get('emi-schedule/:loanId/excel')
  @ApiOperation({ summary: 'Export EMI schedule as Excel' })
  exportEmiScheduleExcel(
    @CurrentUser('_id') userId: string,
    @Param('loanId') loanId: string,
    @Res() res: Response,
  ) {
    return this.reportsService.exportEmiScheduleExcel(userId, loanId, res);
  }

  @Get('emi-schedule/:loanId/csv')
  @ApiOperation({ summary: 'Export EMI schedule as CSV' })
  exportCsv(
    @CurrentUser('_id') userId: string,
    @Param('loanId') loanId: string,
    @Res() res: Response,
  ) {
    return this.reportsService.exportCsv(userId, loanId, res);
  }

  @Get('payment-history')
  @ApiOperation({ summary: 'Get payment history across all loans' })
  getPaymentHistory(@CurrentUser('_id') userId: string, @Query() query: any) {
    return this.reportsService.getPaymentHistory(userId, query);
  }
}
