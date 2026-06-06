import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from '@/components/providers/theme-provider';
import { Toaster } from 'sonner';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: { default: 'EMI Manager - Loan & EMI Tracker', template: '%s | EMI Manager' },
  description: 'Complete loan and EMI management system. Track all your loans, EMIs, and payments in one place.',
  keywords: ['EMI', 'Loan Management', 'Finance', 'EMI Tracker', 'Loan Tracker'],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange={false}>
          {children}
          <Toaster position="top-right" richColors expand={false} />
        </ThemeProvider>
      </body>
    </html>
  );
}
