import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2, MoreHorizontal, Pencil, Loader2, Package, ExternalLink } from 'lucide-react';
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
import { TagInput } from '@/components/fields/tag-input';
import { TiptapEditor } from '@/components/editor/tiptap-editor';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';

type ProductCategory = 'CRUDE_OIL' | 'PETROCHEMICALS' | 'LUBRICANTS' | 'FUELS' | 'SPECIALTIES';

const PRODUCT_CATEGORIES: { value: ProductCategory; label: string }[] = [
  { value: 'CRUDE_OIL', label: 'Crude Oil' },
  { value: 'PETROCHEMICALS', label: 'Petrochemicals' },
  { value: 'LUBRICANTS', label: 'Lubricants' },
  { value: 'FUELS', label: 'Fuels' },
  { value: 'SPECIALTIES', label: 'Specialties' },
];

interface Product {
  id: number;
  name: string;
  slug: string;
  description: string;
  shortDescription?: string | null;
  category: ProductCategory;
  grade?: string | null;
  certifications: string[];
  regionalAvailability: string[];
  datasheetUrl?: string | null;
  safetyDataSheet?: string | null;
  images: string[];
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
}

const hooks = createResourceHooks<Product>({ resource: 'products' });

const schema = z.object({
  name: z.string().min(2).max(300),
  description: z.string().min(10),
  shortDescription: z.string().max(500).optional(),
  category: z.enum(['CRUDE_OIL', 'PETROCHEMICALS', 'LUBRICANTS', 'FUELS', 'SPECIALTIES']),
  grade: z.string().max(100).optional(),
  certifications: z.array(z.string()).default([]),
  regionalAvailability: z.array(z.string()).default([]),
  datasheetUrl: z.string().url().or(z.literal('')).optional(),
  safetyDataSheet: z.string().url().or(z.literal('')).optional(),
  isActive: z.boolean().default(true),
  sortOrder: z.coerce.number().int().nonnegative().default(0),
});
type FormValues = z.infer<typeof schema>;

