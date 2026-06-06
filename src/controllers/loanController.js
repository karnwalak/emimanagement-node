const path = require('path');
const fs = require('fs');
const { validationResult } = require('express-validator');
const Loan = require('../models/Loan');
const { calculateEMI, calculateTenure, generateSchedule } = require('../utils/emiCalculator');

// POST /api/loans
exports.createLoan = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

    const {
      loanName, lenderName, loanType,
      principalAmount, annualInterestRate,
      tenureMonths, emiAmount,
      startDate, notes,
    } = req.body;

    let resolvedTenure = tenureMonths ? parseInt(tenureMonths) : null;
    let resolvedEMI = emiAmount ? parseFloat(emiAmount) : null;

    if (resolvedTenure && !resolvedEMI) {
      resolvedEMI = calculateEMI(parseFloat(principalAmount), parseFloat(annualInterestRate), resolvedTenure);
    } else if (resolvedEMI && !resolvedTenure) {
      resolvedTenure = calculateTenure(parseFloat(principalAmount), parseFloat(annualInterestRate), resolvedEMI);
      if (!resolvedTenure) {
        const minEMI = calculateEMI(parseFloat(principalAmount), parseFloat(annualInterestRate), 600);
        return res.status(400).json({
          success: false,
          message: `EMI is too small to ever repay this loan. Minimum EMI for a 50-year tenure is ${minEMI}.`,
        });
      }
    } else if (!resolvedTenure && !resolvedEMI) {
      return res.status(400).json({ success: false, message: 'Provide either tenureMonths or emiAmount.' });
    }

    const schedule = generateSchedule(
      parseFloat(principalAmount),
      parseFloat(annualInterestRate),
      resolvedTenure,
      resolvedEMI,
      new Date(startDate)
    );

    const documents = (req.files || []).map((f) => ({
      filename: f.filename,
      originalName: f.originalname,
      path: f.path,
    }));

    const loan = await Loan.create({
      user: req.user._id,
      loanName, lenderName,
      loanType: loanType || 'other',
      principalAmount: parseFloat(principalAmount),
      annualInterestRate: parseFloat(annualInterestRate),
      tenureMonths: resolvedTenure,
      emiAmount: resolvedEMI,
      startDate: new Date(startDate),
      notes,
      documents,
      emiSchedule: schedule,
    });

    res.status(201).json({ success: true, data: loan });
  } catch (err) {
    next(err);
  }
};

// GET /api/loans
exports.getLoans = async (req, res, next) => {
  try {
    const loans = await Loan.aggregate([
      { $match: { user: req.user._id } },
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
    ]);
    res.json({ success: true, count: loans.length, data: loans });
  } catch (err) {
    next(err);
  }
};

// GET /api/loans/:id
exports.getLoan = async (req, res, next) => {
  try {
    const loan = await Loan.findOne({ _id: req.params.id, user: req.user._id });
    if (!loan) return res.status(404).json({ success: false, message: 'Loan not found' });
    res.json({ success: true, data: loan });
  } catch (err) {
    next(err);
  }
};

