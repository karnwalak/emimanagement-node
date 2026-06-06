'use client';
import { useEffect, useState } from 'react';
import { Download, FileSpreadsheet, FileText, Loader2, History } from 'lucide-react';
import { toast } from 'sonner';
import { Header } from '@/components/layout/header';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { reportsApi, loansApi } from '@/lib/api';
import { formatCurrency, formatDate, downloadBlob } from '@/lib/utils';
import type { Loan } from '@/types';

export default function ReportsPage() {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [selectedLoan, setSelectedLoan] = useState('');
  const [payments, setPayments] = useState<any[]>([]);
  const [loadingPayments, setLoadingPayments] = useState(true);
  const [exporting, setExporting] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      loansApi.getAll({ limit: 100 }),
      reportsApi.getPaymentHistory(),
    ]).then(([loansRes, paymentsRes]) => {
      setLoans(loansRes.data.data.loans);
      setPayments(paymentsRes.data.data.payments);
    }).catch(() => toast.error('Failed to load data'))
    .finally(() => setLoadingPayments(false));
  }, []);

  const handleExport = async (type: string) => {
    if ((type === 'emi-excel' || type === 'emi-csv') && !selectedLoan) {
      toast.error('Please select a loan first');
      return;
    }
    setExporting(type);
    try {
      let res: any;
      let filename: string;
      if (type === 'summary-excel') {
        res = await reportsApi.exportLoanSummaryExcel();
        filename = `loan-summary-${Date.now()}.xlsx`;
      } else if (type === 'emi-excel') {
        res = await reportsApi.exportEmiScheduleExcel(selectedLoan);
        filename = `emi-schedule-${Date.now()}.xlsx`;
      } else {
        res = await reportsApi.exportEmiScheduleCsv(selectedLoan);
        filename = `emi-schedule-${Date.now()}.csv`;
      }
      downloadBlob(res.data, filename);
      toast.success('Export successful!');
    } catch { toast.error('Export failed'); }
    finally { setExporting(null); }
  };

  return (
    <div>
      <Header title="Reports" subtitle="Export loan summaries and EMI schedules" />
      <div className="p-6 space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card className="card-hover">
            <CardHeader>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-100 dark:bg-green-900/20 mb-2">
                <FileSpreadsheet className="h-5 w-5 text-green-600" />
              </div>
              <CardTitle className="text-base">Loan Summary</CardTitle>
              <CardDescription>All loans with financial details in one spreadsheet</CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full gap-2" onClick={() => handleExport('summary-excel')} disabled={exporting === 'summary-excel'}>
                {exporting === 'summary-excel' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                Export as Excel
              </Button>
            </CardContent>
          </Card>

          <Card className="card-hover">
            <CardHeader>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/20 mb-2">
                <FileSpreadsheet className="h-5 w-5 text-blue-600" />
              </div>
              <CardTitle className="text-base">EMI Schedule (Excel)</CardTitle>
              <CardDescription>Full EMI amortization schedule with payment status</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Select value={selectedLoan} onValueChange={setSelectedLoan}>
                <SelectTrigger className="text-sm"><SelectValue placeholder="Select a loan" /></SelectTrigger>
                <SelectContent>
                  {loans.map((l) => <SelectItem key={l._id} value={l._id}>{l.loanName}</SelectItem>)}
                </SelectContent>
              </Select>
              <Button className="w-full gap-2" onClick={() => handleExport('emi-excel')} disabled={exporting === 'emi-excel' || !selectedLoan}>
                {exporting === 'emi-excel' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                Export as Excel
              </Button>
            </CardContent>
          </Card>

          <Card className="card-hover">
            <CardHeader>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-100 dark:bg-orange-900/20 mb-2">
                <FileText className="h-5 w-5 text-orange-600" />
              </div>
              <CardTitle className="text-base">EMI Schedule (CSV)</CardTitle>
              <CardDescription>Export EMI schedule as CSV for spreadsheet tools</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Select value={selectedLoan} onValueChange={setSelectedLoan}>
                <SelectTrigger className="text-sm"><SelectValue placeholder="Select a loan" /></SelectTrigger>
                <SelectContent>
                  {loans.map((l) => <SelectItem key={l._id} value={l._id}>{l.loanName}</SelectItem>)}
                </SelectContent>
              </Select>
              <Button variant="outline" className="w-full gap-2" onClick={() => handleExport('emi-csv')} disabled={exporting === 'emi-csv' || !selectedLoan}>
                {exporting === 'emi-csv' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                Export as CSV
              </Button>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2"><History className="h-4 w-4" />Payment History</CardTitle>
            <CardDescription>All EMI payments made across your loans</CardDescription>
          </CardHeader>
          <CardContent>
            {loadingPayments ? (
              <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
            ) : payments.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground text-sm">No payments recorded yet.</div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <div className="min-w-[560px]">
                    <div className="grid grid-cols-6 gap-2 text-xs font-semibold text-muted-foreground px-3 py-2 border-b">
                      <span>Loan</span><span>EMI #</span><span>Due Date</span><span>Paid Date</span><span>Amount</span><span>Status</span>
                    </div>
                    <div className="divide-y max-h-[400px] overflow-y-auto">
                      {payments.map((p, i) => (
                        <div key={i} className="grid grid-cols-6 gap-2 text-xs px-3 py-2.5 hover:bg-accent/20">
                          <span className="font-medium truncate">{p.loanName}</span>
                          <span>#{p.emiNumber}</span>
                          <span>{formatDate(p.dueDate)}</span>
                          <span>{p.paidDate ? formatDate(p.paidDate) : '—'}</span>
                          <span className="font-semibold text-green-600">{formatCurrency(p.paidAmount)}</span>
                          <span>
                            <Badge variant="success" className="text-xs">{p.status.replace('_', ' ')}</Badge>
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mt-3 text-right">{payments.length} payments total · Total paid: {formatCurrency(payments.reduce((s, p) => s + p.paidAmount, 0))}</p>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
