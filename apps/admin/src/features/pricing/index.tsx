import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2, Plus, Trash2, MoreHorizontal, Pencil, RefreshCw, TrendingUp, TrendingDown, ArrowRight } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';
import { api, type ApiEnvelope } from '@/lib/api';
import { PageHeader } from '@/components/layout/page-header';
import { SaveBar } from '@/components/layout/save-bar';
import { DeleteDialog } from '@/components/layout/delete-dialog';
import { DataTable } from '@/components/data-table/data-table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { FormField } from '@/components/ui/form-field';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { formatRelative, cn } from '@/lib/utils';
import { toast } from 'sonner';

interface PriceSource {
  id: number;
  name: string;
  displayName: string;
  apiEndpoint?: string | null;
  apiKey?: string | null;
  isActive: boolean;
  syncInterval: number;
  lastSyncAt?: string | null;
  createdAt: string;
}

interface PriceData {
  id: number;
  productCode: string;
  productName: string;
  price: number;
  prevPrice?: number | null;
  currency: 'USD' | 'EUR' | 'IRR';
  unit?: string | null;
  source: string;
  isExclusive: boolean;
  timestamp: string;
}

function useSources() {
  return useQuery({
    queryKey: ['price-sources'],
    queryFn: async () => {
      const json = await api.get<ApiEnvelope<PriceSource[]>>('/pricing/sources');
      return json.data ?? [];
    },
  });
}

function usePrices() {
  return useQuery({
    queryKey: ['price-data'],
    queryFn: async () => {
      const json = await api.get<ApiEnvelope<PriceData[]>>('/pricing', { query: { limit: 50 } });
      return {
        items: json.data ?? [],
        total: json.meta?.total ?? json.data?.length ?? 0,
      };
    },
  });
}

const schema = z.object({
  name: z.string().min(1).max(100),
  displayName: z.string().min(1).max(200),
  apiEndpoint: z.string().url().or(z.literal('')).optional(),
  apiKey: z.string().optional(),
  isActive: z.boolean().default(true),
  syncInterval: z.coerce.number().int().min(30).default(300),
});
type FormValues = z.infer<typeof schema>;

