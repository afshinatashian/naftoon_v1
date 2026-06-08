import { useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Loader2, CreditCard, User as UserIcon, Calendar } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';
import { api, type ApiEnvelope } from '@/lib/api';
import { useDebounce } from '@/hooks/use-debounce';
import { PageHeader } from '@/components/layout/page-header';
import { DataTable } from '@/components/data-table/data-table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatDate, formatRelative } from '@/lib/utils';

type SubscriptionStatus = 'ACTIVE' | 'EXPIRED' | 'CANCELLED' | 'PENDING';
type SubscriptionPlan = 'MONTHLY' | 'YEARLY' | 'ENTERPRISE';

const STATUS_META: Record<SubscriptionStatus, { label: string; variant: 'success' | 'outline' | 'destructive' | 'warning'; dot: string }> = {
  ACTIVE: { label: 'Active', variant: 'success', dot: 'bg-emerald-500' },
  EXPIRED: { label: 'Expired', variant: 'outline', dot: 'bg-muted-foreground' },
  CANCELLED: { label: 'Cancelled', variant: 'destructive', dot: 'bg-destructive' },
  PENDING: { label: 'Pending', variant: 'warning', dot: 'bg-amber-500' },
};

const PLAN_LABELS: Record<SubscriptionPlan, string> = {
  MONTHLY: 'Monthly', YEARLY: 'Yearly', ENTERPRISE: 'Enterprise',
};

interface Subscription {
  id: number;
  userId: number;
  plan: SubscriptionPlan;
  status: SubscriptionStatus;
  startDate: string;
  endDate: string;
  cancelledAt?: string | null;
  user?: { id: number; email: string; firstName?: string | null; lastName?: string | null; company?: string | null } | null;
  createdAt: string;
}

function useSubscriptionList(params: { page: number; limit: number; status?: string }) {
  return useQuery({
    queryKey: ['subscriptions-admin', 'list', params],
    queryFn: async () => {
      const json = await api.get<ApiEnvelope<Subscription[]>>('/subscriptions/admin', {
        query: {
          page: params.page,
          limit: params.limit,
          status: params.status,
        },
      });
      return {
        items: json.data ?? [],
        total: json.meta?.total ?? json.data?.length ?? 0,
        totalPages: json.meta?.totalPages ?? 1,
      };
    },
  });
}

function useSubscription(id: number | null) {
  return useQuery({
    queryKey: ['subscriptions-admin', 'detail', id],
    queryFn: async () => {
      if (!id) throw new Error('no id');
      const json = await api.get<ApiEnvelope<Subscription>>(`/subscriptions/admin/${id}`);
      return json.data;
    },
    enabled: !!id,
  });
}

function StatusBadge({ status }: { status: SubscriptionStatus }) {
  const meta = STATUS_META[status];
  return (
    <Badge variant={meta.variant} className="gap-1.5">
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </Badge>
  );
}

