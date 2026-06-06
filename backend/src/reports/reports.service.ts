import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Response } from 'express';
import * as ExcelJS from 'exceljs';
import { Loan, LoanDocument } from '../loans/schemas/loan.schema';

@Injectable()
export class ReportsService {
  constructor(@InjectModel(Loan.name) private loanModel: Model<LoanDocument>) {}

  async exportLoanSummaryExcel(userId: string, res: Response) {
    const loans = await this.loanModel.find({ userId: new Types.ObjectId(userId) }).lean();
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet('Loan Summary');

    sheet.columns = [
      { header: 'Loan Number', key: 'loanNumber', width: 18 },
      { header: 'Loan Name', key: 'loanName', width: 25 },
      { header: 'Lender', key: 'lenderName', width: 20 },
      { header: 'Type', key: 'loanType', width: 12 },
      { header: 'Principal (₹)', key: 'principalAmount', width: 16 },
      { header: 'Interest Rate (%)', key: 'annualInterestRate', width: 18 },
      { header: 'Tenure (Months)', key: 'tenureMonths', width: 16 },
      { header: 'EMI Amount (₹)', key: 'emiAmount', width: 16 },
      { header: 'Start Date', key: 'startDate', width: 14 },
      { header: 'End Date', key: 'endDate', width: 14 },
      { header: 'Status', key: 'status', width: 12 },
      { header: 'Total Paid (₹)', key: 'totalPaid', width: 16 },
      { header: 'Remaining (₹)', key: 'totalRemaining', width: 16 },
    ];

    sheet.getRow(1).font = { bold: true };
    sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4F46E5' } };
    sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };

    for (const loan of loans) {
      const totalPaid = loan.emiSchedule
        .filter((e) => e.status === 'paid')
        .reduce((s, e) => s + (e.paidAmount || e.amount), 0);
      const totalRemaining = loan.emiSchedule
        .filter((e) => e.status !== 'paid')
        .reduce((s, e) => s + e.amount, 0);

      sheet.addRow({
        ...loan,
        startDate: new Date(loan.startDate).toLocaleDateString('en-IN'),
        endDate: new Date(loan.endDate).toLocaleDateString('en-IN'),
        totalPaid: totalPaid.toFixed(2),
        totalRemaining: totalRemaining.toFixed(2),
      });
    }

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=loan-summary-${Date.now()}.xlsx`);
    await workbook.xlsx.write(res);
    res.end();
  }

  async exportEmiScheduleExcel(userId: string, loanId: string, res: Response) {
    const loan = await this.loanModel
      .findOne({ _id: new Types.ObjectId(loanId), userId: new Types.ObjectId(userId) })
      .lean();
    if (!loan) throw new NotFoundException('Loan not found');

    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet(`EMI Schedule - ${loan.loanName}`);

    const infoSheet = workbook.addWorksheet('Loan Info');
    const infoData = [
      ['Loan Name', loan.loanName],
      ['Lender', loan.lenderName],
      ['Principal Amount', `₹${loan.principalAmount.toLocaleString('en-IN')}`],
      ['Interest Rate', `${loan.annualInterestRate}% p.a.`],
      ['Tenure', `${loan.tenureMonths} months`],
      ['EMI Amount', `₹${loan.emiAmount.toLocaleString('en-IN')}`],
      ['Start Date', new Date(loan.startDate).toLocaleDateString('en-IN')],
      ['End Date', new Date(loan.endDate).toLocaleDateString('en-IN')],
      ['Status', loan.status.toUpperCase()],
    ];
    infoData.forEach(([key, val]) => {
      const row = infoSheet.addRow([key, val]);
      row.getCell(1).font = { bold: true };
    });

    sheet.columns = [
      { header: 'EMI #', key: 'emiNumber', width: 8 },
      { header: 'Due Date', key: 'dueDate', width: 14 },
      { header: 'EMI Amount (₹)', key: 'amount', width: 16 },
      { header: 'Principal (₹)', key: 'principal', width: 16 },
      { header: 'Interest (₹)', key: 'interest', width: 16 },
      { header: 'Outstanding Balance (₹)', key: 'outstandingBalance', width: 22 },
      { header: 'Status', key: 'status', width: 14 },
      { header: 'Paid Date', key: 'paidDate', width: 14 },
      { header: 'Paid Amount (₹)', key: 'paidAmount', width: 16 },
      { header: 'Transaction Ref', key: 'transactionRef', width: 18 },
      { header: 'Remarks', key: 'remarks', width: 25 },
    ];

    sheet.getRow(1).font = { bold: true };
    sheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4F46E5' } };
    sheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };

    for (const emi of loan.emiSchedule) {
      const row = sheet.addRow({
        ...emi,
        dueDate: new Date(emi.dueDate).toLocaleDateString('en-IN'),
        paidDate: emi.paidDate ? new Date(emi.paidDate).toLocaleDateString('en-IN') : '',
        paidAmount: emi.paidAmount || '',
        transactionRef: emi.transactionRef || '',
        remarks: emi.remarks || '',
      });

      if (emi.status === 'paid') {
        row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD1FAE5' } };
      } else if (emi.status === 'overdue') {
        row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } };
      }
    }

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=emi-schedule-${loan.loanNumber}-${Date.now()}.xlsx`);
    await workbook.xlsx.write(res);
    res.end();
  }

  async exportCsv(userId: string, loanId: string, res: Response) {
    const loan = await this.loanModel
      .findOne({ _id: new Types.ObjectId(loanId), userId: new Types.ObjectId(userId) })
      .lean();
    if (!loan) throw new NotFoundException('Loan not found');

    const headers = ['EMI #', 'Due Date', 'Amount', 'Principal', 'Interest', 'Outstanding Balance', 'Status', 'Paid Date', 'Transaction Ref'];
    const rows = loan.emiSchedule.map((e) => [
      e.emiNumber,
      new Date(e.dueDate).toLocaleDateString('en-IN'),
      e.amount,
      e.principal,
      e.interest,
      e.outstandingBalance,
      e.status,
      e.paidDate ? new Date(e.paidDate).toLocaleDateString('en-IN') : '',
      e.transactionRef || '',
    ]);

    const csvContent = [headers, ...rows].map((row) => row.join(',')).join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=emi-schedule-${loan.loanNumber}.csv`);
    res.send(csvContent);
  }

  async getPaymentHistory(userId: string, query: any) {
    const loans = await this.loanModel.find({ userId: new Types.ObjectId(userId) }).lean();
    const payments: any[] = [];

    for (const loan of loans) {
      for (const emi of loan.emiSchedule) {
        if (emi.status === 'paid' || emi.status === 'partially_paid') {
          payments.push({
            loanId: loan._id,
            loanName: loan.loanName,
            loanNumber: loan.loanNumber,
            emiNumber: emi.emiNumber,
            dueDate: emi.dueDate,
            paidDate: emi.paidDate,
            amount: emi.amount,
            paidAmount: emi.paidAmount || emi.amount,
            transactionRef: emi.transactionRef,
            status: emi.status,
          });
        }
      }
    }

    payments.sort((a, b) => new Date(b.paidDate).getTime() - new Date(a.paidDate).getTime());

    return { success: true, data: { payments, total: payments.length } };
  }
}
