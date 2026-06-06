export interface User {
  _id: string;
  name: string;
  email: string;
  mobile: string;
  role: 'user' | 'admin';
  avatar?: string;
  lastLogin?: string;
  createdAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface EmiInstallment {
  _id: string;
  emiNumber: number;
  dueDate: string;
  amount: number;
  principal: number;
  interest: number;
  outstandingBalance: number;
  status: 'pending' | 'paid' | 'overdue' | 'partially_paid';
  paidDate?: string;
  paidAmount?: number;
  transactionRef?: string;
  paymentNotes?: string;
  paymentProof?: string;
  remarks?: string;
}

export interface DocumentAttachment {
  _id: string;
  filename: string;
  originalName: string;
  path: string;
  mimeType: string;
  size: number;
  documentType: 'agreement' | 'sanction_letter' | 'bank_statement' | 'payment_receipt' | 'other';
  uploadedAt: string;
}

export interface Loan {
  _id: string;
  userId: string;
  loanNumber: string;
  loanName: string;
  lenderName: string;
  loanType: 'home' | 'personal' | 'car' | 'education' | 'business' | 'other';
  principalAmount: number;
  annualInterestRate: number;
  tenureMonths: number;
  emiAmount: number;
  startDate: string;
  endDate: string;
  status: 'active' | 'closed' | 'defaulted' | 'foreclosed';
  notes?: string;
  documents: DocumentAttachment[];
  emiSchedule: EmiInstallment[];
  paidCount?: number;
  totalPaid?: number;
  totalRemaining?: number;
  createdAt: string;
  updatedAt: string;
}

export interface LoanSummary {
  totalLoans: number;
  activeLoans: number;
  closedLoans: number;
  totalOutstanding: number;
  totalPaid: number;
  upcomingEmiCount: number;
  overdueEmiCount: number;
}

export interface Notification {
  _id: string;
  userId: string;
  loanId?: { _id: string; loanName: string; loanNumber: string };
  type: 'upcoming_emi' | 'overdue_emi' | 'loan_closed' | 'payment_received' | 'system';
  title: string;
  message: string;
  isRead: boolean;
  daysUntilDue?: number;
  emiAmount?: number;
  dueDate?: string;
  createdAt: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: any[];
}
