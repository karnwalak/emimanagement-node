'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, Save, ArrowLeft, Upload, X } from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';
import { Header } from '@/components/layout/header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { loansApi } from '@/lib/api';

const schema = z.object({
  loanName: z.string().min(2, 'Required'),
  lenderName: z.string().min(2, 'Required'),
  loanType: z.string(),
  status: z.string(),
  notes: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export default function EditLoanPage() {
  const { id } = useParams();
  const router = useRouter();
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(true);

  const { register, handleSubmit, control, reset, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  useEffect(() => {
    loansApi.getOne(id as string).then((res) => {
      const loan = res.data.data.loan;
      reset({ loanName: loan.loanName, lenderName: loan.lenderName, loanType: loan.loanType, status: loan.status, notes: loan.notes || '' });
    }).catch(() => { toast.error('Loan not found'); router.push('/loans'); })
    .finally(() => setLoading(false));
  }, [id]);

  const onSubmit = async (data: FormData) => {
    const fd = new FormData();
    Object.entries(data).forEach(([k, v]) => { if (v !== undefined) fd.append(k, String(v)); });
    files.forEach((f) => fd.append('documents', f));
    try {
      await loansApi.update(id as string, fd);
      toast.success('Loan updated successfully');
      router.push(`/loans/${id}`);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Update failed');
    }
  };

  if (loading) return (
    <div><Header title="Edit Loan" />
    <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div></div>
  );

  return (
    <div>
      <Header title="Edit Loan" subtitle="Update loan information and add documents" />
      <div className="p-6 max-w-2xl mx-auto space-y-6">
        <Link href={`/loans/${id}`}><Button variant="outline" size="sm" className="gap-1"><ArrowLeft className="h-3 w-3" />Back</Button></Link>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <Card>
            <CardHeader><CardTitle className="text-base">Loan Information</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Loan Name *</Label>
                  <Input {...register('loanName')} />
                  {errors.loanName && <p className="text-xs text-destructive">{errors.loanName.message}</p>}
                </div>
                <div className="space-y-2">
                  <Label>Lender *</Label>
                  <Input {...register('lenderName')} />
                  {errors.lenderName && <p className="text-xs text-destructive">{errors.lenderName.message}</p>}
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Loan Type</Label>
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
                  <Label>Status</Label>
                  <Controller name="status" control={control} render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {['active', 'closed', 'defaulted', 'foreclosed'].map((s) => (
                          <SelectItem key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )} />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Notes</Label>
                <Input placeholder="Additional notes" {...register('notes')} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Add Documents</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <label className="flex flex-col items-center justify-center border-2 border-dashed rounded-lg p-5 cursor-pointer hover:bg-accent/30 transition-colors">
                <Upload className="h-5 w-5 text-muted-foreground mb-1.5" />
                <p className="text-sm text-muted-foreground">Upload additional documents</p>
                <input type="file" className="hidden" multiple accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                  onChange={(e) => setFiles(Array.from(e.target.files || []))} />
              </label>
              {files.length > 0 && (
                <div className="space-y-2">
                  {files.map((f, i) => (
                    <div key={i} className="flex items-center justify-between text-sm p-2 rounded border">
                      <span className="truncate">{f.name}</span>
                      <button type="button" onClick={() => setFiles(files.filter((_, j) => j !== i))}><X className="h-4 w-4 text-muted-foreground" /></button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <div className="flex gap-3">
            <Link href={`/loans/${id}`} className="flex-1"><Button type="button" variant="outline" className="w-full">Cancel</Button></Link>
            <Button type="submit" className="flex-1 gap-2" disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {isSubmitting ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