export function PricingListRoute() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [tab, setTab] = useState('prices');
  const { data: sources, isLoading: sourcesLoading } = useSources();
  const { data: prices, isLoading: pricesLoading } = usePrices();
  const [deleteTarget, setDeleteTarget] = useState<PriceSource | null>(null);

  const triggerSync = useMutation({
    mutationFn: async () => { await api.post('/pricing/sync'); },
    onSuccess: () => {
      toast.success('Sync triggered');
      qc.invalidateQueries({ queryKey: ['price-data'] });
      qc.invalidateQueries({ queryKey: ['price-sources'] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'Sync failed'),
  });

  const deleteSource = useMutation({
    mutationFn: async (id: number) => { await api.delete(`/pricing/sources/${id}`); },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['price-sources'] }),
  });

  const priceColumns = useMemo<ColumnDef<PriceData>[]>(() => [
    {
      id: 'product', header: 'Product',
      cell: ({ row }) => (
        <div>
          <div className="text-sm font-medium">{row.original.productName}</div>
          <div className="text-xs text-muted-foreground font-mono">{row.original.productCode}</div>
        </div>
      ),
    },
    {
      id: 'price', header: 'Price', size: 140,
      cell: ({ row }) => (
        <div className="text-sm tabular-nums">
          {row.original.price.toLocaleString()} <span className="text-muted-foreground text-xs">{row.original.currency}</span>
          {row.original.unit && <span className="text-muted-foreground text-xs"> / {row.original.unit}</span>}
        </div>
      ),
    },
    {
      id: 'change', header: 'Change', size: 100,
      cell: ({ row }) => {
        if (!row.original.prevPrice) return <span className="text-xs text-muted-foreground">—</span>;
        const pct = ((row.original.price - row.original.prevPrice) / row.original.prevPrice) * 100;
        const up = pct >= 0;
        return (
          <div className={cn('flex items-center gap-1 text-xs tabular-nums', up ? 'text-emerald-500' : 'text-destructive')}>
            {up ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
            {pct.toFixed(2)}%
          </div>
        );
      },
    },
    { id: 'source', header: 'Source', size: 120, cell: ({ row }) => <Badge variant="secondary">{row.original.source}</Badge> },
    { id: 'updatedAt', header: 'Updated', size: 120, cell: ({ row }) => <span className="text-xs text-muted-foreground">{formatRelative(row.original.timestamp)}</span> },
  ], []);

  const sourceColumns = useMemo<ColumnDef<PriceSource>[]>(() => [
    {
      id: 'name', header: 'Source',
      cell: ({ row }) => (
        <div className="min-w-0">
          <Link to={`/pricing/sources/${row.original.id}`} className="text-sm font-medium hover:underline truncate block" onClick={(e) => e.stopPropagation()}>
            {row.original.displayName}
          </Link>
          <div className="text-xs text-muted-foreground font-mono">{row.original.name}</div>
        </div>
      ),
    },
    {
      id: 'endpoint', header: 'Endpoint',
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground font-mono truncate block max-w-md">
          {row.original.apiEndpoint || '—'}
        </span>
      ),
    },
    { id: 'interval', header: 'Sync', size: 100, cell: ({ row }) => <span className="text-xs text-muted-foreground tabular-nums">{row.original.syncInterval}s</span> },
    { id: 'lastSync', header: 'Last sync', size: 120, cell: ({ row }) => <span className="text-xs text-muted-foreground">{row.original.lastSyncAt ? formatRelative(row.original.lastSyncAt) : '—'}</span> },
    { id: 'status', header: 'Status', size: 100, cell: ({ row }) => <Badge variant={row.original.isActive ? 'success' : 'outline'}>{row.original.isActive ? 'Active' : 'Paused'}</Badge> },
    {
      id: 'actions', size: 50, header: () => null,
      cell: ({ row }) => (
        <div onClick={(e) => e.stopPropagation()}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => navigate(`/pricing/sources/${row.original.id}`)}><Pencil /> Edit</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setDeleteTarget(row.original)}>
                <Trash2 /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ], [navigate]);

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Pricing"
        description="Current commodity prices and data source configuration."
        action={tab === 'sources' ? { label: 'New source', to: '/pricing/sources/new' } : { label: 'Sync now', onClick: () => triggerSync.mutate(), icon: RefreshCw }}
      />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="prices">Live prices</TabsTrigger>
          <TabsTrigger value="sources">Data sources</TabsTrigger>
        </TabsList>

        <TabsContent value="prices">
          <DataTable
            data={prices?.items ?? []} columns={priceColumns}
            pageIndex={0} pageCount={1} total={prices?.total ?? 0} pageSize={50} onPageChange={() => {}}
            isLoading={pricesLoading}
            rowId={(r) => String(r.id)}
            emptyState={<div className="py-8 text-center"><p className="text-sm font-medium">No price data yet</p><p className="text-xs text-muted-foreground mt-1">Add a data source or trigger a sync.</p></div>}
          />
        </TabsContent>

        <TabsContent value="sources">
          <DataTable
            data={sources ?? []} columns={sourceColumns}
            pageIndex={0} pageCount={1} total={sources?.length ?? 0} pageSize={50} onPageChange={() => {}}
            isLoading={sourcesLoading}
            rowId={(r) => String(r.id)}
            emptyState={
              <div className="flex flex-col items-center gap-3 py-8">
                <p className="text-sm font-medium">No data sources configured</p>
                <Button asChild size="sm"><Link to="/pricing/sources/new"><Plus /> Add source</Link></Button>
              </div>
            }
          />
        </TabsContent>
      </Tabs>

      <DeleteDialog
        open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={`Remove ${deleteTarget?.displayName}?`}
        description="This will stop syncing prices from this source."
        onConfirm={async () => {
          if (!deleteTarget) return;
          try { await deleteSource.mutateAsync(deleteTarget.id); toast.success('Removed'); setDeleteTarget(null); }
          catch (e) { toast.error(e instanceof Error ? e.message : 'Failed'); }
        }}
        pending={deleteSource.isPending}
      />
    </div>
  );
}

