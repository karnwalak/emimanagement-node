import {
  Injectable, NotFoundException, BadRequestException, ForbiddenException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuid } from 'uuid';
import { Loan, LoanDocument } from './schemas/loan.schema';
import { CreateLoanDto } from './dto/create-loan.dto';
import { UpdateLoanDto } from './dto/update-loan.dto';
import {
  calculateEmi,
  calculateTenure,
  generateEmiSchedule,
  calculateLoanEndDate,
} from '../common/utils/emi-calculator';

@Injectable()
export class LoansService {
  constructor(@InjectModel(Loan.name) private loanModel: Model<LoanDocument>) {}

  private generateLoanNumber(): string {
    return `LN${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).substring(2, 5).toUpperCase()}`;
  }

  async create(userId: string, dto: CreateLoanDto, files: Express.Multer.File[]) {
    if (!dto.tenureMonths && !dto.emiAmount) {
      throw new BadRequestException('Either tenureMonths or emiAmount must be provided');
    }

    let tenure = dto.tenureMonths;
    let emi = dto.emiAmount;

    if (tenure && !emi) {
      emi = calculateEmi(dto.principalAmount, dto.annualInterestRate, tenure);
    } else if (emi && !tenure) {
      tenure = calculateTenure(dto.principalAmount, dto.annualInterestRate, emi);
      if (!tenure) throw new BadRequestException('EMI amount is too small to cover monthly interest');
    }

    const startDate = new Date(dto.startDate);
    const endDate = calculateLoanEndDate(startDate, tenure);
    const schedule = generateEmiSchedule(dto.principalAmount, dto.annualInterestRate, tenure, emi, startDate);

    const documents = (files || []).map((file) => ({
      filename: file.filename,
      originalName: file.originalname,
      path: file.path,
      mimeType: file.mimetype,
      size: file.size,
      documentType: 'other',
      uploadedAt: new Date(),
    }));

    const loan = await this.loanModel.create({
      userId: new Types.ObjectId(userId),
      loanNumber: this.generateLoanNumber(),
      loanName: dto.loanName,
      lenderName: dto.lenderName,
      loanType: dto.loanType || 'other',
      principalAmount: dto.principalAmount,
      annualInterestRate: dto.annualInterestRate,
      tenureMonths: tenure,
      emiAmount: emi,
      startDate,
      endDate,
      notes: dto.notes,
      documents,
      emiSchedule: schedule,
    });

    return { success: true, message: 'Loan created successfully', data: { loan } };
  }

  async findAll(userId: string, query: any) {
    const filter: any = { userId: new Types.ObjectId(userId) };

    if (query.status) filter.status = query.status;
    if (query.loanType) filter.loanType = query.loanType;
    if (query.search) {
      filter.$or = [
        { loanName: { $regex: query.search, $options: 'i' } },
        { lenderName: { $regex: query.search, $options: 'i' } },
        { loanNumber: { $regex: query.search, $options: 'i' } },
      ];
    }
    if (query.startDate || query.endDate) {
      filter.startDate = {};
      if (query.startDate) filter.startDate.$gte = new Date(query.startDate);
      if (query.endDate) filter.startDate.$lte = new Date(query.endDate);
    }

    const page = parseInt(query.page) || 1;
    const limit = parseInt(query.limit) || 10;
    const skip = (page - 1) * limit;

    const [loans, total] = await Promise.all([
      this.loanModel.aggregate([
        { $match: filter },
        {
          $addFields: {
            paidCount: {
              $size: {
                $filter: {
                  input: { $ifNull: ['$emiSchedule', []] },
                  as: 'e',
                  cond: { $eq: ['$$e.status', 'paid'] },
                },
              },
            },
          },
        },
        { $project: { emiSchedule: 0 } },
        { $sort: { createdAt: -1 } },
        { $skip: skip },
        { $limit: limit },
      ]),
      this.loanModel.countDocuments(filter),
    ]);

    return {
      success: true,
      data: {
        loans,
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      },
    };
  }

  async findOne(userId: string, loanId: string) {
    const loan = await this.loanModel.findOne({
      _id: new Types.ObjectId(loanId),
      userId: new Types.ObjectId(userId),
    });
    if (!loan) throw new NotFoundException('Loan not found');
    this.syncOverdueStatus(loan);
    await loan.save();
    return { success: true, data: { loan } };
  }

