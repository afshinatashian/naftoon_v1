import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2, MoreHorizontal, Pencil, Loader2, Star } from 'lucide-react';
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface Testimonial {
  id: number;
  serviceId?: number | null;
  clientName: string;
  clientTitle?: string | null;
  company?: string | null;
  content: string;
  rating?: number | null;
  imageUrl?: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
}

const hooks = createResourceHooks<Testimonial>({ resource: 'testimonials' });

const schema = z.object({
  serviceId: z.coerce.number().int().positive().optional().or(z.literal('')),
  clientName: z.string().min(2).max(200),
  clientTitle: z.string().max(200).optional(),
  company: z.string().max(200).optional(),
  content: z.string().min(10).max(2000),
  rating: z.coerce.number().int().min(1).max(5).optional().or(z.literal('')),
  imageUrl: z.string().url().or(z.literal('')).optional(),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().nonnegative().default(0),
});
type FormValues = z.infer<typeof schema>;

function StarRating({ value }: { value?: number | null }) {
  if (!value) return <span className="text-xs text-muted-foreground">—</span>;
  return (
    <div className="flex items-center gap-0.5 text-amber-500">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} className={cn('h-3.5 w-3.5', i < value ? 'fill-amber-500' : 'opacity-20')} />
      ))}
    </div>
  );
}

export function TestimonialsListRoute() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search, 300);
  const [page, setPage] = useState(0);
  const [rowSelection, setRowSelection] = useState({});
  const [deletingIds, setDeletingIds] = useState<number[] | null>(null);

  const { data, isLoading, isFetching } = hooks.useList({ page: page + 1, limit: 20, search: debounced || undefined });
  const del = hooks.useDelete();

  const columns = useMemo<ColumnDef<Testimonial>[]>(() => [
    {
      id: 'select',
      header: ({ table }) => <Checkbox checked={table.getIsAllPageRowsSelected() ? true : table.getIsSomePageRowsSelected() ? 'indeterminate' : false} onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)} />,
      cell: ({ row }) => <Checkbox checked={row.getIsSelected()} onCheckedChange={(v) => row.toggleSelected(!!v)} onClick={(e) => e.stopPropagation()} />,
      enableSorting: false, size: 36,
    },
    {
      id: 'client', header: 'Client',
      cell: ({ row }) => (
        <div className="min-w-0">
          <Link to={`/testimonials/${row.original.id}`} className="text-sm font-medium hover:underline" onClick={(e) => e.stopPropagation()}>{row.original.clientName}</Link>
          <div className="text-xs text-muted-foreground truncate">
            {[row.original.clientTitle, row.original.company].filter(Boolean).join(' · ') || '—'}
          </div>
        </div>
      ),
    },
    {
      id: 'content', header: 'Excerpt',
      cell: ({ row }) => <p className="text-sm text-muted-foreground line-clamp-2 max-w-md">{row.original.content}</p>,
    },
    { id: 'rating', header: 'Rating', size: 110, cell: ({ row }) => <StarRating value={row.original.rating} /> },
    { id: 'status', header: 'Status', size: 90, cell: ({ row }) => <Badge variant={row.original.isActive ? 'success' : 'outline'}>{row.original.isActive ? 'Active' : 'Hidden'}</Badge> },
    {
      id: 'actions', size: 50, header: () => null,
      cell: ({ row }) => (
        <div onClick={(e) => e.stopPropagation()}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => navigate(`/testimonials/${row.original.id}`)}><Pencil /> Edit</DropdownMenuItem>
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
      <PageHeader title="Testimonials" description="Customer quotes shown across the public site." action={{ label: 'New testimonial', to: '/testimonials/new' }} />
      <DataTable
        data={data?.items ?? []} columns={columns}
        pageIndex={page} pageCount={data?.totalPages ?? 1} total={data?.total ?? 0} pageSize={20} onPageChange={setPage}
        isLoading={isLoading} isFetching={isFetching}
        rowSelection={rowSelection} onRowSelectionChange={setRowSelection} rowId={(r) => String(r.id)}
        toolbar={() => <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} placeholder="Search testimonials…" className="max-w-md" />}
        bulkActions={(selected, clear) => (
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={clear}>Clear</Button>
            <Button variant="destructive" size="sm" onClick={() => setDeletingIds(selected.map((s) => s.id))}><Trash2 /> Delete</Button>
          </div>
        )}
        emptyState={<div className="flex flex-col items-center gap-3 py-8"><p className="text-sm font-medium">No testimonials yet</p><Button asChild size="sm"><Link to="/testimonials/new"><Plus /> Add testimonial</Link></Button></div>}
      />
      <DeleteDialog
        open={!!deletingIds} onOpenChange={(o) => !o && setDeletingIds(null)}
        title={`Delete ${deletingIds?.length === 1 ? 'testimonial' : `${deletingIds?.length} testimonials`}?`}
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

