'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, CreditCard, FileText, Bell, BarChart3, User, LogOut,
  ChevronLeft, ChevronRight, TrendingUp, X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/auth.store';
import { useUiStore } from '@/store/ui.store';
import { authApi } from '@/lib/api';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { useState } from 'react';

const navItems = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/loans', icon: CreditCard, label: 'My Loans' },
  { href: '/emis', icon: TrendingUp, label: 'EMI Tracker' },
  { href: '/reports', icon: BarChart3, label: 'Reports' },
  { href: '/notifications', icon: Bell, label: 'Notifications' },
  { href: '/profile', icon: User, label: 'Profile' },
];

export function Sidebar() {
  const pathname = usePathname();
  const { user, clearAuth } = useAuthStore();
  const { mobileSidebarOpen, setMobileSidebarOpen } = useUiStore();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);

  const handleLogout = async () => {
    try {
      await authApi.logout();
    } catch {}
    clearAuth();
    router.push('/login');
    toast.success('Logged out successfully');
  };

  // On the mobile drawer we always render the full (expanded) sidebar.
  const closeMobile = () => setMobileSidebarOpen(false);

  return (
    <>
      {/* Backdrop — only on mobile when the drawer is open */}
      <div
        className={cn(
          'fixed inset-0 z-40 bg-black/50 backdrop-blur-sm transition-opacity duration-300 lg:hidden',
          mobileSidebarOpen ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
        onClick={closeMobile}
        aria-hidden="true"
      />

      <aside
        className={cn(
          // Mobile: fixed off-canvas drawer, full nav width
          'fixed inset-y-0 left-0 z-50 flex h-screen w-64 flex-col bg-sidebar text-sidebar-foreground border-r border-sidebar-border transition-transform duration-300',
          mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full',
          // Desktop: part of the flow, collapsible
          'lg:static lg:translate-x-0 lg:transition-all',
          collapsed ? 'lg:w-16' : 'lg:w-64',
        )}
      >
        {/* Desktop collapse toggle */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="absolute -right-3 top-8 z-10 hidden rounded-full border border-sidebar-border bg-background p-1 shadow-sm hover:bg-accent lg:block"
        >
          {collapsed ? <ChevronRight className="h-3 w-3" /> : <ChevronLeft className="h-3 w-3" />}
        </button>

        {/* Mobile close button */}
        <button
          onClick={closeMobile}
          className="absolute right-3 top-4 z-10 rounded-md p-1.5 text-sidebar-foreground/70 hover:bg-sidebar-accent lg:hidden"
          aria-label="Close menu"
        >
          <X className="h-5 w-5" />
        </button>

        <div className={cn('flex items-center gap-3 px-4 py-5 border-b border-sidebar-border', collapsed && 'lg:justify-center lg:px-2')}>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground font-bold text-lg">
            E
          </div>
          <div className={cn(collapsed && 'lg:hidden')}>
            <p className="font-bold text-sm">EMI Manager</p>
            <p className="text-xs text-sidebar-foreground/60">Loan Tracker</p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto py-4 scrollbar-hide">
          <ul className="space-y-1 px-2">
            {navItems.map((item) => {
              const active = pathname === item.href || pathname.startsWith(item.href + '/');
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={closeMobile}
                    className={cn(
                      'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150',
                      active
                        ? 'bg-sidebar-primary text-sidebar-primary-foreground shadow-sm'
                        : 'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
                      collapsed && 'lg:justify-center lg:px-2',
                    )}
                    title={collapsed ? item.label : undefined}
                  >
                    <item.icon className="h-5 w-5 shrink-0" />
                    <span className={cn(collapsed && 'lg:hidden')}>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className={cn('border-t border-sidebar-border p-3', collapsed && 'lg:flex lg:justify-center')}>
          <div className={cn('mb-2 flex items-center gap-2 px-1', collapsed && 'lg:hidden')}>
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/20 text-primary text-xs font-bold">
              {user?.name?.charAt(0)?.toUpperCase()}
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="truncate text-xs font-medium text-sidebar-foreground">{user?.name}</p>
              <p className="truncate text-xs text-sidebar-foreground/50">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className={cn(
              'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors',
              collapsed && 'lg:w-10 lg:justify-center lg:px-2',
            )}
            title={collapsed ? 'Logout' : undefined}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span className={cn(collapsed && 'lg:hidden')}>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
