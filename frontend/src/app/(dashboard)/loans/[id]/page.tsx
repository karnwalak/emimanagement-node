'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft, Edit, Trash2, Download, FileText, Calendar,
  TrendingUp, DollarSign, CheckCircle2, AlertCircle, Clock, Loader2, ExternalLink,
} from 'lucide-react';
import { toast } from 'sonner';
import { Header } from '@/components/layout/header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { loansApi, reportsApi } from '@/lib/api';
import { formatCurrency, formatDate, getStatusColor, getLoanTypeColor, downloadBlob, calculateProgress } from '@/lib/utils';
import type { Loan, EmiInstallment } from '@/types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:5000';

function EmiRow({ emi, loanId, onUpdate }: { emi: EmiInstallment; loanId: string; onUpdate: () => void }) {
  const statusColors: Record<string, string> = {
    paid: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
    pending: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    overdue: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
    partially_paid: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  };

  return (
    <div className={`grid grid-cols-7 gap-2 text-xs py-2.5 px-3 rounded-lg items-center hover:bg-accent/30 transition-colors ${emi.status === 'overdue' ? 'bg-red-50 dark:bg-red-900/5' : ''}`}>
      <span className="font-medium">#{emi.emiNumber}</span>
      <span>{formatDate(emi.dueDate)}</span>
      <span>{formatCurrency(emi.amount)}</span>
      <span>{formatCurrency(emi.principal)}</span>
      <span>{formatCurrency(emi.interest)}</span>
      <span>{formatCurrency(emi.outstandingBalance)}</span>
      <span className={`px-2 py-0.5 rounded-full text-center font-medium ${statusColors[emi.status] || ''}`}>
        {emi.status.replace('_', ' ')}
      </span>
    </div>
  );
}

