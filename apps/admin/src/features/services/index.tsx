import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2, MoreHorizontal, Pencil, Loader2, Wrench } from 'lucide-react';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormField } from '@/components/ui/form-field';
import { TiptapEditor } from '@/components/editor/tiptap-editor';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';

type ServiceCategory = 'SUPPLY_CHAIN_LOGISTICS' | 'TECHNICAL_CONSULTING' | 'REFINING_SOLUTIONS' | 'CUSTOM_FORMULATION' | 'QUALITY_TESTING' | 'SUSTAINABILITY';

const SERVICE_CATEGORIES: { value: ServiceCategory; label: string }[] = [
  { value: 'SUPPLY_CHAIN_LOGISTICS', label: 'Supply Chain & Logistics' },
  { value: 'TECHNICAL_CONSULTING', label: 'Technical Consulting' },
  { value: 'REFINING_SOLUTIONS', label: 'Refining Solutions' },
  { value: 'CUSTOM_FORMULATION', label: 'Custom Formulation' },
  { value: 'QUALITY_TESTING', label: 'Quality Testing' },
  { value: 'SUSTAINABILITY', label: 'Sustainability' },
];

interface Service {
  id: number;
  name: string;
  slug: string;
  description: string;
  shortDescription?: string | null;
  category: ServiceCategory;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
}

const hooks = createResourceHooks<Service>({ resource: 'services' });

const schema = z.object({
  name: z.string().min(2).max(300),
  description: z.string().min(10),
  shortDescription: z.string().max(500).optional(),
  category: z.enum(['SUPPLY_CHAIN_LOGISTICS', 'TECHNICAL_CONSULTING', 'REFINING_SOLUTIONS', 'CUSTOM_FORMULATION', 'QUALITY_TESTING', 'SUSTAINABILITY']),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().nonnegative().default(0),
});
type FormValues = z.infer<typeof schema>;

