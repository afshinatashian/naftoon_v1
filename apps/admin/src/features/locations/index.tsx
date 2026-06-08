import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2, MoreHorizontal, Pencil, Loader2, Crown, MapPin } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';
import { createResourceHooks } from '@/lib/crud';
import { useDebounce } from '@/hooks/use-debounce';
import { PageHeader } from '@/components/layout/page-header';
import { SaveBar } from '@/components/layout/save-bar';
import { DeleteDialog } from '@/components/layout/delete-dialog';
import { DataTable } from '@/components/data-table/data-table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent } from '@/components/ui/card';
import { FormField } from '@/components/ui/form-field';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';

interface Location {
  id: number;
  name: string;
  address: string;
  city: string;
  country: string;
  latitude?: number | null;
  longitude?: number | null;
  phone?: string | null;
  email?: string | null;
  isHQ: boolean;
  isActive: boolean;
  sortOrder: number;
}

const hooks = createResourceHooks<Location>({ resource: 'locations' });

const schema = z.object({
  name: z.string().min(2).max(200),
  address: z.string().min(2),
  city: z.string().min(2).max(100),
  country: z.string().min(2).max(100),
  latitude: z.coerce.number().min(-90).max(90).optional().or(z.literal('')),
  longitude: z.coerce.number().min(-180).max(180).optional().or(z.literal('')),
  phone: z.string().optional(),
  email: z.string().email().or(z.literal('')).optional(),
  isHQ: z.boolean().default(false),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().nonnegative().default(0),
});
type FormValues = z.infer<typeof schema>;

export function LocationsListRoute() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search, 300);
  const [page, setPage] = useState(0);
  const [rowSelection, setRowSelection] = useState({});
  const [deletingIds, setDeletingIds] = useState<number[] | null>(null);

  const { data, isLoading, isFetching } = hooks.useList({ page: page + 1, limit: 20, search: debounced || undefined });
  const del = hooks.useDelete();

  const columns = useMemo<ColumnDef<Location>[]>(() => [
    {
      id: 'select',
      header: ({ table }) => <Checkbox checked={table.getIsAllPageRowsSelected() ? true : table.getIsSomePageRowsSelected() ? 'indeterminate' : false} onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)} />,
      cell: ({ row }) => <Checkbox checked={row.getIsSelected()} onCheckedChange={(v) => row.toggleSelected(!!v)} onClick={(e) => e.stopPropagation()} />,
      enableSorting: false, size: 36,
    },
    {
      id: 'name', header: 'Office',
      cell: ({ row }) => (
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded bg-muted text-muted-foreground"><MapPin className="h-4 w-4" /></div>
          <div>
            <Link to={`/locations/${row.original.id}`} className="text-sm font-medium hover:underline" onClick={(e) => e.stopPropagation()}>
              {row.original.name}
              {row.original.isHQ && <Crown className="inline ml-1.5 h-3 w-3 text-amber-500" />}
            </Link>
            <div className="text-xs text-muted-foreground line-clamp-1">{row.original.address}</div>
          </div>
        </div>
      ),
    },
    { id: 'city', header: 'City / Country', cell: ({ row }) => <span className="text-sm text-muted-foreground">{row.original.city}, {row.original.country}</span> },
    { id: 'contact', header: 'Contact', cell: ({ row }) => <span className="text-xs text-muted-foreground">{row.original.phone || row.original.email || '—'}</span> },
    { id: 'status', header: 'Status', size: 90, cell: ({ row }) => <Badge variant={row.original.isActive ? 'success' : 'outline'}>{row.original.isActive ? 'Active' : 'Hidden'}</Badge> },
    {
      id: 'actions', size: 50, header: () => null,
      cell: ({ row }) => (
        <div onClick={(e) => e.stopPropagation()}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => navigate(`/locations/${row.original.id}`)}><Pencil /> Edit</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setDeletingIds([row.original.id])}><Trash2 /> Delete</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ], [navigate]);

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader title="Locations" description="Office locations shown on the Contact page." action={{ label: 'New location', to: '/locations/new' }} />
      <DataTable
        data={data?.items ?? []} columns={columns}
        pageIndex={page} pageCount={data?.totalPages ?? 1} total={data?.total ?? 0} pageSize={20} onPageChange={setPage}
        isLoading={isLoading} isFetching={isFetching}
        rowSelection={rowSelection} onRowSelectionChange={setRowSelection} rowId={(r) => String(r.id)}
        toolbar={() => <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} placeholder="Search locations…" className="max-w-md" />}
        bulkActions={(selected, clear) => (
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={clear}>Clear</Button>
            <Button variant="destructive" size="sm" onClick={() => setDeletingIds(selected.map((s) => s.id))}><Trash2 /> Delete</Button>
          </div>
        )}
        emptyState={<div className="flex flex-col items-center gap-3 py-8"><p className="text-sm font-medium">No locations yet</p><Button asChild size="sm"><Link to="/locations/new"><Plus /> Add location</Link></Button></div>}
      />
      <DeleteDialog
        open={!!deletingIds} onOpenChange={(o) => !o && setDeletingIds(null)}
        title={`Delete ${deletingIds?.length === 1 ? 'location' : `${deletingIds?.length} locations`}?`}
        onConfirm={async () => {
          if (!deletingIds) return;
          try { await Promise.all(deletingIds.map((id) => del.mutateAsync(id))); toast.success('Deleted'); setRowSelection({}); setDeletingIds(null); }
          catch (e) { toast.error(e instanceof Error ? e.message : 'Failed'); }
        }}
        pending={del.isPending}
      />
    </div>
  );
}