function TestimonialForm({ mode }: { mode: 'create' | 'edit' }) {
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
    defaultValues: { clientName: '', content: '', isActive: true, sortOrder: 0, rating: '' as unknown as number },
  });

  useEffect(() => {
    if (existing && mode === 'edit') {
      reset({
        serviceId: existing.serviceId ?? ('' as unknown as number),
        clientName: existing.clientName,
        clientTitle: existing.clientTitle ?? '',
        company: existing.company ?? '',
        content: existing.content,
        rating: (existing.rating ?? '') as number,
        imageUrl: existing.imageUrl ?? '',
        isActive: existing.isActive,
        sortOrder: existing.sortOrder,
      });
    }
  }, [existing, mode, reset]);

  const onSubmit = async (values: FormValues) => {
    try {
      const payload = {
        ...values,
        serviceId: values.serviceId === '' ? undefined : values.serviceId,
        rating: values.rating === '' ? undefined : values.rating,
        clientTitle: values.clientTitle || undefined,
        company: values.company || undefined,
        imageUrl: values.imageUrl || undefined,
      };
      if (mode === 'create') {
        const created = await create.mutateAsync(payload);
        toast.success('Testimonial created');
        navigate(`/testimonials/${created.id}`);
      } else {
        await update.mutateAsync(payload);
        toast.success('Saved');
      }
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Save failed'); }
  };

  if (mode === 'edit' && isLoading) return <div className="flex items-center justify-center py-16 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading…</div>;

  const rating = watch('rating');
  const isActive = watch('isActive');

  return (
    <div className="space-y-6 animate-fade-in pb-24">
      <PageHeader title={mode === 'create' ? 'New testimonial' : existing?.clientName || 'Edit testimonial'} backTo="/testimonials" backLabel="Back" />

      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-5 lg:grid-cols-[1fr_300px]">
        <Card>
          <CardContent className="p-6 space-y-5">
            <FormField label="Quote" required error={errors.content?.message} hint="Use the client's actual words. 200–500 characters works well.">
              <Textarea {...register('content')} rows={7} maxLength={2000} placeholder='"Working with Naftoon transformed our operations…"' />
            </FormField>
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField label="Client name" required error={errors.clientName?.message}>
                <Input {...register('clientName')} placeholder="Jane Doe" maxLength={200} />
              </FormField>
              <FormField label="Title" error={errors.clientTitle?.message}>
                <Input {...register('clientTitle')} placeholder="VP of Operations" maxLength={200} />
              </FormField>
              <FormField label="Company" error={errors.company?.message}>
                <Input {...register('company')} placeholder="Acme Corp" maxLength={200} />
              </FormField>
              <FormField label="Photo URL" error={errors.imageUrl?.message}>
                <Input {...register('imageUrl')} placeholder="https://…" />
              </FormField>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 space-y-5">
            <FormField label="Rating" hint="Optional star rating, 1–5.">
              <Select value={String(rating ?? '')} onValueChange={(v) => setValue('rating', v ? Number(v) as 1 | 2 | 3 | 4 | 5 : ('' as unknown as number), { shouldDirty: true })}>
                <SelectTrigger><SelectValue placeholder="No rating" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="">No rating</SelectItem>
                  {[1, 2, 3, 4, 5].map((n) => <SelectItem key={n} value={String(n)}>{n} stars</SelectItem>)}
                </SelectContent>
              </Select>
            </FormField>
            <FormField label="Service ID" hint="Link to a specific service (optional).">
              <Input type="number" {...register('serviceId')} min={1} placeholder="e.g. 3" />
            </FormField>
            <FormField label="Sort order">
              <Input type="number" {...register('sortOrder', { valueAsNumber: true })} min={0} />
            </FormField>
            <div className="flex items-center justify-between rounded-md border border-border p-3">
              <div>
                <div className="text-sm font-medium">Show publicly</div>
                <div className="text-xs text-muted-foreground">Display this quote on the site.</div>
              </div>
              <Switch checked={isActive} onCheckedChange={(v) => setValue('isActive', v, { shouldDirty: true })} />
            </div>
            {mode === 'edit' && (
              <Button type="button" variant="ghost" className="w-full text-destructive hover:text-destructive" onClick={() => setConfirmDelete(true)}>
                <Trash2 /> Delete testimonial
              </Button>
            )}
          </CardContent>
        </Card>
      </form>

      <SaveBar
        cancelTo="/testimonials" saveLabel={mode === 'create' ? 'Create' : 'Save changes'}
        saving={create.isPending || update.isPending} onSave={handleSubmit(onSubmit)}
      />

      <DeleteDialog
        open={confirmDelete} onOpenChange={setConfirmDelete}
        title="Delete this testimonial?"
        onConfirm={async () => {
          try { await del.mutateAsync(itemId); toast.success('Deleted'); navigate('/testimonials'); }
          catch (e) { toast.error(e instanceof Error ? e.message : 'Failed'); }
        }}
        pending={del.isPending}
      />
    </div>
  );
}

export function TestimonialCreateRoute() { return <TestimonialForm mode="create" />; }
export function TestimonialEditRoute() { return <TestimonialForm mode="edit" />; }