export function ProductsListRoute() {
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

  const columns = useMemo<ColumnDef<Product>[]>(() => [
    {
      id: 'select',
      header: ({ table }) => <Checkbox checked={table.getIsAllPageRowsSelected() ? true : table.getIsSomePageRowsSelected() ? 'indeterminate' : false} onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)} />,
      cell: ({ row }) => <Checkbox checked={row.getIsSelected()} onCheckedChange={(v) => row.toggleSelected(!!v)} onClick={(e) => e.stopPropagation()} />,
      enableSorting: false, size: 36,
    },
    {
      id: 'name', header: 'Product',
      cell: ({ row }) => (
        <div className="flex items-center gap-3 min-w-0">
          {row.original.images?.[0] ? (
            <img src={row.original.images[0]} alt="" className="h-9 w-12 rounded object-cover shrink-0" />
          ) : (
            <div className="flex h-9 w-12 items-center justify-center rounded bg-muted text-muted-foreground shrink-0"><Package className="h-4 w-4" /></div>
          )}
          <div className="min-w-0">
            <Link to={`/products/${row.original.id}`} className="text-sm font-medium hover:underline truncate block" onClick={(e) => e.stopPropagation()}>{row.original.name}</Link>
            <div className="text-xs text-muted-foreground truncate">/{row.original.slug}</div>
          </div>
        </div>
      ),
    },
    { id: 'category', header: 'Category', cell: ({ row }) => <Badge variant="secondary">{PRODUCT_CATEGORIES.find((c) => c.value === row.original.category)?.label ?? row.original.category}</Badge> },
    { id: 'grade', header: 'Grade', cell: ({ row }) => <span className="text-sm text-muted-foreground">{row.original.grade || '—'}</span> },
    { id: 'status', header: 'Status', size: 90, cell: ({ row }) => <Badge variant={row.original.isActive ? 'success' : 'outline'}>{row.original.isActive ? 'Active' : 'Hidden'}</Badge> },
    {
      id: 'actions', size: 50, header: () => null,
      cell: ({ row }) => (
        <div onClick={(e) => e.stopPropagation()}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => navigate(`/products/${row.original.id}`)}><Pencil /> Edit</DropdownMenuItem>
              {row.original.datasheetUrl && <DropdownMenuItem asChild><a href={row.original.datasheetUrl} target="_blank" rel="noreferrer"><ExternalLink /> Datasheet</a></DropdownMenuItem>}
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
      <PageHeader title="Products" description="Your full product catalog." action={{ label: 'New product', to: '/products/new' }} />
      <DataTable
        data={data?.items ?? []} columns={columns}
        pageIndex={page} pageCount={data?.totalPages ?? 1} total={data?.total ?? 0} pageSize={20} onPageChange={setPage}
        isLoading={isLoading} isFetching={isFetching}
        rowSelection={rowSelection} onRowSelectionChange={setRowSelection} rowId={(r) => String(r.id)}
        toolbar={() => (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:flex-wrap">
            <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} placeholder="Search products…" className="max-w-md flex-1 min-w-[200px]" />
            <Select value={category} onValueChange={(v) => { setCategory(v); setPage(0); }}>
              <SelectTrigger className="w-[200px]"><SelectValue placeholder="Category" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All categories</SelectItem>
                {PRODUCT_CATEGORIES.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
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
        emptyState={<div className="flex flex-col items-center gap-3 py-8"><p className="text-sm font-medium">No products yet</p><Button asChild size="sm"><Link to="/products/new"><Plus /> Add product</Link></Button></div>}
      />
      <DeleteDialog
        open={!!deletingIds} onOpenChange={(o) => !o && setDeletingIds(null)}
        title={`Delete ${deletingIds?.length === 1 ? 'product' : `${deletingIds?.length} products`}?`}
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

function ProductForm({ mode }: { mode: 'create' | 'edit' }) {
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
    defaultValues: { name: '', description: '', category: 'CRUDE_OIL', certifications: [], regionalAvailability: [], isActive: true, sortOrder: 0 },
  });

  useEffect(() => {
    if (existing && mode === 'edit') {
      reset({
        name: existing.name, description: existing.description,
        shortDescription: existing.shortDescription ?? '',
        category: existing.category, grade: existing.grade ?? '',
        certifications: existing.certifications ?? [],
        regionalAvailability: existing.regionalAvailability ?? [],
        datasheetUrl: existing.datasheetUrl ?? '', safetyDataSheet: existing.safetyDataSheet ?? '',
        isActive: existing.isActive, sortOrder: existing.sortOrder,
      });
    }
  }, [existing, mode, reset]);

  const onSubmit = async (values: FormValues) => {
    try {
      const payload = {
        ...values,
        shortDescription: values.shortDescription || undefined,
        grade: values.grade || undefined,
        datasheetUrl: values.datasheetUrl || undefined,
        safetyDataSheet: values.safetyDataSheet || undefined,
      };
      if (mode === 'create') {
        const created = await create.mutateAsync(payload);
        toast.success('Product created');
        navigate(`/products/${created.id}`);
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
      <PageHeader title={mode === 'create' ? 'New product' : existing?.name || 'Edit product'} backTo="/products" backLabel="Back to products" />

      <form onSubmit={handleSubmit(onSubmit)}>
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="basic">Basic info</TabsTrigger>
            <TabsTrigger value="description">Description</TabsTrigger>
            <TabsTrigger value="resources">Resources</TabsTrigger>
            <TabsTrigger value="publishing">Publishing</TabsTrigger>
          </TabsList>

          <TabsContent value="basic">
            <Card>
              <CardContent className="p-6 grid gap-5 lg:grid-cols-[1fr_300px]">
                <div className="space-y-5">
                  <FormField label="Name" required error={errors.name?.message}>
                    <Input {...register('name')} placeholder="Premium Crude Oil — Grade A" maxLength={300} />
                  </FormField>
                  <FormField label="Short description" error={errors.shortDescription?.message} hint="Appears in lists and search results. Up to 500 characters.">
                    <Textarea {...register('shortDescription')} rows={3} maxLength={500} />
                  </FormField>
                </div>
                <div className="space-y-5">
                  <FormField label="Category" required>
                    <Select value={category} onValueChange={(v) => setValue('category', v as ProductCategory, { shouldDirty: true })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {PRODUCT_CATEGORIES.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </FormField>
                  <FormField label="Grade" hint="Optional grading classification.">
                    <Input {...register('grade')} placeholder="Grade A" maxLength={100} />
                  </FormField>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="description">
            <Card>
              <CardContent className="p-6">
                <FormField label="Full description" required error={errors.description?.message} hint="The main product description shown on its detail page. Supports rich formatting.">
                  <Controller
                    control={control} name="description"
                    render={({ field }) => <TiptapEditor value={field.value} onChange={field.onChange} minHeight={360} placeholder="Describe the product in detail…" />}
                  />
                </FormField>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="resources">
            <Card>
              <CardContent className="p-6 space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <FormField label="Datasheet URL" error={errors.datasheetUrl?.message} hint="PDF product datasheet.">
                    <Input {...register('datasheetUrl')} placeholder="https://…/datasheet.pdf" />
                  </FormField>
                  <FormField label="Safety data sheet (SDS) URL" error={errors.safetyDataSheet?.message}>
                    <Input {...register('safetyDataSheet')} placeholder="https://…/sds.pdf" />
                  </FormField>
                </div>
                <FormField label="Certifications" hint="Add quality / regulatory certifications. Press Enter to add.">
                  <Controller
                    control={control} name="certifications"
                    render={({ field }) => <TagInput value={field.value || []} onChange={field.onChange} placeholder="ISO 9001, REACH, …" />}
                  />
                </FormField>
                <FormField label="Regional availability" hint="Where this product can be supplied.">
                  <Controller
                    control={control} name="regionalAvailability"
                    render={({ field }) => <TagInput value={field.value || []} onChange={field.onChange} placeholder="Middle East, Asia, Europe…" />}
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
                      <div className="text-xs text-muted-foreground">Show this product publicly.</div>
                    </div>
                    <Switch checked={isActive} onCheckedChange={(v) => setValue('isActive', v, { shouldDirty: true })} />
                  </div>
                </CardContent>
              </Card>
              {mode === 'edit' && (
                <Card className="border-destructive/30">
                  <CardContent className="p-6">
                    <h3 className="text-sm font-semibold text-destructive">Danger zone</h3>
                    <p className="text-xs text-muted-foreground mt-1 mb-4">Permanently delete this product.</p>
                    <Button type="button" variant="destructive" onClick={() => setConfirmDelete(true)}>
                      <Trash2 /> Delete product
                    </Button>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </form>

      <SaveBar cancelTo="/products" saveLabel={mode === 'create' ? 'Create product' : 'Save changes'} saving={create.isPending || update.isPending} onSave={handleSubmit(onSubmit)} />

      <DeleteDialog
        open={confirmDelete} onOpenChange={setConfirmDelete}
        title="Delete this product?"
        onConfirm={async () => {
          try { await del.mutateAsync(itemId); toast.success('Deleted'); navigate('/products'); }
          catch (e) { toast.error(e instanceof Error ? e.message : 'Failed'); }
        }}
        pending={del.isPending}
      />
    </div>
  );
}

export function ProductCreateRoute() { return <ProductForm mode="create" />; }
export function ProductEditRoute() { return <ProductForm mode="edit" />; }
