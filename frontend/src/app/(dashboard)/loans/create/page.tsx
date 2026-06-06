'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, Plus, Calculator, Upload, X, ArrowLeft, Info } from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';
import { Header } from '@/components/layout/header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { loansApi } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';

const baseSchema = z.object({
  loanName: z.string().min(2, 'Loan name is required'),
  lenderName: z.string().min(2, 'Lender name is required'),
  loanType: z.string().min(1, 'Select a loan type'),
  principalAmount: z.number({ invalid_type_error: 'Enter a valid amount' }).min(1, 'Must be greater than 0'),
  annualInterestRate: z.number({ invalid_type_error: 'Enter a valid rate' }).min(0).max(100),
  startDate: z.string().min(1, 'Start date is required'),
  notes: z.string().optional(),
  tenureMonths: z.preprocess(
    (v) => (typeof v === 'number' && isNaN(v) ? undefined : v),
    z.number().min(1).max(600).optional()
  ),
  emiAmount: z.preprocess(
    (v) => (typeof v === 'number' && isNaN(v) ? undefined : v),
    z.number().min(1).optional()
  ),
});

type FormData = z.infer<typeof baseSchema>;

function calcEmi(p: number, r: number, n: number): number {
  if (r === 0) return p / n;
  const mr = r / 12 / 100;
  return (p * mr * Math.pow(1 + mr, n)) / (Math.pow(1 + mr, n) - 1);
}

function calcTenure(p: number, r: number, emi: number): number | null {
  if (r === 0) return Math.ceil(p / emi);
  const mr = r / 12 / 100;
  if (emi <= p * mr) return null;
  return Math.ceil(Math.log(emi / (emi - p * mr)) / Math.log(1 + mr));
}

