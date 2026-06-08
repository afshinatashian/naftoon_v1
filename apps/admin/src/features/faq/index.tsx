import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2, MoreHorizontal, Pencil, GripVertical, Loader2 } from 'lucide-react';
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

interface Faq {
  id: number;
  question: string;
  answer: string;
  category?: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
}

const hooks = createResourceHooks<Faq>({ resource: 'faq' });

const schema = z.object({
  question: z.string().min(3, 'Question must be at least 3 characters').max(500),
  answer: z.string().min(1, 'Answer is required'),
  category: z.string().max(100).optional(),
  sortOrder: z.coerce.number().int().nonnegative().default(0),
  isActive: z.boolean().default(true),
});
type FormValues = z.infer<typeof schema>;

export function FaqListRoute() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search, 300);
  const [page, setPage] = useState(0);
  const [rowSelection, setRowSelection] = useState({});
  const [deletingIds, setDeletingIds] = useState<number[] | null>(null);

  const { data, isLoading, isFetching } = hooks.useList({
    page: page + 1,
    limit: 20,
    search: debounced || undefined,
  });
  const del = hooks.useDelete();

  const columns = useMemo<ColumnDef<Faq>[]>(() => [
    {
      id: 'select',
      header: ({ table }) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected() ? true : table.getIsSomePageRowsSelected() ? 'indeterminate' : false}
          onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)}
        />
      ),
      cell: ({ row }) => (
        <Checkbox checked={row.getIsSelected()} onCheckedChange={(v) => row.toggleSelected(!!v)} onClick={(e) => e.stopPropagation()} />
      ),
      enableSorting: false,
      size: 36,
    },
    {
      id: 'question',
      header: 'Question',
      cell: ({ row }) => (
        <Link to={`/faq/${row.original.id}`} className="text-sm font-medium hover:underline line-clamp-1" onClick={(e) => e.stopPropagation()}>
          {row.original.question}
        </Link>
      ),
    },
    {
      id: 'category',
      header: 'Category',
      cell: ({ row }) => row.original.category ? <Badge variant="secondary">{row.original.category}</Badge> : <span className="text-muted-foreground text-xs">—</span>,
    },
    {
      id: 'sortOrder',
      header: 'Order',
      size: 80,
      cell: ({ row }) => (
        <span className="inline-flex items-center gap-1 text-xs tabular-nums text-muted-foreground">
          <GripVertical className="h-3 w-3" />{row.original.sortOrder}
        </span>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      size: 90,
      cell: ({ row }) => (
        <Badge variant={row.original.isActive ? 'success' : 'outline'}>{row.original.isActive ? 'Active' : 'Hidden'}</Badge>
      ),
    },
    {
      id: 'actions',
      size: 50,
      header: () => null,
      cell: ({ row }) => (
        <div onClick={(e) => e.stopPropagation()}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => navigate(`/faq/${row.original.id}`)}><Pencil /> Edit</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={() => setDeletingIds([row.original.id])}>
                <Trash2 /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ], [navigate]);

  const onConfirmDelete = async () => {
    if (!deletingIds) return;
    try {
      await Promise.all(deletingIds.map((id) => del.mutateAsync(id)));
      toast.success(`Deleted ${deletingIds.length} item${deletingIds.length === 1 ? '' : 's'}`);
      setRowSelection({});
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Delete failed');
    } finally {
      setDeletingIds(null);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="FAQ"
        description="Frequently asked questions shown on the public site."
        action={{ label: 'New FAQ', to: '/faq/new' }}
      />
      <DataTable
        data={data?.items ?? []}
        columns={columns}
        pageIndex={page}
        pageCount={data?.totalPages ?? 1}
        total={data?.total ?? 0}
        pageSize={20}
        onPageChange={setPage}
        isLoading={isLoading}
        isFetching={isFetching}
        rowSelection={rowSelection}
        onRowSelectionChange={setRowSelection}
        rowId={(r) => String(r.id)}
        toolbar={() => (
          <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} placeholder="Search FAQs…" className="max-w-md" />
        )}
        bulkActions={(selected, clear) => (
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={clear}>Clear</Button>
            <Button variant="destructive" size="sm" onClick={() => setDeletingIds(selected.map((s) => s.id))}><Trash2 /> Delete</Button>
          </div>
        )}
        emptyState={<EmptyState newTo="/faq/new" label="No FAQs yet" />}
      />
      <DeleteDialog
        open={!!deletingIds}
        onOpenChange={(o) => !o && setDeletingIds(null)}
        title={`Delete ${deletingIds?.length === 1 ? 'FAQ' : `${deletingIds?.length} FAQs`}?`}
        onConfirm={onConfirmDelete}
        pending={del.isPending}
      />
    </div>
  );
}