export function ServicesListRoute() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search, 300);
  const [category, setCategory] = useState<string>('ALL');
  const [page, setPage] = useState(0);
  const [rowSelection, setRowSelection] = useState({});
  const [deletingIds, setDeletingIds] = useState<number[] | null>(null);

  const { data, isLoading, isFetching } = hooks.useList({
    page: page + 1, limit: 20, search: debounced || undefined,
    category: category === 'ALL' ? undefined : category,
  });
  const del = hooks.useDelete();

  const columns = useMemo<ColumnDef<Service>[]>(() => [
    {
      id: 'select',
      header: ({ table }) => <Checkbox checked={table.getIsAllPageRowsSelected() ? true : table.getIsSomePageRowsSelected() ? 'indeterminate' : false} onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)} />,
      cell: ({ row }) => <Checkbox checked={row.getIsSelected()} onCheckedChange={(v) => row.toggleSelected(!!v)} onClick={(e) => e.stopPropagation()} />,
      enableSorting: false, size: 36,
    },
    {
      id: 'name', header: 'Service',
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded bg-muted text-muted-foreground"><Wrench className="h-4 w-4" /></div>
          <div className="min-w-0">
            <Link to={`/services/${row.original.id}`} className="text-sm font-medium hover:underline truncate block" onClick={(e) => e.stopPropagation()}>{row.original.name}</Link>
            <div className="text-xs text-muted-foreground truncate">/{row.original.slug}</div>
          </div>
        </div>
      ),
    },
    { id: 'category', header: 'Category', cell: ({ row }) => <Badge variant="secondary">{SERVICE_CATEGORIES.find((c) => c.value === row.original.category)?.label ?? row.original.category}</Badge> },
    { id: 'status', header: 'Status', size: 90, cell: ({ row }) => <Badge variant={row.original.isActive ? 'success' : 'outline'}>{row.original.isActive ? 'Active' : 'Hidden'}</Badge> },
    {
      id: 'actions', size: 50, header: () => null,
      cell: ({ row }) => (
        <div onClick={(e) => e.stopPropagation()}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => navigate(`/services/${row.original.id}`)}><Pencil /> Edit</DropdownMenuItem>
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
      <PageHeader title="Services" description="Service offerings displayed on the site." action={{ label: 'New service', to: '/services/new' }} />
      <DataTable
        data={data?.items ?? []} columns={columns}
        pageIndex={page} pageCount={data?.totalPages ?? 1} total={data?.total ?? 0} pageSize={20} onPageChange={setPage}
        isLoading={isLoading} isFetching={isFetching}
        rowSelection={rowSelection} onRowSelectionChange={setRowSelection} rowId={(r) => String(r.id)}
        toolbar={() => (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:flex-wrap">
            <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} placeholder="Search services…" className="max-w-md flex-1 min-w-[200px]" />
            <Select value={category} onValueChange={(v) => { setCategory(v); setPage(0); }}>
              <SelectTrigger className="w-[220px]"><SelectValue placeholder="Category" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All categories</SelectItem>
                {SERVICE_CATEGORIES.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        )}
        bulkActions={(selected, clear) => (
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={clear}>Clear</Button>
            <Button variant="destructive" size="sm" onClick={() => setDeletingIds(selected.map((s) => s.id))}><Trash2 /> Delete</Button>
          </div>
        )}
        emptyState={<div className="flex flex-col items-center gap-3 py-8"><p className="text-sm font-medium">No services yet</p><Button asChild size="sm"><Link to="/services/new"><Plus /> Add service</Link></Button></div>}
      />
      <DeleteDialog
        open={!!deletingIds} onOpenChange={(o) => !o && setDeletingIds(null)}
        title={`Delete ${deletingIds?.length === 1 ? 'service' : `${deletingIds?.length} services`}?`}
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

function ServiceForm({ mode }: { mode: 'create' | 'edit' }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const itemId = Number(id);
  const { data: existing, isLoading } = hooks.useOne(mode === 'edit' ? itemId : null);
  const create = hooks.useCreate();
  const update = hooks.useUpdate(itemId || 0);
  const del = hooks.useDelete();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [tab, setTab] = useState('basic');

  const { register, handleSubmit, formState: { errors }, setValue, watch, reset, control } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', description: '', category: 'SUPPLY_CHAIN_LOGISTICS', isActive: true, sortOrder: 0 },
  });

  useEffect(() => {
    if (existing && mode === 'edit') {
      reset({
        name: existing.name, description: existing.description,
        shortDescription: existing.shortDescription ?? '',
        category: existing.category, isActive: existing.isActive, sortOrder: existing.sortOrder,
      });
    }
  }, [existing, mode, reset]);

  const onSubmit = async (values: FormValues) => {
    try {
      const payload = { ...values, shortDescription: values.shortDescription || undefined };
      if (mode === 'create') {
        const created = await create.mutateAsync(payload);
        toast.success('Service created');
        navigate(`/services/${created.id}`);
      } else {
        await update.mutateAsync(payload);
        toast.success('Saved');
      }
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Save failed'); }
  };

  if (mode === 'edit' && isLoading) return <div className="flex items-center justify-center py-16 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading…</div>;

  const isActive = watch('isActive');
  const category = watch('category');

  return (
    <div className="space-y-6 animate-fade-in pb-24">
      <PageHeader title={mode === 'create' ? 'New service' : existing?.name || 'Edit service'} backTo="/services" backLabel="Back to services" />

      <form onSubmit={handleSubmit(onSubmit)}>
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="basic">Basic info</TabsTrigger>
            <TabsTrigger value="description">Description</TabsTrigger>
            <TabsTrigger value="publishing">Publishing</TabsTrigger>
          </TabsList>

          <TabsContent value="basic">
            <Card>
              <CardContent className="p-6 grid gap-5 lg:grid-cols-[1fr_300px]">
                <div className="space-y-5">
                  <FormField label="Name" required error={errors.name?.message}>
                    <Input {...register('name')} placeholder="Technical Consulting" maxLength={300} />
                  </FormField>
                  <FormField label="Short description" error={errors.shortDescription?.message} hint="Up to 500 characters.">
                    <Textarea {...register('shortDescription')} rows={4} maxLength={500} />
                  </FormField>
                </div>
                <FormField label="Category" required>
                  <Select value={category} onValueChange={(v) => setValue('category', v as ServiceCategory, { shouldDirty: true })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {SERVICE_CATEGORIES.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </FormField>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="description">
            <Card>
              <CardContent className="p-6">
                <FormField label="Full description" required error={errors.description?.message} hint="The main service description shown on its detail page.">
                  <Controller control={control} name="description"
                    render={({ field }) => <TiptapEditor value={field.value} onChange={field.onChange} minHeight={360} placeholder="Describe the service in detail…" />}
                  />
                </FormField>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="publishing">
            <div className="grid gap-5 lg:grid-cols-2">
              <Card>
                <CardContent className="p-6 space-y-5">
                  <FormField label="Sort order" hint="Lower numbers appear first.">
                    <Input type="number" {...register('sortOrder', { valueAsNumber: true })} min={0} />
                  </FormField>
                  <div className="flex items-center justify-between rounded-md border border-border p-3">
                    <div>
                      <div className="text-sm font-medium">Visible on site</div>
                      <div className="text-xs text-muted-foreground">Show this service publicly.</div>
                    </div>
                    <Switch checked={isActive} onCheckedChange={(v) => setValue('isActive', v, { shouldDirty: true })} />
                  </div>
                </CardContent>
              </Card>
              {mode === 'edit' && (
                <Card className="border-destructive/30">
                  <CardContent className="p-6">
                    <h3 className="text-sm font-semibold text-destructive">Danger zone</h3>
                    <p className="text-xs text-muted-foreground mt-1 mb-4">Permanently delete this service.</p>
                    <Button type="button" variant="destructive" onClick={() => setConfirmDelete(true)}>
                      <Trash2 /> Delete service
                    </Button>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </form>

      <SaveBar cancelTo="/services" saveLabel={mode === 'create' ? 'Create service' : 'Save changes'} saving={create.isPending || update.isPending} onSave={handleSubmit(onSubmit)} />

      <DeleteDialog
        open={confirmDelete} onOpenChange={setConfirmDelete}
        title="Delete this service?"
        onConfirm={async () => {
          try { await del.mutateAsync(itemId); toast.success('Deleted'); navigate('/services'); }
          catch (e) { toast.error(e instanceof Error ? e.message : 'Failed'); }
        }}
        pending={del.isPending}
      />
    </div>
  );
}

export function ServiceCreateRoute() { return <ServiceForm mode="create" />; }
export function ServiceEditRoute() { return <ServiceForm mode="edit" />; }
