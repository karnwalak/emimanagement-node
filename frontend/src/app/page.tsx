import Link from 'next/link';
import { ArrowRight, Shield, TrendingUp, Bell, FileText, BarChart3, CreditCard } from 'lucide-react';
import { Button } from '@/components/ui/button';

const features = [
  { icon: CreditCard, title: 'Multi-Loan Management', desc: 'Track home, car, personal, education, and business loans in one dashboard.' },
  { icon: TrendingUp, title: 'Auto EMI Calculation', desc: 'Enter principal + rate + tenure, system calculates EMI automatically. Or enter EMI amount to calculate tenure.' },
  { icon: Bell, title: 'Smart Reminders', desc: 'Get notified 7 days, 3 days, and 1 day before each EMI due date. Never miss a payment.' },
  { icon: FileText, title: 'Document Management', desc: 'Upload and store loan agreements, sanction letters, and payment receipts securely.' },
  { icon: BarChart3, title: 'Analytics & Reports', desc: 'Visual charts for monthly trends, loan distribution, payment history. Export to Excel or CSV.' },
  { icon: Shield, title: 'Secure & Private', desc: 'JWT authentication with refresh tokens. Your financial data stays private and secure.' },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <nav className="border-b bg-background/95 backdrop-blur sticky top-0 z-50">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold">E</div>
            <span className="font-bold text-lg">EMI Manager</span>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login"><Button variant="ghost">Sign In</Button></Link>
            <Link href="/register"><Button>Get Started <ArrowRight className="ml-2 h-4 w-4" /></Button></Link>
          </div>
        </div>
      </nav>

      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-background to-background pointer-events-none" />
        <div className="container relative py-24 text-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 border border-primary/20 px-4 py-1.5 text-sm text-primary font-medium mb-6">
            <TrendingUp className="h-4 w-4" />
            Smart Loan & EMI Management
          </div>
          <h1 className="text-5xl font-bold tracking-tight sm:text-6xl lg:text-7xl mb-6 bg-gradient-to-r from-foreground to-foreground/60 bg-clip-text text-transparent">
            Take Control of Your<br />
            <span className="text-primary">Loans & EMIs</span>
          </h1>
          <p className="mx-auto max-w-2xl text-lg text-muted-foreground mb-10">
            Track multiple loans, auto-calculate EMIs, get payment reminders, upload documents, and view financial analytics — all in one beautiful dashboard.
          </p>
          <div className="flex items-center justify-center gap-4">
            <Link href="/register"><Button size="lg" className="gap-2 text-base">Start for Free <ArrowRight className="h-5 w-5" /></Button></Link>
            <Link href="/login"><Button size="lg" variant="outline" className="text-base">Sign In</Button></Link>
          </div>
        </div>
      </section>

      <section className="container py-20">
        <div className="text-center mb-14">
          <h2 className="text-3xl font-bold mb-4">Everything you need to manage your loans</h2>
          <p className="text-muted-foreground max-w-xl mx-auto">From EMI calculation to payment tracking, we've got you covered with enterprise-grade features.</p>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="group rounded-xl border bg-card p-6 card-hover">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 group-hover:bg-primary/20 transition-colors">
                <f.icon className="h-6 w-6 text-primary" />
              </div>
              <h3 className="font-semibold mb-2">{f.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t bg-primary/5 py-16">
        <div className="container text-center">
          <h2 className="text-3xl font-bold mb-4">Ready to get started?</h2>
          <p className="text-muted-foreground mb-8 max-w-md mx-auto">Join thousands of users who track their loans and EMIs with EMI Manager.</p>
          <Link href="/register"><Button size="lg" className="gap-2">Create Free Account <ArrowRight className="h-5 w-5" /></Button></Link>
        </div>
      </section>

      <footer className="border-t py-8">
        <div className="container flex items-center justify-between text-sm text-muted-foreground">
          <p>© {new Date().getFullYear()} EMI Manager. All rights reserved.</p>
          <p>Built with Next.js, NestJS & MongoDB</p>
        </div>
      </footer>
    </div>
  );
}
