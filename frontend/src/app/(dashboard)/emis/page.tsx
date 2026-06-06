'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Loader2, TrendingUp, AlertCircle, Clock, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { Header } from '@/components/layout/header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { loansApi } from '@/lib/api';
import { formatCurrency, formatDate, daysUntil, getLoanTypeColor, getStatusColor } from '@/lib/utils';

export default function AllEmisPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loansApi.getSummary().then((res) => setData(res.data.data))
      .catch(() => toast.error('Failed to load EMI data'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div><Header title="EMI Tracker" />
    <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div></div>
  );

  const { upcomingEmis = [], overdueEmis = [], summary = {} } = data || {};

  return (
    <div>
      <Header title="EMI Tracker" subtitle="All upcoming and overdue EMI payments" />
      <div className="p-6 space-y-6">
        <div className="grid gap-4 sm:grid-cols-4">
          <Card><CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-blue-600">{summary.upcomingEmiCount || 0}</p>
            <p className="text-xs text-muted-foreground mt-1">Upcoming (30 days)</p>
          </CardContent></Card>
          <Card><CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-red-600">{summary.overdueEmiCount || 0}</p>
            <p className="text-xs text-muted-foreground mt-1">Overdue</p>
          </CardContent></Card>
          <Card><CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-green-600">{formatCurrency(summary.totalPaid || 0)}</p>
            <p className="text-xs text-muted-foreground mt-1">Total Paid</p>
          </CardContent></Card>
          <Card><CardContent className="p-4 text-center">
            <p className="text-2xl font-bold">{formatCurrency(summary.totalOutstanding || 0)}</p>
            <p className="text-xs text-muted-foreground mt-1">Outstanding</p>
          </CardContent></Card>
        </div>

        {overdueEmis.length > 0 && (
          <Card className="border-red-200 dark:border-red-900/30">
            <CardHeader><CardTitle className="text-base text-red-600 flex items-center gap-2"><AlertCircle className="h-4 w-4" />Overdue EMIs ({overdueEmis.length})</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {overdueEmis.map((item: any, i: number) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-900/30">
                  <div>
                    <p className="text-sm font-semibold">{item.loan.loanName}</p>
                    <p className="text-xs text-muted-foreground">EMI #{item.emi.emiNumber} · Due: {formatDate(item.emi.dueDate)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p className="text-sm font-bold text-red-600">{formatCurrency(item.emi.amount)}</p>
                      <p className="text-xs text-muted-foreground">{Math.abs(daysUntil(item.emi.dueDate))} days overdue</p>
                    </div>
                    <Link href={`/loans/${item.loan._id}/emis`}><Button size="sm" variant="destructive">Pay Now</Button></Link>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><Clock className="h-4 w-4 text-blue-500" />Upcoming EMIs — Next 30 Days</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {upcomingEmis.length === 0 ? (
              <div className="flex flex-col items-center py-8 text-center">
                <CheckCircle2 className="h-8 w-8 text-green-500 mb-2" />
                <p className="text-sm font-medium">No upcoming EMIs in the next 30 days</p>
              </div>
            ) : upcomingEmis.map((item: any, i: number) => (
              <div key={i} className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent/20 transition-colors">
                <div className="flex items-center gap-3">
                  <div className={`rounded-lg p-2 ${getLoanTypeColor(item.loan.loanType)}`}>
                    <TrendingUp className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold">{item.loan.loanName}</p>
                    <p className="text-xs text-muted-foreground">EMI #{item.emi.emiNumber} · Due: {formatDate(item.emi.dueDate)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="text-sm font-bold">{formatCurrency(item.emi.amount)}</p>
                    <Badge variant={item.daysUntilDue <= 3 ? 'danger' : item.daysUntilDue <= 7 ? 'warning' : 'info'} className="text-xs">
                      {item.daysUntilDue === 0 ? 'Today' : item.daysUntilDue === 1 ? 'Tomorrow' : `${item.daysUntilDue} days`}
                    </Badge>
                  </div>
                  <Link href={`/loans/${item.loan._id}/emis`}><Button size="sm" variant="outline">Mark Paid</Button></Link>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