export function SubscriptionsListRoute() {
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search, 300);
  const [status, setStatus] = useState<string>('ALL');
  const [page, setPage] = useState(0);

  const { data, isLoading, isFetching } = useSubscriptionList({
    page: page + 1, limit: 20,
    status: status === 'ALL' ? undefined : status,
  });

  // Client-side filter by search (server doesn't accept search on this endpoint based on schema)
  const items = useMemo(() => {
    if (!debounced) return data?.items ?? [];
    const q = debounced.toLowerCase();
    return (data?.items ?? []).filter((s) => {
      const name = [s.user?.firstName, s.user?.lastName].filter(Boolean).join(' ').toLowerCase();
      return s.user?.email?.toLowerCase().includes(q) || name.includes(q) || s.user?.company?.toLowerCase().includes(q);
    });
  }, [data?.items, debounced]);

  const columns = useMemo<ColumnDef<Subscription>[]>(() => [
    {
      id: 'customer', header: 'Customer',
      cell: ({ row }) => {
        const u = row.original.user;
        const name = [u?.firstName, u?.lastName].filter(Boolean).join(' ');
        return (
          <div className="min-w-0">
            <Link to={`/subscriptions/${row.original.id}`} className="text-sm font-medium hover:underline" onClick={(e) => e.stopPropagation()}>
              {name || u?.email || `User #${row.original.userId}`}
            </Link>
            <div className="text-xs text-muted-foreground truncate">{u?.email}</div>
          </div>
        );
      },
    },
    { id: 'plan', header: 'Plan', size: 130, cell: ({ row }) => <Badge variant="secondary">{PLAN_LABELS[row.original.plan]}</Badge> },
    { id: 'status', header: 'Status', size: 130, cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { id: 'startDate', header: 'Started', size: 120, cell: ({ row }) => <span className="text-xs text-muted-foreground">{formatDate(row.original.startDate)}</span> },
    { id: 'endDate', header: 'Ends', size: 120, cell: ({ row }) => <span className="text-xs text-muted-foreground">{formatDate(row.original.endDate)}</span> },
  ], []);

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader title="Subscriptions" description="All customer subscriptions and their current state." />
      <DataTable
        data={items} columns={columns}
        pageIndex={page} pageCount={data?.totalPages ?? 1} total={data?.total ?? 0} pageSize={20} onPageChange={setPage}
        isLoading={isLoading} isFetching={isFetching}
        rowId={(r) => String(r.id)}
        toolbar={() => (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:flex-wrap">
            <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} placeholder="Search by email, name or company…" className="max-w-md flex-1 min-w-[200px]" />
            <Select value={status} onValueChange={(v) => { setStatus(v); setPage(0); }}>
              <SelectTrigger className="w-[160px]"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All statuses</SelectItem>
                {Object.entries(STATUS_META).map(([k, m]) => <SelectItem key={k} value={k}>{m.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        )}
        emptyState={<div className="py-8 text-center"><CreditCard className="h-8 w-8 mx-auto text-muted-foreground mb-2" /><p className="text-sm font-medium">No subscriptions yet</p></div>}
      />
    </div>
  );
}

export function SubscriptionDetailRoute() {
  const { id } = useParams();
  const itemId = Number(id);
  const { data: sub, isLoading } = useSubscription(itemId);

  if (isLoading || !sub) {
    return <div className="flex items-center justify-center py-16 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading…</div>;
  }

  const name = [sub.user?.firstName, sub.user?.lastName].filter(Boolean).join(' ') || sub.user?.email || `User #${sub.userId}`;
  const daysLeft = Math.ceil((new Date(sub.endDate).getTime() - Date.now()) / 86400000);

  return (
    <div className="space-y-6 animate-fade-in">
      <header className="space-y-2">
        <Button variant="ghost" size="sm" asChild className="-ml-2 text-muted-foreground">
          <Link to="/subscriptions"><ArrowLeft /> Back to subscriptions</Link>
        </Button>
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-2xl font-semibold tracking-tight">Subscription #{sub.id}</h2>
          <StatusBadge status={sub.status} />
          <Badge variant="secondary">{PLAN_LABELS[sub.plan]}</Badge>
        </div>
      </header>

      <div className="grid gap-5 lg:grid-cols-3">
        <KpiCard label="Days remaining" value={Math.max(0, daysLeft)} icon={Calendar} />
        <KpiCard label="Started" value={formatRelative(sub.startDate)} icon={Calendar} />
        <KpiCard label="Ends" value={formatDate(sub.endDate)} icon={Calendar} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Customer</CardTitle>
            <CardDescription>Subscriber details.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <Row icon={UserIcon} label="Name" value={name} />
            <Row icon={UserIcon} label="Email" value={sub.user?.email ?? '—'} />
            {sub.user?.company && <Row icon={UserIcon} label="Company" value={sub.user.company} />}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Lifecycle</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <Row icon={Calendar} label="Created" value={formatDate(sub.createdAt, { hour: 'numeric', minute: 'numeric' })} />
            {sub.cancelledAt && <Row icon={Calendar} label="Cancelled" value={formatDate(sub.cancelledAt, { hour: 'numeric', minute: 'numeric' })} />}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function KpiCard({ label, value, icon: Icon }: { label: string; value: React.ReactNode; icon: React.ComponentType<{ className?: string }> }) {
  return (
    <Card>
      <CardContent className="p-5 flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-xs uppercase tracking-wider text-muted-foreground">{label}</span>
          <Icon className="h-4 w-4 text-muted-foreground" />
        </div>
        <div className="text-2xl font-semibold tracking-tight">{value}</div>
      </CardContent>
    </Card>
  );
}

function Row({ icon: Icon, label, value }: { icon: React.ComponentType<{ className?: string }>; label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2">
      <Icon className="h-4 w-4 text-muted-foreground mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1">
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="text-sm truncate">{value}</div>
      </div>
    </div>
  );
}
