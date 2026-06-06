import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { join, extname } from 'path';
import { v4 as uuid } from 'uuid';
import { Loan, LoanDocument } from '../loans/schemas/loan.schema';
import { UpdateEmiDto } from './dto/update-emi.dto';

@Injectable()
export class EmisService {
  constructor(@InjectModel(Loan.name) private loanModel: Model<LoanDocument>) {}

  async getEmiSchedule(userId: string, loanId: string, query: any) {
    const loan = await this.loanModel
      .findOne({ _id: new Types.ObjectId(loanId), userId: new Types.ObjectId(userId) })
      .lean();
    if (!loan) throw new NotFoundException('Loan not found');

    let schedule = [...loan.emiSchedule];

    if (query.status) {
      schedule = schedule.filter((e) => e.status === query.status);
    }

    const now = new Date();
    const stats = {
      total: loan.emiSchedule.length,
      paid: loan.emiSchedule.filter((e) => e.status === 'paid').length,
      pending: loan.emiSchedule.filter((e) => e.status === 'pending').length,
      overdue: loan.emiSchedule.filter((e) => e.status === 'overdue' || (e.status === 'pending' && new Date(e.dueDate) < now)).length,
      partiallyPaid: loan.emiSchedule.filter((e) => e.status === 'partially_paid').length,
      totalPaid: loan.emiSchedule
        .filter((e) => e.status === 'paid')
        .reduce((s, e) => s + (e.paidAmount || e.amount), 0),
      totalRemaining: loan.emiSchedule
        .filter((e) => e.status !== 'paid')
        .reduce((s, e) => s + e.amount, 0),
    };

    return {
      success: true,
      data: {
        loan: {
          _id: loan._id,
          loanName: loan.loanName,
          lenderName: loan.lenderName,
          principalAmount: loan.principalAmount,
          emiAmount: loan.emiAmount,
          tenureMonths: loan.tenureMonths,
          annualInterestRate: loan.annualInterestRate,
          startDate: loan.startDate,
          endDate: loan.endDate,
          status: loan.status,
        },
        schedule,
        stats,
      },
    };
  }

  async updateEmi(
    userId: string,
    loanId: string,
    emiNumber: number,
    dto: UpdateEmiDto,
    proofFile?: Express.Multer.File,
  ) {
    const loan = await this.loanModel.findOne({
      _id: new Types.ObjectId(loanId),
      userId: new Types.ObjectId(userId),
    });
    if (!loan) throw new NotFoundException('Loan not found');

    const emiIndex = loan.emiSchedule.findIndex((e) => e.emiNumber === emiNumber);
    if (emiIndex === -1) throw new NotFoundException(`EMI #${emiNumber} not found`);

    const emi = loan.emiSchedule[emiIndex];

    if (dto.status) emi.status = dto.status as any;
    if (dto.paidDate) emi.paidDate = new Date(dto.paidDate);
    if (dto.paidAmount !== undefined) emi.paidAmount = dto.paidAmount;
    if (dto.transactionRef) emi.transactionRef = dto.transactionRef;
    if (dto.paymentNotes) emi.paymentNotes = dto.paymentNotes;
    if (dto.remarks) emi.remarks = dto.remarks;

    if (dto.status === 'paid' && !emi.paidDate) {
      emi.paidDate = new Date();
    }
    if (dto.status === 'paid' && !emi.paidAmount) {
      emi.paidAmount = emi.amount;
    }

    if (proofFile) {
      emi.paymentProof = proofFile.filename;
    }

    await loan.save();

    const paidCount = loan.emiSchedule.filter((e) => e.status === 'paid').length;
    if (paidCount === loan.emiSchedule.length && loan.status === 'active') {
      loan.status = 'closed';
      await loan.save();
    }

    return {
      success: true,
      message: 'EMI updated successfully',
      data: { emi: loan.emiSchedule[emiIndex], loanStatus: loan.status },
    };
  }

  async bulkMarkOverdue(userId: string) {
    const now = new Date();
    const loans = await this.loanModel.find({
      userId: new Types.ObjectId(userId),
      status: 'active',
    });

    let updatedCount = 0;
    for (const loan of loans) {
      let changed = false;
      for (const emi of loan.emiSchedule) {
        if (emi.status === 'pending' && new Date(emi.dueDate) < now) {
          emi.status = 'overdue' as any;
          changed = true;
          updatedCount++;
        }
      }
      if (changed) await loan.save();
    }

    return { success: true, message: `Marked ${updatedCount} EMIs as overdue` };
  }
}