function PriceSourceForm({ mode }: { mode: 'create' | 'edit' }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const itemId = Number(id);

  const { data: existing, isLoading } = useQuery({
    queryKey: ['price-sources', 'detail', itemId],
    queryFn: async () => {
      const json = await api.get<ApiEnvelope<PriceSource[]>>('/pricing/sources');
      return (json.data ?? []).find((s) => s.id === itemId) ?? null;
    },
    enabled: mode === 'edit' && !!itemId,
  });

  const create = useMutation({
    mutationFn: async (input: FormValues) => {
      const json = await api.post<ApiEnvelope<PriceSource>>('/pricing/sources', input);
      return json.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['price-sources'] }),
  });

  const update = useMutation({
    mutationFn: async (input: Partial<FormValues>) => {
      const json = await api.put<ApiEnvelope<PriceSource>>(`/pricing/sources/${itemId}`, input);
      return json.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['price-sources'] }),
  });

  const { register, handleSubmit, formState: { errors }, setValue, watch, reset } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', displayName: '', isActive: true, syncInterval: 300 },
  });

  useEffect(() => {
    if (existing && mode === 'edit') {
      reset({
        name: existing.name, displayName: existing.displayName,
        apiEndpoint: existing.apiEndpoint ?? '',
        apiKey: existing.apiKey ?? '',
        isActive: existing.isActive, syncInterval: existing.syncInterval,
      });
    }
  }, [existing, mode, reset]);

  const onSubmit = async (values: FormValues) => {
    try {
      const payload = { ...values, apiEndpoint: values.apiEndpoint || undefined, apiKey: values.apiKey || undefined };
      if (mode === 'create') {
        const created = await create.mutateAsync(payload);
        toast.success('Source added');
        navigate(`/pricing/sources/${created.id}`);
      } else {
        await update.mutateAsync(payload);
        toast.success('Saved');
      }
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Save failed'); }
  };

  if (mode === 'edit' && isLoading) return <div className="flex items-center justify-center py-16 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading…</div>;

  const isActive = watch('isActive');

  return (
    <div className="space-y-6 animate-fade-in pb-24">
      <PageHeader title={mode === 'create' ? 'New data source' : existing?.displayName || 'Edit source'} backTo="/pricing" backLabel="Back to pricing" />

      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <Card>
          <CardContent className="p-6 space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField label="Internal name" required error={errors.name?.message} hint="Lowercase identifier used in logs and code.">
                <Input {...register('name')} placeholder="brent-crude" maxLength={100} />
              </FormField>
              <FormField label="Display name" required error={errors.displayName?.message}>
                <Input {...register('displayName')} placeholder="Brent Crude (ICE)" maxLength={200} />
              </FormField>
            </div>
            <FormField label="API endpoint" error={errors.apiEndpoint?.message} hint="Public URL the sync job calls to fetch prices.">
              <Input {...register('apiEndpoint')} placeholder="https://api.example.com/prices" />
            </FormField>
            <FormField label="API key" hint="Stored encrypted. Leave blank if not needed.">
              <Input type="password" {...register('apiKey')} placeholder="••••••••" />
            </FormField>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 space-y-5">
            <Card className="border-muted bg-muted/30 shadow-none">
              <CardHeader className="p-4">
                <CardTitle className="text-sm">Sync frequency</CardTitle>
                <CardDescription>How often the sync job runs.</CardDescription>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <Input type="number" {...register('syncInterval', { valueAsNumber: true })} min={30} className="text-right" />
                <p className="text-xs text-muted-foreground mt-1">seconds (min 30)</p>
              </CardContent>
            </Card>
            <div className="flex items-center justify-between rounded-md border border-border p-3">
              <div>
                <div className="text-sm font-medium">Active</div>
                <div className="text-xs text-muted-foreground">Include in periodic syncs.</div>
              </div>
              <Switch checked={isActive} onCheckedChange={(v) => setValue('isActive', v, { shouldDirty: true })} />
            </div>
          </CardContent>
        </Card>
      </form>

      <SaveBar
        cancelTo="/pricing"
        saveLabel={mode === 'create' ? 'Add source' : 'Save changes'}
        saving={create.isPending || update.isPending}
        onSave={handleSubmit(onSubmit)}
      />
    </div>
  );
}

export function PriceSourceCreateRoute() { return <PriceSourceForm mode="create" />; }
export function PriceSourceEditRoute() { return <PriceSourceForm mode="edit" />; }
