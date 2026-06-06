'use client';
import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Plus, Search, Filter, Loader2, CreditCard, TrendingUp, Calendar,
  MoreVertical, Eye, Edit, Trash2, FileText,
} from 'lucide-react';
import { toast } from 'sonner';
import { Header } from '@/components/layout/header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { loansApi } from '@/lib/api';
import { formatCurrency, formatDate, getLoanTypeColor, getStatusColor } from '@/lib/utils';
import type { Loan } from '@/types';

const LOAN_TYPES = ['all', 'home', 'personal', 'car', 'education', 'business', 'other'];
const STATUSES = ['all', 'active', 'closed', 'defaulted', 'foreclosed'];

function LoanCard({ loan, onDelete }: { loan: Loan; onDelete: (id: string) => void }) {
  const paidCount = loan.paidCount ?? loan.emiSchedule?.filter((e) => e.status === 'paid').length ?? 0;
  const progress = Math.round((paidCount / (loan.tenureMonths || 1)) * 100);
  console.log(loan);
  return (
    <Card className="card-hover group relative overflow-hidden">
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary/60 to-primary/20" />
      <CardContent className="p-5">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className={`rounded-lg p-2 ${getLoanTypeColor(loan.loanType)}`}>
              <CreditCard className="h-4 w-4" />
            </div>
            <div>
              <p className="font-semibold text-sm leading-none">{loan.loanName}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{loan.lenderName} · {loan.loanNumber}</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Badge className={getStatusColor(loan.status)} variant="outline">{loan.status}</Badge>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 mb-4">
          <div>
            <p className="text-xs text-muted-foreground">Principal</p>
            <p className="text-sm font-semibold">{formatCurrency(loan.principalAmount)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">EMI / Month</p>
            <p className="text-sm font-semibold">{formatCurrency(loan.emiAmount)}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Rate</p>
            <p className="text-sm font-semibold">{loan.annualInterestRate}% p.a.</p>
          </div>
        </div>

        <div className="mb-3">
          <div className="flex justify-between text-xs text-muted-foreground mb-1">
            <span>{paidCount} of {loan.tenureMonths} EMIs paid</span>
            <span>{progress}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
            <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${progress}%` }} />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t">
          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Calendar className="h-3 w-3" />
            <span>Ends {formatDate(loan.endDate)}</span>
          </div>
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <Link href={`/loans/${loan._id}`}>
              <Button variant="ghost" size="icon" className="h-7 w-7"><Eye className="h-3.5 w-3.5" /></Button>
            </Link>
            <Link href={`/loans/${loan._id}/edit`}>
              <Button variant="ghost" size="icon" className="h-7 w-7"><Edit className="h-3.5 w-3.5" /></Button>
            </Link>
            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => onDelete(loan._id)}>
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function LoansPage() {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [loanType, setLoanType] = useState('all');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const fetchLoans = useCallback(async () => {
    setLoading(true);
    try {
      const params: any = { page, limit: 12 };
      if (search) params.search = search;
      if (loanType !== 'all') params.loanType = loanType;
      if (status !== 'all') params.status = status;
      const res = await loansApi.getAll(params);
      setLoans(res.data.data.loans);
      setTotalPages(res.data.data.pagination.totalPages);
      setTotal(res.data.data.pagination.total);
    } catch (err) {
      toast.error('Failed to load loans');
    } finally {
      setLoading(false);
    }
  }, [page, search, loanType, status]);

  useEffect(() => { fetchLoans(); }, [fetchLoans]);

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this loan? This cannot be undone.')) return;
    try {
      await loansApi.delete(id);
      toast.success('Loan deleted successfully');
      fetchLoans();
    } catch {
      toast.error('Failed to delete loan');
    }
  };

  return (
    <div>
      <Header title="My Loans" subtitle={`${total} loan${total !== 1 ? 's' : ''} tracked`} />
      <div className="p-6 space-y-5">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search loans by name, lender, number..." className="pl-9" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <div className="grid grid-cols-2 gap-3 sm:flex">
            <Select value={loanType} onValueChange={(v) => { setLoanType(v); setPage(1); }}>
              <SelectTrigger className="w-full sm:w-[150px]"><SelectValue placeholder="Loan Type" /></SelectTrigger>
              <SelectContent>
                {LOAN_TYPES.map((t) => <SelectItem key={t} value={t}>{t === 'all' ? 'All Types' : t.charAt(0).toUpperCase() + t.slice(1)}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={status} onValueChange={(v) => { setStatus(v); setPage(1); }}>
              <SelectTrigger className="w-full sm:w-[140px]"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                {STATUSES.map((s) => <SelectItem key={s} value={s}>{s === 'all' ? 'All Status' : s.charAt(0).toUpperCase() + s.slice(1)}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <Link href="/loans/create" className="sm:w-auto">
            <Button className="w-full gap-2 whitespace-nowrap sm:w-auto"><Plus className="h-4 w-4" />Add Loan</Button>
          </Link>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : loans.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <CreditCard className="h-12 w-12 text-muted-foreground/40 mb-4" />
            <h3 className="font-semibold text-lg mb-2">No loans found</h3>
            <p className="text-muted-foreground text-sm mb-4">{search || loanType !== 'all' || status !== 'all' ? 'Try adjusting your filters.' : 'Add your first loan to get started.'}</p>
            {!search && loanType === 'all' && status === 'all' && (
              <Link href="/loans/create"><Button className="gap-2"><Plus className="h-4 w-4" />Add Loan</Button></Link>
            )}
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {loans.map((loan) => <LoanCard key={loan._id} loan={loan} onDelete={handleDelete} />)}
            </div>
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 pt-4">
                <Button variant="outline" size="sm" onClick={() => setPage((p) => p - 1)} disabled={page === 1}>Previous</Button>
                <span className="text-sm text-muted-foreground">Page {page} of {totalPages}</span>
                <Button variant="outline" size="sm" onClick={() => setPage((p) => p + 1)} disabled={page === totalPages}>Next</Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
