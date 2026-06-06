import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema } from 'mongoose';

export type LoanDocument = Loan & Document;

@Schema({ _id: true, timestamps: false })
export class DocumentAttachment {
  @Prop({ required: true }) filename: string;
  @Prop({ required: true }) originalName: string;
  @Prop({ required: true }) path: string;
  @Prop({ required: true }) mimeType: string;
  @Prop({ default: 0 }) size: number;
  @Prop({
    enum: ['agreement', 'sanction_letter', 'bank_statement', 'payment_receipt', 'other'],
    default: 'other',
  })
  documentType: string;
  @Prop({ default: Date.now }) uploadedAt: Date;
}

@Schema({ _id: true, timestamps: false })
export class EmiInstallment {
  @Prop({ required: true }) emiNumber: number;
  @Prop({ required: true }) dueDate: Date;
  @Prop({ required: true }) amount: number;
  @Prop({ required: true }) principal: number;
  @Prop({ required: true }) interest: number;
  @Prop({ required: true }) outstandingBalance: number;
  @Prop({ enum: ['pending', 'paid', 'overdue', 'partially_paid'], default: 'pending' })
  status: string;
  @Prop({ default: null }) paidDate: Date;
  @Prop({ default: 0 }) paidAmount: number;
  @Prop({ default: null }) transactionRef: string;
  @Prop({ default: null }) paymentNotes: string;
  @Prop({ default: null }) paymentProof: string;
  @Prop({ default: null }) remarks: string;
}

@Schema({ timestamps: true })
export class Loan {
  @Prop({ required: true, ref: 'User', type: MongooseSchema.Types.ObjectId })
  userId: MongooseSchema.Types.ObjectId;

  @Prop({ required: true, unique: true })
  loanNumber: string;

  @Prop({ required: true, trim: true })
  loanName: string;

  @Prop({ required: true, trim: true })
  lenderName: string;

  @Prop({
    enum: ['home', 'personal', 'car', 'education', 'business', 'other'],
    default: 'other',
  })
  loanType: string;

  @Prop({ required: true, min: 1 })
  principalAmount: number;

  @Prop({ required: true, min: 0 })
  annualInterestRate: number;

  @Prop({ required: true, min: 1 })
  tenureMonths: number;

  @Prop({ required: true, min: 0 })
  emiAmount: number;

  @Prop({ required: true })
  startDate: Date;

  @Prop({ required: true })
  endDate: Date;

  @Prop({ enum: ['active', 'closed', 'defaulted', 'foreclosed'], default: 'active' })
  status: string;

  @Prop({ default: null })
  notes: string;

  @Prop({ type: [DocumentAttachment], default: [] })
  documents: DocumentAttachment[];

  @Prop({ type: [EmiInstallment], default: [] })
  emiSchedule: EmiInstallment[];
}

export const LoanSchema = SchemaFactory.createForClass(Loan);

LoanSchema.index({ userId: 1, status: 1 });
LoanSchema.index({ userId: 1, loanType: 1 });
LoanSchema.index({ loanNumber: 1 }, { unique: true });
LoanSchema.index({ 'emiSchedule.dueDate': 1, 'emiSchedule.status': 1 });

LoanSchema.virtual('totalPaid').get(function () {
  return this.emiSchedule
    .filter((e) => e.status === 'paid')
    .reduce((sum, e) => sum + (e.paidAmount || e.amount), 0);
});

LoanSchema.virtual('totalRemaining').get(function () {
  return this.emiSchedule
    .filter((e) => e.status !== 'paid')
    .reduce((sum, e) => sum + e.amount, 0);
});

LoanSchema.set('toJSON', { virtuals: true });
LoanSchema.set('toObject', { virtuals: true });