  async update(userId: string, loanId: string, dto: UpdateLoanDto, files: Express.Multer.File[]) {
    const loan = await this.loanModel.findOne({
      _id: new Types.ObjectId(loanId),
      userId: new Types.ObjectId(userId),
    });
    if (!loan) throw new NotFoundException('Loan not found');

    if (dto.loanName) loan.loanName = dto.loanName;
    if (dto.lenderName) loan.lenderName = dto.lenderName;
    if (dto.loanType) loan.loanType = dto.loanType;
    if (dto.status) loan.status = dto.status;
    if (dto.notes !== undefined) loan.notes = dto.notes;

    if (files?.length > 0) {
      const newDocs = files.map((file) => ({
        filename: file.filename,
        originalName: file.originalname,
        path: file.path,
        mimeType: file.mimetype,
        size: file.size,
        documentType: 'other',
        uploadedAt: new Date(),
      }));
      loan.documents.push(...newDocs as any);
    }

    await loan.save();
    return { success: true, message: 'Loan updated successfully', data: { loan } };
  }

  async remove(userId: string, loanId: string) {
    const loan = await this.loanModel.findOne({
      _id: new Types.ObjectId(loanId),
      userId: new Types.ObjectId(userId),
    });
    if (!loan) throw new NotFoundException('Loan not found');

    for (const doc of loan.documents) {
      try { fs.unlinkSync(doc.path); } catch {}
    }

    await this.loanModel.findByIdAndDelete(loanId);
    return { success: true, message: 'Loan deleted successfully' };
  }

  async getSummary(userId: string) {
    const loans = await this.loanModel
      .find({ userId: new Types.ObjectId(userId) })
      .lean();

    const now = new Date();
    let totalOutstanding = 0;
    let totalPaid = 0;
    let upcomingEmiCount = 0;
    let overdueEmiCount = 0;
    let activeLoans = 0;
    let closedLoans = 0;
    const upcomingEmis: any[] = [];
    const overdueEmis: any[] = [];
    const monthlyTrend: Record<string, number> = {};
    const loanTypeDistribution: Record<string, number> = {};

    for (const loan of loans) {
      if (loan.status === 'active') activeLoans++;
      else closedLoans++;

      loanTypeDistribution[loan.loanType] = (loanTypeDistribution[loan.loanType] || 0) + 1;

      for (const emi of loan.emiSchedule) {
        const dueDate = new Date(emi.dueDate);
        const daysUntilDue = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

        if (emi.status === 'paid') {
          totalPaid += emi.paidAmount || emi.amount;
          const monthKey = new Date(emi.paidDate || emi.dueDate).toISOString().substring(0, 7);
          monthlyTrend[monthKey] = (monthlyTrend[monthKey] || 0) + (emi.paidAmount || emi.amount);
        } else {
          totalOutstanding += emi.amount;
          if (emi.status === 'overdue' || (emi.status === 'pending' && dueDate < now)) {
            overdueEmiCount++;
            overdueEmis.push({ loan: { _id: loan._id, loanName: loan.loanName, loanType: loan.loanType }, emi });
          } else if (daysUntilDue >= 0 && daysUntilDue <= 30) {
            upcomingEmiCount++;
            upcomingEmis.push({
              loan: { _id: loan._id, loanName: loan.loanName, loanType: loan.loanType },
              emi,
              daysUntilDue,
            });
          }
        }
      }
    }

    upcomingEmis.sort((a, b) => a.daysUntilDue - b.daysUntilDue);

    return {
      success: true,
      data: {
        summary: {
          totalLoans: loans.length,
          activeLoans,
          closedLoans,
          totalOutstanding: parseFloat(totalOutstanding.toFixed(2)),
          totalPaid: parseFloat(totalPaid.toFixed(2)),
          upcomingEmiCount,
          overdueEmiCount,
        },
        upcomingEmis: upcomingEmis.slice(0, 10),
        overdueEmis: overdueEmis.slice(0, 10),
        charts: {
          monthlyTrend: Object.entries(monthlyTrend)
            .sort(([a], [b]) => a.localeCompare(b))
            .slice(-12)
            .map(([month, amount]) => ({ month, amount })),
          loanTypeDistribution: Object.entries(loanTypeDistribution).map(([type, count]) => ({
            type,
            count,
          })),
        },
      },
    };
  }

  async deleteDocument(userId: string, loanId: string, filename: string) {
    const loan = await this.loanModel.findOne({
      _id: new Types.ObjectId(loanId),
      userId: new Types.ObjectId(userId),
    });
    if (!loan) throw new NotFoundException('Loan not found');

    const docIndex = loan.documents.findIndex((d) => d.filename === filename);
    if (docIndex === -1) throw new NotFoundException('Document not found');

    const doc = loan.documents[docIndex];
    try { fs.unlinkSync(doc.path); } catch {}

    loan.documents.splice(docIndex, 1);
    await loan.save();

    return { success: true, message: 'Document deleted' };
  }

  private syncOverdueStatus(loan: LoanDocument) {
    const now = new Date();
    for (const emi of loan.emiSchedule) {
      if (emi.status === 'pending' && new Date(emi.dueDate) < now) {
        emi.status = 'overdue';
      }
    }
  }
}