export default function LoanDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [loan, setLoan] = useState<Loan | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchLoan = async () => {
    try {
      const res = await loansApi.getOne(id as string);
      setLoan(res.data.data.loan);
    } catch {
      toast.error('Loan not found');
      router.push('/loans');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchLoan(); }, [id]);

  const handleDelete = async () => {
    if (!confirm('Delete this loan? This cannot be undone.')) return;
    try {
      await loansApi.delete(id as string);
      toast.success('Loan deleted');
      router.push('/loans');
    } catch { toast.error('Failed to delete'); }
  };

  const handleExportExcel = async () => {
    try {
      const res = await reportsApi.exportEmiScheduleExcel(id as string);
      downloadBlob(res.data, `emi-schedule-${loan?.loanNumber}.xlsx`);
    } catch { toast.error('Export failed'); }
  };

  const handleDeleteDocument = async (filename: string) => {
    if (!confirm('Delete this document?')) return;
    try {
      await loansApi.deleteDocument(id as string, filename);
      toast.success('Document deleted');
      fetchLoan();
    } catch { toast.error('Failed to delete document'); }
  };

  if (loading) return (
    <div>
      <Header title="Loan Details" />
      <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
    </div>
  );

  if (!loan) return null;

  const paidCount = loan.emiSchedule.filter((e) => e.status === 'paid').length;
  const totalPaid = loan.emiSchedule.filter((e) => e.status === 'paid').reduce((s, e) => s + (e.paidAmount || e.amount), 0);
  const totalRemaining = loan.emiSchedule.filter((e) => e.status !== 'paid').reduce((s, e) => s + e.amount, 0);
  const overdueCount = loan.emiSchedule.filter((e) => e.status === 'overdue').length;
  const nextEmi = loan.emiSchedule.find((e) => e.status === 'pending' || e.status === 'overdue');

  return (
    <div>
      <Header title={loan.loanName} subtitle={`${loan.lenderName} · ${loan.loanNumber}`} />
      <div className="p-6 space-y-6">
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/loans"><Button variant="outline" size="sm" className="gap-1"><ArrowLeft className="h-3 w-3" />Back</Button></Link>
          <Link href={`/loans/${loan._id}/edit`}><Button variant="outline" size="sm" className="gap-1"><Edit className="h-3 w-3" />Edit</Button></Link>
          <Button variant="outline" size="sm" className="gap-1" onClick={handleExportExcel}><Download className="h-3 w-3" />Export Excel</Button>
          <Link href={`/loans/${loan._id}/emis`}><Button size="sm" className="gap-1"><TrendingUp className="h-3 w-3" />Track EMIs</Button></Link>
          <Button variant="destructive" size="sm" className="gap-1 ml-auto" onClick={handleDelete}><Trash2 className="h-3 w-3" />Delete</Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card><CardContent className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Principal Amount</p>
            <p className="text-xl font-bold">{formatCurrency(loan.principalAmount)}</p>
            <p className="text-xs text-muted-foreground mt-1">{loan.annualInterestRate}% p.a. · {loan.tenureMonths} months</p>
          </CardContent></Card>
          <Card><CardContent className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Monthly EMI</p>
            <p className="text-xl font-bold text-primary">{formatCurrency(loan.emiAmount)}</p>
            <p className="text-xs text-muted-foreground mt-1">{paidCount}/{loan.tenureMonths} EMIs paid</p>
          </CardContent></Card>
          <Card><CardContent className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Total Paid</p>
            <p className="text-xl font-bold text-green-600">{formatCurrency(totalPaid)}</p>
            <p className="text-xs text-muted-foreground mt-1">Outstanding: {formatCurrency(totalRemaining)}</p>
          </CardContent></Card>
          <Card><CardContent className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Next EMI Due</p>
            {nextEmi ? (
              <>
                <p className="text-xl font-bold">{formatDate(nextEmi.dueDate)}</p>
                <p className="text-xs text-muted-foreground mt-1">{formatCurrency(nextEmi.amount)} · EMI #{nextEmi.emiNumber}</p>
              </>
            ) : <p className="text-xl font-bold text-green-600">All Paid!</p>}
          </CardContent></Card>
        </div>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Repayment Progress</span>
              <span className="text-sm font-semibold">{calculateProgress(paidCount, loan.tenureMonths)}%</span>
            </div>
            <Progress value={calculateProgress(paidCount, loan.tenureMonths)} className="h-3" />
            <div className="flex justify-between mt-2 text-xs text-muted-foreground">
              <span>{formatDate(loan.startDate)}</span>
              <span className="text-center">{overdueCount > 0 ? <span className="text-red-500">{overdueCount} overdue</span> : 'On Track'}</span>
              <span>{formatDate(loan.endDate)}</span>
            </div>
          </CardContent>
        </Card>

        <Tabs defaultValue="schedule">
          <TabsList><TabsTrigger value="schedule">EMI Schedule ({loan.emiSchedule.length})</TabsTrigger><TabsTrigger value="documents">Documents ({loan.documents.length})</TabsTrigger><TabsTrigger value="details">Loan Details</TabsTrigger></TabsList>

          <TabsContent value="schedule">
            <Card>
              <CardContent className="p-4">
                <div className="overflow-x-auto">
                  <div className="min-w-[640px]">
                    <div className="grid grid-cols-7 gap-2 text-xs font-semibold text-muted-foreground px-3 py-2 border-b mb-1">
                      <span>#</span><span>Due Date</span><span>EMI</span><span>Principal</span><span>Interest</span><span>Balance</span><span>Status</span>
                    </div>
                    <div className="space-y-0.5 max-h-[500px] overflow-y-auto">
                      {loan.emiSchedule.map((emi) => <EmiRow key={emi.emiNumber} emi={emi} loanId={loan._id} onUpdate={fetchLoan} />)}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="documents">
            <Card>
              <CardContent className="p-4">
                {loan.documents.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <FileText className="h-8 w-8 mx-auto mb-2 opacity-40" />
                    <p className="text-sm">No documents uploaded</p>
                    <Link href={`/loans/${loan._id}/edit`}><Button variant="outline" size="sm" className="mt-3">Upload Documents</Button></Link>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {loan.documents.map((doc) => (
                      <div key={doc._id} className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent/30">
                        <div className="flex items-center gap-3">
                          <FileText className="h-5 w-5 text-muted-foreground" />
                          <div>
                            <p className="text-sm font-medium">{doc.originalName}</p>
                            <p className="text-xs text-muted-foreground">{doc.documentType} · {formatDate(doc.uploadedAt)}</p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <a href={`${API_BASE}/uploads/documents/${loan.userId}/${doc.filename}`} target="_blank" rel="noopener noreferrer">
                            <Button variant="ghost" size="icon" className="h-8 w-8"><ExternalLink className="h-3.5 w-3.5" /></Button>
                          </a>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDeleteDocument(doc.filename)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="details">
            <Card>
              <CardContent className="p-4">
                <dl className="grid gap-3 sm:grid-cols-2">
                  {[
                    ['Loan Number', loan.loanNumber],
                    ['Loan Type', loan.loanType],
                    ['Principal', formatCurrency(loan.principalAmount)],
                    ['Interest Rate', `${loan.annualInterestRate}% p.a.`],
                    ['Tenure', `${loan.tenureMonths} months`],
                    ['EMI Amount', formatCurrency(loan.emiAmount)],
                    ['Start Date', formatDate(loan.startDate)],
                    ['End Date', formatDate(loan.endDate)],
                    ['Status', loan.status],
                    ['Notes', loan.notes || '—'],
                  ].map(([label, value]) => (
                    <div key={label} className="border rounded-lg p-3">
                      <dt className="text-xs text-muted-foreground">{label}</dt>
                      <dd className="text-sm font-medium mt-0.5 capitalize">{value}</dd>
                    </div>
                  ))}
                </dl>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