function EmptyState({ newTo, label }: { newTo: string; label: string }) {
  return (
    <div className="flex flex-col items-center gap-3 py-8">
      <p className="text-sm font-medium">{label}</p>
      <Button asChild size="sm"><Link to={newTo}><Plus /> Create</Link></Button>
    </div>
  );
}

interface FormPageProps {
  mode: 'create' | 'edit';
}

function FaqForm({ mode }: FormPageProps) {
  const { id } = useParams();
  const navigate = useNavigate();
  const articleId = Number(id);
  const { data: existing, isLoading } = hooks.useOne(mode === 'edit' ? articleId : null);
  const create = hooks.useCreate();
  const update = hooks.useUpdate(articleId || 0);
  const del = hooks.useDelete();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const { register, handleSubmit, formState: { errors }, setValue, watch, reset } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { question: '', answer: '', category: '', sortOrder: 0, isActive: true },
  });

  // Hydrate form on edit
  useEffect(() => {
    if (existing && mode === 'edit') {
      reset({
        question: existing.question,
        answer: existing.answer,
        category: existing.category ?? '',
        sortOrder: existing.sortOrder,
        isActive: existing.isActive,
      });
    }
  }, [existing, mode, reset]);

  const onSubmit = async (values: FormValues) => {
    try {
      if (mode === 'create') {
        const created = await create.mutateAsync(values);
        toast.success('FAQ created');
        navigate(`/faq/${created.id}`);
      } else {
        await update.mutateAsync(values);
        toast.success('Saved');
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Save failed');
    }
  };

  const onDelete = async () => {
    try {
      await del.mutateAsync(articleId);
      toast.success('FAQ deleted');
      navigate('/faq');
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Delete failed');
    }
  };

  if (mode === 'edit' && isLoading) {
    return <div className="flex items-center justify-center py-16 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading…</div>;
  }

  const isActive = watch('isActive');

  return (
    <div className="space-y-6 animate-fade-in pb-24">
      <PageHeader
        title={mode === 'create' ? 'New FAQ' : existing?.question || 'Edit FAQ'}
        description="Public-facing question and answer."
        backTo="/faq"
        backLabel="Back to FAQ"
      />

      <form id="faq-form" onSubmit={handleSubmit(onSubmit)} className="grid gap-5 lg:grid-cols-[1fr_300px]">
        <Card>
          <CardContent className="p-6 space-y-5">
            <FormField label="Question" required error={errors.question?.message} hint="Use natural language as visitors would phrase it.">
              <Input {...register('question')} placeholder="What is…?" maxLength={500} />
            </FormField>
            <FormField label="Answer" required error={errors.answer?.message}>
              <Textarea {...register('answer')} rows={8} placeholder="Provide a clear, concise answer…" />
            </FormField>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 space-y-5">
            <FormField label="Category" hint="Group similar questions together. (Optional)">
              <Input {...register('category')} placeholder="e.g. Billing, Shipping" maxLength={100} />
            </FormField>
            <FormField label="Sort order" hint="Lower numbers appear first.">
              <Input type="number" {...register('sortOrder', { valueAsNumber: true })} min={0} />
            </FormField>
            <div className="flex items-center justify-between rounded-md border border-border p-3">
              <div>
                <div className="text-sm font-medium">Visible on site</div>
                <div className="text-xs text-muted-foreground">Show this FAQ publicly.</div>
              </div>
              <Switch checked={isActive} onCheckedChange={(v) => setValue('isActive', v, { shouldDirty: true })} />
            </div>
            {mode === 'edit' && (
              <Button type="button" variant="ghost" className="w-full text-destructive hover:text-destructive" onClick={() => setConfirmDelete(true)}>
                <Trash2 /> Delete FAQ
              </Button>
            )}
          </CardContent>
        </Card>
      </form>

      <SaveBar
        cancelTo="/faq"
        saveLabel={mode === 'create' ? 'Create FAQ' : 'Save changes'}
        saving={create.isPending || update.isPending}
        onSave={handleSubmit(onSubmit)}
      />

      <DeleteDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete this FAQ?"
        description="This action cannot be undone."
        onConfirm={onDelete}
        pending={del.isPending}
      />
    </div>
  );
}

export function FaqCreateRoute() { return <FaqForm mode="create" />; }
export function FaqEditRoute() { return <FaqForm mode="edit" />; }
