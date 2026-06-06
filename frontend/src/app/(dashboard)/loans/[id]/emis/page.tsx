'use client';
import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowLeft, CheckCircle2, AlertCircle, Clock, Upload, Loader2, X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Header } from '@/components/layout/header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { emisApi } from '@/lib/api';
import { formatCurrency, formatDate, getStatusColor } from '@/lib/utils';
import type { EmiInstallment } from '@/types';

const paymentSchema = z.object({
  status: z.enum(['paid', 'partially_paid', 'pending', 'overdue']),
  paidDate: z.string().optional(),
  paidAmount: z.number().optional(),
  transactionRef: z.string().optional(),
  paymentNotes: z.string().optional(),
  remarks: z.string().optional(),
});

type PaymentForm = z.infer<typeof paymentSchema>;

function EmiStatusIcon({ status }: { status: string }) {
  if (status === 'paid') return <CheckCircle2 className="h-4 w-4 text-green-500" />;
  if (status === 'overdue') return <AlertCircle className="h-4 w-4 text-red-500" />;
  return <Clock className="h-4 w-4 text-blue-500" />;
}

function PaymentModal({ emi, loanId, onClose, onSuccess }: { emi: EmiInstallment; loanId: string; onClose: () => void; onSuccess: () => void }) {
  const [proofFile, setProofFile] = useState<File | null>(null);
  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm<PaymentForm>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      status: emi.status as any,
      paidDate: emi.paidDate ? new Date(emi.paidDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      paidAmount: emi.paidAmount || emi.amount,
      transactionRef: emi.transactionRef || '',
      paymentNotes: emi.paymentNotes || '',
      remarks: emi.remarks || '',
    },
  });

  const onSubmit = async (data: PaymentForm) => {
    const fd = new FormData();
    Object.entries(data).forEach(([k, v]) => { if (v !== undefined && v !== '') fd.append(k, String(v)); });
    if (proofFile) fd.append('paymentProof', proofFile);
    try {
      await emisApi.updateEmi(loanId, emi.emiNumber, fd);
      toast.success('EMI updated successfully');
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Update failed');
    }
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Update EMI #{emi.emiNumber}</DialogTitle>
          <DialogDescription>Due: {formatDate(emi.dueDate)} · Amount: {formatCurrency(emi.amount)}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label>Payment Status *</Label>
            <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" {...register('status')}>
              <option value="paid">Paid</option>
              <option value="partially_paid">Partially Paid</option>
              <option value="pending">Pending</option>
              <option value="overdue">Overdue</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Paid Date</Label>
              <Input type="date" {...register('paidDate')} />
            </div>
            <div className="space-y-2">
              <Label>Paid Amount (₹)</Label>
              <Input type="number" step="0.01" {...register('paidAmount', { valueAsNumber: true })} />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Transaction Reference</Label>
            <Input placeholder="TXN123456" {...register('transactionRef')} />
          </div>
          <div className="space-y-2">
            <Label>Payment Notes</Label>
            <Input placeholder="Any notes about this payment" {...register('paymentNotes')} />
          </div>
          <div className="space-y-2">
            <Label>Payment Proof (optional)</Label>
            <label className="flex items-center gap-2 border rounded-md px-3 py-2 cursor-pointer hover:bg-accent/30 text-sm">
              <Upload className="h-4 w-4 text-muted-foreground" />
              {proofFile ? proofFile.name : 'Upload receipt/screenshot'}
              <input type="file" className="hidden" accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => setProofFile(e.target.files?.[0] || null)} />
            </label>
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting} className="gap-2">
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Payment
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function EmiSchedulePage() {
  const { id } = useParams();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selectedEmi, setSelectedEmi] = useState<EmiInstallment | null>(null);
  const [filter, setFilter] = useState('all');

  const fetchData = useCallback(async () => {
    try {
      const res = await emisApi.getSchedule(id as string);
      setData(res.data.data);
    } catch { toast.error('Failed to load EMI schedule'); }
    finally { setLoading(false); }
  }, [id]);

  useEffect(() => { fetchData(); }, [fetchData]);

  if (loading) return (
    <div><Header title="EMI Schedule" />
    <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div></div>
  );

  const { loan, schedule, stats } = data || {};
  const filtered = filter === 'all' ? schedule : schedule?.filter((e: EmiInstallment) => e.status === filter);

  return (
    <div>
      <Header title="EMI Tracker" subtitle={loan ? `${loan.loanName} · ${loan.lenderName}` : ''} />
      <div className="p-6 space-y-5">
        <Link href={`/loans/${id}`}><Button variant="outline" size="sm" className="gap-1"><ArrowLeft className="h-3 w-3" />Back to Loan</Button></Link>

        {stats && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {[
              { label: 'Total EMIs', value: stats.total, color: 'text-foreground' },
              { label: 'Paid', value: stats.paid, color: 'text-green-600' },
              { label: 'Pending', value: stats.pending, color: 'text-blue-600' },
              { label: 'Overdue', value: stats.overdue, color: 'text-red-600' },
              { label: 'Partially Paid', value: stats.partiallyPaid, color: 'text-yellow-600' },
            ].map(({ label, value, color }) => (
              <Card key={label}><CardContent className="p-4 text-center">
                <p className={`text-2xl font-bold ${color}`}>{value}</p>
                <p className="text-xs text-muted-foreground mt-1">{label}</p>
              </CardContent></Card>
            ))}
          </div>
        )}

        {stats && (
          <Card>
            <CardContent className="p-4">
              <div className="flex justify-between text-sm mb-2">
                <span className="font-medium">Payment Progress</span>
                <span>{stats.paid}/{stats.total} EMIs Paid</span>
              </div>
              <Progress value={stats.total ? (stats.paid / stats.total) * 100 : 0} className="h-2.5" />
              <div className="flex justify-between text-xs text-muted-foreground mt-2">
                <span className="text-green-600">Paid: {formatCurrency(stats.totalPaid)}</span>
                <span>Remaining: {formatCurrency(stats.totalRemaining)}</span>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="flex gap-2 flex-wrap">
          {['all', 'pending', 'paid', 'overdue', 'partially_paid'].map((s) => (
            <Button key={s} variant={filter === s ? 'default' : 'outline'} size="sm"
              onClick={() => setFilter(s)} className="capitalize">
              {s === 'all' ? 'All EMIs' : s.replace('_', ' ')}
            </Button>
          ))}
        </div>

        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <div className="min-w-[720px]">
                <div className="grid grid-cols-8 gap-2 text-xs font-semibold text-muted-foreground px-4 py-3 border-b">
                  <span>#</span><span>Due Date</span><span>EMI Amount</span><span>Principal</span><span>Interest</span><span>Balance</span><span>Status</span><span>Action</span>
                </div>
                <div className="divide-y max-h-[600px] overflow-y-auto">
                  {filtered?.map((emi: EmiInstallment) => (
                    <div key={emi.emiNumber} className={`grid grid-cols-8 gap-2 text-xs px-4 py-3 items-center hover:bg-accent/20 ${emi.status === 'overdue' ? 'bg-red-50/50 dark:bg-red-900/5' : ''}`}>
                      <span className="font-medium">#{emi.emiNumber}</span>
                      <span>{formatDate(emi.dueDate)}</span>
                      <span className="font-semibold">{formatCurrency(emi.amount)}</span>
                      <span>{formatCurrency(emi.principal)}</span>
                      <span>{formatCurrency(emi.interest)}</span>
                      <span>{formatCurrency(emi.outstandingBalance)}</span>
                      <span>
                        <Badge className={`${getStatusColor(emi.status)} text-xs`} variant="outline">
                          {emi.status.replace('_', ' ')}
                        </Badge>
                      </span>
                      <span>
                        {emi.status !== 'paid' && (
                          <Button variant="ghost" size="sm" className="h-6 text-xs px-2"
                            onClick={() => setSelectedEmi(emi)}>
                            Update
                          </Button>
                        )}
                        {emi.status === 'paid' && emi.paidDate && (
                          <span className="text-muted-foreground">{formatDate(emi.paidDate)}</span>
                        )}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {selectedEmi && (
        <PaymentModal
          emi={selectedEmi}
          loanId={id as string}
          onClose={() => setSelectedEmi(null)}
          onSuccess={fetchData}
        />
      )}
    </div>
  );
}