// PUT /api/loans/:id
exports.updateLoan = async (req, res, next) => {
  try {
    const loan = await Loan.findOne({ _id: req.params.id, user: req.user._id });
    if (!loan) return res.status(404).json({ success: false, message: 'Loan not found' });

    const allowedFields = ['loanName', 'lenderName', 'loanType', 'status', 'notes'];
    allowedFields.forEach((f) => { if (req.body[f] !== undefined) loan[f] = req.body[f]; });

    if (req.files && req.files.length > 0) {
      const newDocs = req.files.map((f) => ({
        filename: f.filename,
        originalName: f.originalname,
        path: f.path,
      }));
      loan.documents.push(...newDocs);
    }

    await loan.save();
    res.json({ success: true, data: loan });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/loans/:id
exports.deleteLoan = async (req, res, next) => {
  try {
    const loan = await Loan.findOne({ _id: req.params.id, user: req.user._id });
    if (!loan) return res.status(404).json({ success: false, message: 'Loan not found' });

    // Remove uploaded documents from disk
    loan.documents.forEach((doc) => {
      try { fs.unlinkSync(doc.path); } catch {}
    });

    await loan.deleteOne();
    res.json({ success: true, message: 'Loan deleted' });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/loans/:id/emi/:emiNumber  — update a single EMI installment status
exports.updateEMIStatus = async (req, res, next) => {
  try {
    const loan = await Loan.findOne({ _id: req.params.id, user: req.user._id });
    if (!loan) return res.status(404).json({ success: false, message: 'Loan not found' });

    const emiNum = parseInt(req.params.emiNumber);
    const installment = loan.emiSchedule.find((e) => e.emiNumber === emiNum);
    if (!installment) return res.status(404).json({ success: false, message: 'EMI installment not found' });

    const { status, paidDate, remarks } = req.body;
    if (status) installment.status = status;
    if (paidDate) installment.paidDate = new Date(paidDate);
    if (remarks !== undefined) installment.remarks = remarks;

    // Auto-mark overdue: all past-due unpaid ones
    const today = new Date();
    loan.emiSchedule.forEach((e) => {
      if (e.status === 'pending' && new Date(e.dueDate) < today) e.status = 'overdue';
    });

    await loan.save();
    res.json({ success: true, data: loan.emiSchedule });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/loans/:id/emi/bulk — mark multiple EMIs at once
// Body: { emiNumbers: [1,2,3], status: "paid", paidDate: "2024-05-01", remarks: "..." }
// Pass emiNumbers: "all-past" to mark every overdue/pending EMI before today as paid
exports.bulkUpdateEMIStatus = async (req, res, next) => {
  try {
    const loan = await Loan.findOne({ _id: req.params.id, user: req.user._id });
    if (!loan) return res.status(404).json({ success: false, message: 'Loan not found' });

    const { emiNumbers, status, paidDate, remarks } = req.body;
    if (!status) return res.status(400).json({ success: false, message: 'status is required' });

    const today = new Date();
    const resolvedDate = paidDate ? new Date(paidDate) : today;

    let targets;
    if (emiNumbers === 'all-past') {
      targets = loan.emiSchedule.filter(
        (e) => e.status !== 'paid' && new Date(e.dueDate) <= today
      );
    } else if (Array.isArray(emiNumbers) && emiNumbers.length > 0) {
      const nums = emiNumbers.map(Number);
      targets = loan.emiSchedule.filter((e) => nums.includes(e.emiNumber));
      if (targets.length === 0) {
        return res.status(404).json({ success: false, message: 'No matching EMI installments found' });
      }
    } else {
      return res.status(400).json({ success: false, message: 'Provide emiNumbers array or "all-past"' });
    }

    targets.forEach((e) => {
      e.status = status;
      e.paidDate = status === 'paid' ? resolvedDate : null;
      if (remarks !== undefined) e.remarks = remarks;
    });

    await loan.save();
    res.json({ success: true, updated: targets.length, data: loan.emiSchedule });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/loans/:id/documents/:filename — remove a document
exports.deleteDocument = async (req, res, next) => {
  try {
    const loan = await Loan.findOne({ _id: req.params.id, user: req.user._id });
    if (!loan) return res.status(404).json({ success: false, message: 'Loan not found' });

    const docIndex = loan.documents.findIndex((d) => d.filename === req.params.filename);
    if (docIndex === -1) return res.status(404).json({ success: false, message: 'Document not found' });

    const [doc] = loan.documents.splice(docIndex, 1);
    try { fs.unlinkSync(doc.path); } catch {}

    await loan.save();
    res.json({ success: true, message: 'Document removed' });
  } catch (err) {
    next(err);
  }
};

// GET /api/loans/summary — totals across all loans
exports.getSummary = async (req, res, next) => {
  try {
    const loans = await Loan.find({ user: req.user._id });
    const summary = {
      totalLoans: loans.length,
      activeLoans: loans.filter((l) => l.status === 'active').length,
      totalPrincipal: 0,
      totalMonthlyEMI: 0,
      totalPaid: 0,
      totalPending: 0,
      totalOverdue: 0,
    };
    loans.forEach((loan) => {
      summary.totalPrincipal += loan.principalAmount;
      if (loan.status === 'active') summary.totalMonthlyEMI += loan.emiAmount;
      loan.emiSchedule.forEach((e) => {
        if (e.status === 'paid') summary.totalPaid += e.amount;
        else if (e.status === 'pending') summary.totalPending += e.amount;
        else if (e.status === 'overdue') summary.totalOverdue += e.amount;
      });
    });
    res.json({ success: true, data: summary });
  } catch (err) {
    next(err);
  }
};
