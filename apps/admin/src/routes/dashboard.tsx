import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, FileText, Inbox, Package, Users as UsersIcon, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { api, type ApiEnvelope } from '@/lib/api';
import { useAuth } from '@/providers/auth-provider';
import { cn } from '@/lib/utils';

interface Stats {
  totalArticles?: number;
  totalProducts?: number;
  totalUsers?: number;
  newInquiries?: number;
  activeSubscriptions?: number;
}

function useDashboardStats() {
  return useQuery({
    queryKey: ['dashboard', 'stats'],
    queryFn: async () => {
      type Counts = Record<string, number | undefined>;
      const content = await api.get<ApiEnvelope<Counts>>('/analytics/content').catch(() => null);
      const inquiries = await api.get<ApiEnvelope<Counts>>('/analytics/inquiries').catch(() => null);
      const subs = await api.get<ApiEnvelope<Counts>>('/analytics/subscriptions').catch(() => null);
      const users = await api.get<ApiEnvelope<unknown[]>>('/users', { query: { limit: 1 } }).catch(() => null);
      const stats: Stats = {
        totalArticles: content?.data?.articles ?? content?.data?.total,
        totalProducts: undefined,
        newInquiries: inquiries?.data?.new ?? inquiries?.data?.total,
        activeSubscriptions: subs?.data?.active ?? subs?.data?.total,
        totalUsers: users?.meta?.total,
      };
      return stats;
    },
  });
}

interface KpiCardProps {
  label: string;
  value?: number | string;
  delta?: string;
  icon: React.ComponentType<{ className?: string }>;
  href?: string;
  loading?: boolean;
  accent?: 'blue' | 'green' | 'amber' | 'violet';
}

function KpiCard({ label, value, delta, icon: Icon, href, loading, accent = 'blue' }: KpiCardProps) {
  const accentBg = {
    blue: 'bg-blue-500/10 text-blue-500',
    green: 'bg-emerald-500/10 text-emerald-500',
    amber: 'bg-amber-500/10 text-amber-500',
    violet: 'bg-violet-500/10 text-violet-500',
  }[accent];

  const inner = (
    <Card className="group h-full transition-all hover:shadow-elevated hover:border-border/80">
      <CardContent className="p-5 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</span>
          <div className={cn('flex h-8 w-8 items-center justify-center rounded-md', accentBg)}>
            <Icon className="h-4 w-4" />
          </div>
        </div>
        {loading ? (
          <Skeleton className="h-7 w-20" />
        ) : (
          <div className="text-2xl font-semibold tracking-tight">{value ?? '—'}</div>
        )}
        {delta && (
          <div className="flex items-center gap-1 text-xs text-emerald-500">
            <TrendingUp className="h-3 w-3" />
            {delta}
          </div>
        )}
      </CardContent>
    </Card>
  );

  return href ? <Link to={href}>{inner}</Link> : inner;
}

export function DashboardRoute() {
  const { user } = useAuth();
  const { data: stats, isLoading } = useDashboardStats();

  const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || user?.email?.split('@')[0] || 'there';

  return (
    <div className="space-y-8 animate-fade-in">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight">Welcome back, {fullName}</h2>
          <p className="text-sm text-muted-foreground">
            Here's what's happening across your content and customers today.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            All systems operational
          </Badge>
        </div>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Articles" value={stats?.totalArticles} icon={FileText} href="/articles" loading={isLoading} accent="blue" />
        <KpiCard label="New inquiries" value={stats?.newInquiries} icon={Inbox} href="/inquiries" loading={isLoading} accent="amber" />
        <KpiCard label="Active subscriptions" value={stats?.activeSubscriptions} icon={Package} href="/subscriptions" loading={isLoading} accent="green" />
        <KpiCard label="Team users" value={stats?.totalUsers} icon={UsersIcon} href="/users" loading={isLoading} accent="violet" />
      </section>

      <section className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-start justify-between space-y-0">
            <div>
              <CardTitle>Recent activity</CardTitle>
              <CardDescription>What's been happening across the workspace</CardDescription>
            </div>
            <Button variant="ghost" size="sm" className="text-xs">
              View all <ArrowUpRight className="h-3 w-3" />
            </Button>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground mb-3">
                <TrendingUp className="h-5 w-5" />
              </div>
              <p className="text-sm font-medium">Activity feed coming soon</p>
              <p className="text-xs text-muted-foreground mt-1 max-w-sm">
                Article publishes, new inquiries, and team actions will appear here.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Quick actions</CardTitle>
            <CardDescription>Jump straight to common tasks</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <QuickAction href="/articles" label="Write an article" sub="Create and publish" disabled />
            <QuickAction href="/products" label="Add a product" sub="Catalog management" disabled />
            <QuickAction href="/inquiries" label="Review inquiries" sub="Customer messages" disabled />
            <QuickAction href="/media" label="Upload media" sub="Images & files" disabled />
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

function QuickAction({ href, label, sub, disabled }: { href: string; label: string; sub: string; disabled?: boolean }) {
  const content = (
    <div
      className={cn(
        'flex items-center justify-between rounded-md border border-border px-3 py-2.5 transition-colors',
        disabled ? 'opacity-60' : 'hover:border-primary/50 hover:bg-accent cursor-pointer',
      )}
    >
      <div className="min-w-0">
        <div className="text-sm font-medium truncate">{label}</div>
        <div className="text-xs text-muted-foreground truncate">{sub}</div>
      </div>
      <ArrowUpRight className="h-4 w-4 text-muted-foreground shrink-0 ml-2" />
    </div>
  );
  return disabled ? content : <Link to={href}>{content}</Link>;
}