export default function CreateLoanPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'tenure' | 'emi'>('tenure');
  const [files, setFiles] = useState<File[]>([]);
  const [preview, setPreview] = useState<{ emi?: number; tenure?: number } | null>(null);

  const { register, handleSubmit, watch, control, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(baseSchema),
    defaultValues: { loanType: 'other', startDate: new Date().toISOString().split('T')[0] },
  });

  const [principal, rate, tenure, emiAmt] = watch(['principalAmount', 'annualInterestRate', 'tenureMonths', 'emiAmount']);

  useEffect(() => {
    if (principal > 0 && rate >= 0) {
      if (mode === 'tenure' && tenure > 0) {
        setPreview({ emi: calcEmi(principal, rate, tenure) });
      } else if (mode === 'emi' && emiAmt > 0) {
        const t = calcTenure(principal, rate, emiAmt);
        setPreview({ tenure: t || undefined });
      }
    }
  }, [principal, rate, tenure, emiAmt, mode]);

  const onSubmit = async (data: FormData) => {
    const fd = new FormData();
    Object.entries(data).forEach(([k, v]) => { if (v !== undefined && v !== '') fd.append(k, String(v)); });
    files.forEach((f) => fd.append('documents', f));
    try {
      const res = await loansApi.create(fd);
      toast.success('Loan created successfully!');
      router.push(`/loans/${res.data.data._id}`);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to create loan');
    }
  };

  return (
    <div>
      <Header title="Add New Loan" subtitle="Track a new loan and auto-generate EMI schedule" />
      <div className="p-6 max-w-2xl mx-auto space-y-6">
        <Link href="/loans"><Button variant="outline" size="sm" className="gap-2"><ArrowLeft className="h-3 w-3" />Back to Loans</Button></Link>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <Card>
            <CardHeader><CardTitle className="text-base">Basic Information</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Loan Name *</Label>
                  <Input placeholder="e.g. HDFC Home Loan" {...register('loanName')} />
                  {errors.loanName && <p className="text-xs text-destructive">{errors.loanName.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label>Lender / Bank *</Label>
                  <Input placeholder="e.g. HDFC Bank" {...register('lenderName')} />
                  {errors.lenderName && <p className="text-xs text-destructive">{errors.lenderName.message}</p>}
                </div>
              </div>
              <div className="space-y-2">
                <Label>Loan Type *</Label>
                <Controller name="loanType" control={control} render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {['home', 'personal', 'car', 'education', 'business', 'other'].map((t) => (
                        <SelectItem key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)} Loan</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )} />
              </div>
              <div className="space-y-2">
                <Label>Notes (optional)</Label>
                <Input placeholder="Any additional notes about this loan" {...register('notes')} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Financial Details</CardTitle>
              <CardDescription>Enter principal amount, interest rate, and start date</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label>Principal Amount (₹) *</Label>
                  <Input type="number" placeholder="2000000" {...register('principalAmount', { valueAsNumber: true })} />
                  {errors.principalAmount && <p className="text-xs text-destructive">{errors.principalAmount.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label>Interest Rate (% p.a.) *</Label>
                  <Input type="number" step="0.01" placeholder="8.5" {...register('annualInterestRate', { valueAsNumber: true })} />
                  {errors.annualInterestRate && <p className="text-xs text-destructive">{errors.annualInterestRate.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label>Start Date *</Label>
                  <Input type="date" {...register('startDate')} />
                  {errors.startDate && <p className="text-xs text-destructive">{errors.startDate.message}</p>}
                </div>
              </div>

              <div className="border rounded-lg p-4 space-y-4 bg-muted/30">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <Calculator className="h-4 w-4 text-primary" />
                  EMI Calculation Mode
                </div>
                <Tabs value={mode} onValueChange={(v) => setMode(v as any)}>
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="tenure">Enter Tenure → Calculate EMI</TabsTrigger>
                    <TabsTrigger value="emi">Enter EMI → Calculate Tenure</TabsTrigger>
                  </TabsList>
                  <TabsContent value="tenure" className="mt-3">
                    <div className="space-y-2">
                      <Label>Loan Tenure (Months) *</Label>
                      <Input type="number" placeholder="240" {...register('tenureMonths', { valueAsNumber: true })} />
                      {preview?.emi && (
                        <div className="flex items-center gap-2 text-sm bg-primary/10 rounded-md p-2 mt-2">
                          <Info className="h-4 w-4 text-primary shrink-0" />
                          <span>Calculated EMI: <strong>{formatCurrency(preview.emi)}/month</strong></span>
                        </div>
                      )}
                    </div>
                  </TabsContent>
                  <TabsContent value="emi" className="mt-3">
                    <div className="space-y-2">
                      <Label>Monthly EMI Amount (₹) *</Label>
                      <Input type="number" placeholder="17356" {...register('emiAmount', { valueAsNumber: true })} />
                      {preview?.tenure && (
                        <div className="flex items-center gap-2 text-sm bg-primary/10 rounded-md p-2 mt-2">
                          <Info className="h-4 w-4 text-primary shrink-0" />
                          <span>Calculated Tenure: <strong>{preview.tenure} months ({Math.ceil(preview.tenure / 12)} years)</strong></span>
                        </div>
                      )}
                    </div>
                  </TabsContent>
                </Tabs>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Documents (Optional)</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <label className="flex flex-col items-center justify-center border-2 border-dashed rounded-lg p-6 cursor-pointer hover:bg-accent/30 transition-colors">
                <Upload className="h-6 w-6 text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground">Upload loan documents (PDF, JPG, PNG, DOCX)</p>
                <p className="text-xs text-muted-foreground/60 mt-1">Max 10MB per file</p>
                <input type="file" className="hidden" multiple accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                  onChange={(e) => setFiles(Array.from(e.target.files || []))} />
              </label>
              {files.length > 0 && (
                <div className="space-y-2">
                  {files.map((f, i) => (
                    <div key={i} className="flex items-center justify-between text-sm p-2 rounded border">
                      <span className="truncate">{f.name}</span>
                      <button type="button" onClick={() => setFiles(files.filter((_, j) => j !== i))}>
                        <X className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <div className="flex gap-3">
            <Link href="/loans" className="flex-1"><Button type="button" variant="outline" className="w-full">Cancel</Button></Link>
            <Button type="submit" className="flex-1 gap-2" disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              {isSubmitting ? 'Creating Loan...' : 'Create Loan'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
