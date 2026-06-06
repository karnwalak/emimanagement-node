'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import {
  CreditCard, TrendingUp, TrendingDown, DollarSign, AlertCircle,
  Clock, CheckCircle2, Plus, ArrowRight, Loader2,
} from 'lucide-react';
import { Header } from '@/components/layout/header';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { loansApi } from '@/lib/api';
import { formatCurrency, formatDate, daysUntil, getLoanTypeColor } from '@/lib/utils';
import { useAuthStore } from '@/store/auth.store';

const CHART_COLORS = ['#4f46e5', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

function StatCard({ title, value, subtitle, icon: Icon, variant = 'default' }: any) {
  const colors: Record<string, string> = {
    default: 'text-foreground',
    success: 'text-green-600 dark:text-green-400',
    warning: 'text-yellow-600 dark:text-yellow-400',
    danger: 'text-red-600 dark:text-red-400',
    info: 'text-blue-600 dark:text-blue-400',
  };
  const bgColors: Record<string, string> = {
    default: 'bg-primary/10',
    success: 'bg-green-100 dark:bg-green-900/20',
    warning: 'bg-yellow-100 dark:bg-yellow-900/20',
    danger: 'bg-red-100 dark:bg-red-900/20',
    info: 'bg-blue-100 dark:bg-blue-900/20',
  };

  return (
    <Card className="card-hover">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className={`rounded-lg p-2 ${bgColors[variant]}`}>
            <Icon className={`h-5 w-5 ${colors[variant]}`} />
          </div>
        </div>
        <div className={`text-2xl font-bold mb-1 ${colors[variant]}`}>{value}</div>
        <p className="text-sm font-medium text-foreground">{title}</p>
        {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
      </CardContent>
    </Card>
  );
}

function UpcomingEmiCard({ item }: { item: any }) {
  const days = item.daysUntilDue;
  return (
    <div className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-accent/30 transition-colors">
      <div className="flex items-center gap-3">
        <div className={`rounded-lg p-2 ${getLoanTypeColor(item.loan.loanType)}`}>
          <CreditCard className="h-4 w-4" />
        </div>
        <div>
          <p className="text-sm font-medium leading-none">{item.loan.loanName}</p>
          <p className="text-xs text-muted-foreground mt-1">Due: {formatDate(item.emi.dueDate)}</p>
        </div>
      </div>
      <div className="text-right">
        <p className="text-sm font-semibold">{formatCurrency(item.emi.amount)}</p>
        <Badge variant={days <= 3 ? 'danger' : days <= 7 ? 'warning' : 'info'} className="mt-1 text-xs">
          {days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `${days} days`}
        </Badge>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuthStore();

  useEffect(() => {
    loansApi.getSummary().then((res) => {
      setData(res.data.data);
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div>
        <Header title="Dashboard" subtitle="Welcome back!" />
        <div className="flex items-center justify-center h-96">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  const { summary, upcomingEmis, overdueEmis, charts } = data || {};

  return (
    <div>
      <Header title="Dashboard" subtitle={`Welcome back, ${user?.name}! Here's your financial overview.`} />
      <div className="p-6 space-y-6 animate-fade-in">

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard title="Total Loans" value={summary?.totalLoans || 0} subtitle={`${summary?.activeLoans || 0} active, ${summary?.closedLoans || 0} closed`} icon={CreditCard} variant="info" />
          <StatCard title="Total Outstanding" value={formatCurrency(summary?.totalOutstanding || 0)} subtitle="Remaining amount" icon={TrendingDown} variant="danger" />
          <StatCard title="Total Paid" value={formatCurrency(summary?.totalPaid || 0)} subtitle="All time" icon={CheckCircle2} variant="success" />
          <StatCard title="Upcoming EMIs" value={summary?.upcomingEmiCount || 0} subtitle={`${summary?.overdueEmiCount || 0} overdue`} icon={Clock} variant={summary?.overdueEmiCount > 0 ? 'warning' : 'default'} />
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-base">Monthly Payment Trend</CardTitle>
              <CardDescription>EMI payments over the last 12 months</CardDescription>
            </CardHeader>
            <CardContent>
              {charts?.monthlyTrend?.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <AreaChart data={charts.monthlyTrend}>
                    <defs>
                      <linearGradient id="colorAmt" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} className="text-muted-foreground" />
                    <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
                    <Tooltip formatter={(v: number) => formatCurrency(v)} labelFormatter={(l) => `Month: ${l}`} />
                    <Area type="monotone" dataKey="amount" stroke="#4f46e5" strokeWidth={2} fill="url(#colorAmt)" name="Amount Paid" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-[250px] items-center justify-center text-muted-foreground text-sm">
                  No payment data yet. Start tracking your EMIs.
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Loan Distribution</CardTitle>
              <CardDescription>By loan type</CardDescription>
            </CardHeader>
            <CardContent>
              {charts?.loanTypeDistribution?.length > 0 ? (
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={charts.loanTypeDistribution} dataKey="count" nameKey="type" cx="50%" cy="50%" outerRadius={80} labelLine={false} label={({ type, percent }) => `${type} ${(percent * 100).toFixed(0)}%`}>
                      {charts.loanTypeDistribution.map((_: any, i: number) => (
                        <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-[200px] items-center justify-center text-muted-foreground text-sm">No loans yet.</div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base">Upcoming EMIs</CardTitle>
                <CardDescription>Due in the next 30 days</CardDescription>
              </div>
              <Link href="/emis"><Button variant="ghost" size="sm" className="gap-1 text-xs">View All <ArrowRight className="h-3 w-3" /></Button></Link>
            </CardHeader>
            <CardContent>
              {upcomingEmis?.length > 0 ? (
                <div className="space-y-2">
                  {upcomingEmis.slice(0, 5).map((item: any, i: number) => (
                    <UpcomingEmiCard key={i} item={item} />
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <CheckCircle2 className="h-8 w-8 text-green-500 mb-2" />
                  <p className="text-sm font-medium">All EMIs are up to date!</p>
                  <p className="text-xs text-muted-foreground mt-1">No payments due in the next 30 days.</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base text-red-600 dark:text-red-400">Overdue EMIs</CardTitle>
                <CardDescription>Missed payment schedule</CardDescription>
              </div>
              <Link href="/emis?status=overdue"><Button variant="ghost" size="sm" className="gap-1 text-xs">View All <ArrowRight className="h-3 w-3" /></Button></Link>
            </CardHeader>
            <CardContent>
              {overdueEmis?.length > 0 ? (
                <div className="space-y-2">
                  {overdueEmis.slice(0, 5).map((item: any, i: number) => (
                    <div key={i} className="flex items-center justify-between p-3 rounded-lg border border-red-200 bg-red-50 dark:bg-red-900/10 dark:border-red-900/30">
                      <div>
                        <p className="text-sm font-medium">{item.loan.loanName}</p>
                        <p className="text-xs text-muted-foreground">Due: {formatDate(item.emi.dueDate)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-red-600">{formatCurrency(item.emi.amount)}</p>
                        <Badge variant="danger" className="text-xs mt-1">EMI #{item.emi.emiNumber}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <CheckCircle2 className="h-8 w-8 text-green-500 mb-2" />
                  <p className="text-sm font-medium">No overdue EMIs!</p>
                  <p className="text-xs text-muted-foreground mt-1">Great job keeping up with payments.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {(!summary?.totalLoans || summary.totalLoans === 0) && (
          <Card className="border-dashed border-2 bg-card/50">
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <CreditCard className="h-12 w-12 text-muted-foreground/50 mb-4" />
              <h3 className="text-lg font-semibold mb-2">Add your first loan</h3>
              <p className="text-muted-foreground text-sm mb-6 max-w-sm">Start tracking your loans, EMIs, and payments. Get insights into your financial health.</p>
              <Link href="/loans/create"><Button className="gap-2"><Plus className="h-4 w-4" />Add Loan</Button></Link>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
