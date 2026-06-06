'use client';
import { useEffect, useState } from 'react';
import { Bell, CheckCheck, Trash2, Loader2, AlertCircle, Clock, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { Header } from '@/components/layout/header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { notificationsApi } from '@/lib/api';
import { timeAgo } from '@/lib/utils';
import type { Notification } from '@/types';

const typeIcon: Record<string, any> = {
  upcoming_emi: Clock,
  overdue_emi: AlertCircle,
  loan_closed: CheckCircle2,
  payment_received: CheckCircle2,
  system: Bell,
};

const typeColor: Record<string, string> = {
  upcoming_emi: 'text-blue-500',
  overdue_emi: 'text-red-500',
  loan_closed: 'text-green-500',
  payment_received: 'text-green-500',
  system: 'text-gray-500',
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = async () => {
    try {
      const res = await notificationsApi.getAll();
      setNotifications(res.data.data.notifications);
      setUnreadCount(res.data.data.unreadCount);
    } catch { toast.error('Failed to load notifications'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchNotifications(); }, []);

  const markAsRead = async (id: string) => {
    await notificationsApi.markAsRead(id);
    setNotifications((prev) => prev.map((n) => n._id === id ? { ...n, isRead: true } : n));
    setUnreadCount((c) => Math.max(0, c - 1));
  };

  const markAllAsRead = async () => {
    await notificationsApi.markAllAsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    toast.success('All notifications marked as read');
  };

  const deleteNotification = async (id: string) => {
    await notificationsApi.delete(id);
    setNotifications((prev) => prev.filter((n) => n._id !== id));
    toast.success('Notification deleted');
  };

  return (
    <div>
      <Header title="Notifications" subtitle={`${unreadCount} unread`} />
      <div className="p-6 space-y-4">
        {unreadCount > 0 && (
          <div className="flex justify-end">
            <Button variant="outline" size="sm" className="gap-2" onClick={markAllAsRead}>
              <CheckCheck className="h-4 w-4" />Mark All as Read
            </Button>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Bell className="h-12 w-12 text-muted-foreground/40 mb-4" />
            <h3 className="font-semibold text-lg mb-1">All caught up!</h3>
            <p className="text-muted-foreground text-sm">No notifications yet. We'll alert you about upcoming EMIs.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {notifications.map((n) => {
              const Icon = typeIcon[n.type] || Bell;
              return (
                <div key={n._id} className={`flex items-start gap-3 p-4 rounded-lg border transition-colors ${!n.isRead ? 'bg-primary/5 border-primary/20' : 'bg-card hover:bg-accent/20'}`}>
                  <div className={`mt-0.5 ${typeColor[n.type] || 'text-muted-foreground'}`}>
                    <Icon className="h-5 w-5 shrink-0" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className={`text-sm font-medium leading-tight ${!n.isRead ? 'text-foreground' : 'text-muted-foreground'}`}>{n.title}</p>
                        <p className="text-sm text-muted-foreground mt-0.5 leading-relaxed">{n.message}</p>
                        <p className="text-xs text-muted-foreground/60 mt-1">{timeAgo(n.createdAt)}</p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {!n.isRead && <div className="h-2 w-2 rounded-full bg-primary" />}
                        {!n.isRead && (
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => markAsRead(n._id)}>
                            <CheckCheck className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={() => deleteNotification(n._id)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