function LocationForm({ mode }: { mode: 'create' | 'edit' }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const itemId = Number(id);
  const { data: existing, isLoading } = hooks.useOne(mode === 'edit' ? itemId : null);
  const create = hooks.useCreate();
  const update = hooks.useUpdate(itemId || 0);
  const del = hooks.useDelete();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const { register, handleSubmit, formState: { errors }, setValue, watch, reset } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', address: '', city: '', country: '', isHQ: false, isActive: true, sortOrder: 0 },
  });

  useEffect(() => {
    if (existing && mode === 'edit') {
      reset({
        name: existing.name, address: existing.address, city: existing.city, country: existing.country,
        latitude: existing.latitude ?? ('' as unknown as number),
        longitude: existing.longitude ?? ('' as unknown as number),
        phone: existing.phone ?? '', email: existing.email ?? '',
        isHQ: existing.isHQ, isActive: existing.isActive, sortOrder: existing.sortOrder,
      });
    }
  }, [existing, mode, reset]);

  const onSubmit = async (values: FormValues) => {
    try {
      const payload = {
        ...values,
        latitude: values.latitude === '' ? undefined : values.latitude,
        longitude: values.longitude === '' ? undefined : values.longitude,
        phone: values.phone || undefined,
        email: values.email || undefined,
      };
      if (mode === 'create') {
        const created = await create.mutateAsync(payload);
        toast.success('Location added');
        navigate(`/locations/${created.id}`);
      } else {
        await update.mutateAsync(payload);
        toast.success('Saved');
      }
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Save failed'); }
  };

  if (mode === 'edit' && isLoading) return <div className="flex items-center justify-center py-16 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading…</div>;

  const isHQ = watch('isHQ');
  const isActive = watch('isActive');

  return (
    <div className="space-y-6 animate-fade-in pb-24">
      <PageHeader title={mode === 'create' ? 'New location' : existing?.name || 'Edit location'} backTo="/locations" backLabel="Back to locations" />

      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-5 lg:grid-cols-[1fr_300px]">
        <Card>
          <CardContent className="p-6 space-y-5">
            <FormField label="Office name" required error={errors.name?.message}>
              <Input {...register('name')} placeholder="Naftoon HQ" maxLength={200} />
            </FormField>
            <FormField label="Street address" required error={errors.address?.message}>
              <Textarea {...register('address')} rows={3} placeholder="123 Energy Plaza, Suite 400" />
            </FormField>
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField label="City" required error={errors.city?.message}>
                <Input {...register('city')} placeholder="Tehran" maxLength={100} />
              </FormField>
              <FormField label="Country" required error={errors.country?.message}>
                <Input {...register('country')} placeholder="Iran" maxLength={100} />
              </FormField>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField label="Latitude" error={errors.latitude?.message} hint="-90 to 90">
                <Input type="number" step="any" {...register('latitude')} placeholder="35.6892" />
              </FormField>
              <FormField label="Longitude" error={errors.longitude?.message} hint="-180 to 180">
                <Input type="number" step="any" {...register('longitude')} placeholder="51.3890" />
              </FormField>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField label="Phone" error={errors.phone?.message}>
                <Input {...register('phone')} placeholder="+98 21 1234 5678" />
              </FormField>
              <FormField label="Email" error={errors.email?.message}>
                <Input type="email" {...register('email')} placeholder="office@naftoon.com" />
              </FormField>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 space-y-5">
            <div className="flex items-center justify-between rounded-md border border-border p-3">
              <div>
                <div className="text-sm font-medium">Headquarters</div>
                <div className="text-xs text-muted-foreground">Mark this as the primary office.</div>
              </div>
              <Switch checked={isHQ} onCheckedChange={(v) => setValue('isHQ', v, { shouldDirty: true })} />
            </div>
            <div className="flex items-center justify-between rounded-md border border-border p-3">
              <div>
                <div className="text-sm font-medium">Visible on site</div>
                <div className="text-xs text-muted-foreground">Show this office publicly.</div>
              </div>
              <Switch checked={isActive} onCheckedChange={(v) => setValue('isActive', v, { shouldDirty: true })} />
            </div>
            <FormField label="Sort order">
              <Input type="number" {...register('sortOrder', { valueAsNumber: true })} min={0} />
            </FormField>
            {mode === 'edit' && (
              <Button type="button" variant="ghost" className="w-full text-destructive hover:text-destructive" onClick={() => setConfirmDelete(true)}>
                <Trash2 /> Delete location
              </Button>
            )}
          </CardContent>
        </Card>
      </form>

      <SaveBar cancelTo="/locations" saveLabel={mode === 'create' ? 'Add location' : 'Save changes'} saving={create.isPending || update.isPending} onSave={handleSubmit(onSubmit)} />

      <DeleteDialog
        open={confirmDelete} onOpenChange={setConfirmDelete}
        title="Delete this location?"
        onConfirm={async () => {
          try { await del.mutateAsync(itemId); toast.success('Deleted'); navigate('/locations'); }
          catch (e) { toast.error(e instanceof Error ? e.message : 'Failed'); }
        }}
        pending={del.isPending}
      />
    </div>
  );
}

export function LocationCreateRoute() { return <LocationForm mode="create" />; }
export function LocationEditRoute() { return <LocationForm mode="edit" />; }
