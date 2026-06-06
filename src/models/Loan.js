const mongoose = require('mongoose');

const emiInstallmentSchema = new mongoose.Schema(
  {
    emiNumber: { type: Number, required: true },
    dueDate: { type: Date, required: true },
    amount: { type: Number, required: true },
    principal: { type: Number, required: true },
    interest: { type: Number, required: true },
    outstandingBalance: { type: Number, required: true },
    status: { type: String, enum: ['pending', 'paid', 'overdue'], default: 'pending' },
    paidDate: { type: Date, default: null },
    remarks: { type: String, default: '' },
  },
  { _id: true }
);

const loanSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    loanName: { type: String, required: true, trim: true },
    lenderName: { type: String, required: true, trim: true },
    loanType: {
      type: String,
      enum: ['home', 'car', 'personal', 'education', 'business', 'other'],
      default: 'other',
    },
    principalAmount: { type: Number, required: true, min: 1 },
    annualInterestRate: { type: Number, required: true, min: 0 },
    tenureMonths: { type: Number, required: true, min: 1 },
    emiAmount: { type: Number, required: true },
    startDate: { type: Date, required: true },
    status: { type: String, enum: ['active', 'closed', 'defaulted'], default: 'active' },
    documents: [
      {
        filename: String,
        originalName: String,
        path: String,
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
    emiSchedule: [emiInstallmentSchema],
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Loan', loanSchema);
