import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2, MoreHorizontal, Pencil, Loader2, Mail, Linkedin } from 'lucide-react';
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
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { FormField } from '@/components/ui/form-field';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { initials } from '@/lib/utils';
import { toast } from 'sonner';

interface TeamMember {
  id: number;
  name: string;
  title: string;
  bio?: string | null;
  imageUrl?: string | null;
  email?: string | null;
  linkedIn?: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
}

const hooks = createResourceHooks<TeamMember>({ resource: 'team' });

const schema = z.object({
  name: z.string().min(2).max(200),
  title: z.string().min(2).max(200),
  bio: z.string().max(1000).optional(),
  imageUrl: z.string().url().or(z.literal('')).optional(),
  email: z.string().email().or(z.literal('')).optional(),
  linkedIn: z.string().url().or(z.literal('')).optional(),
  sortOrder: z.coerce.number().int().nonnegative().default(0),
  isActive: z.boolean().default(true),
});
type FormValues = z.infer<typeof schema>;

export function TeamListRoute() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search, 300);
  const [page, setPage] = useState(0);
  const [rowSelection, setRowSelection] = useState({});
  const [deletingIds, setDeletingIds] = useState<number[] | null>(null);

  const { data, isLoading, isFetching } = hooks.useList({
    page: page + 1, limit: 20, search: debounced || undefined,
  });
  const del = hooks.useDelete();

  const columns = useMemo<ColumnDef<TeamMember>[]>(() => [
    {
      id: 'select',
      header: ({ table }) => (
        <Checkbox checked={table.getIsAllPageRowsSelected() ? true : table.getIsSomePageRowsSelected() ? 'indeterminate' : false} onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)} />
      ),
      cell: ({ row }) => (
        <Checkbox checked={row.getIsSelected()} onCheckedChange={(v) => row.toggleSelected(!!v)} onClick={(e) => e.stopPropagation()} />
      ),
      enableSorting: false, size: 36,
    },
    {
      id: 'person',
      header: 'Person',
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <Avatar className="h-9 w-9">
            {row.original.imageUrl && <AvatarImage src={row.original.imageUrl} alt={row.original.name} />}
            <AvatarFallback className="text-xs">{initials(row.original.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <Link to={`/team/${row.original.id}`} className="text-sm font-medium hover:underline" onClick={(e) => e.stopPropagation()}>
              {row.original.name}
            </Link>
            <div className="text-xs text-muted-foreground truncate">{row.original.title}</div>
          </div>
        </div>
      ),
    },
    {
      id: 'contact',
      header: 'Contact',
      cell: ({ row }) => (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {row.original.email && <Mail className="h-3.5 w-3.5" />}
          {row.original.linkedIn && <Linkedin className="h-3.5 w-3.5" />}
          {!row.original.email && !row.original.linkedIn && <span>—</span>}
        </div>
      ),
    },
    { id: 'sortOrder', header: 'Order', size: 80, cell: ({ row }) => <span className="text-xs tabular-nums text-muted-foreground">{row.original.sortOrder}</span> },
    { id: 'status', header: 'Status', size: 90, cell: ({ row }) => <Badge variant={row.original.isActive ? 'success' : 'outline'}>{row.original.isActive ? 'Active' : 'Hidden'}</Badge> },
    {
      id: 'actions', size: 50, header: () => null,
      cell: ({ row }) => (
        <div onClick={(e) => e.stopPropagation()}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => navigate(`/team/${row.original.id}`)}><Pencil /> Edit</DropdownMenuItem>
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
      <PageHeader title="Team" description="Public team members displayed on the About page." action={{ label: 'New member', to: '/team/new' }} />
      <DataTable
        data={data?.items ?? []} columns={columns}
        pageIndex={page} pageCount={data?.totalPages ?? 1} total={data?.total ?? 0} pageSize={20} onPageChange={setPage}
        isLoading={isLoading} isFetching={isFetching}
        rowSelection={rowSelection} onRowSelectionChange={setRowSelection} rowId={(r) => String(r.id)}
        toolbar={() => <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} placeholder="Search team…" className="max-w-md" />}
        bulkActions={(selected, clear) => (
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={clear}>Clear</Button>
            <Button variant="destructive" size="sm" onClick={() => setDeletingIds(selected.map((s) => s.id))}><Trash2 /> Delete</Button>
          </div>
        )}
        emptyState={<div className="flex flex-col items-center gap-3 py-8"><p className="text-sm font-medium">No team members yet</p><Button asChild size="sm"><Link to="/team/new"><Plus /> Add member</Link></Button></div>}
      />
      <DeleteDialog
        open={!!deletingIds} onOpenChange={(o) => !o && setDeletingIds(null)}
        title={`Delete ${deletingIds?.length === 1 ? 'member' : `${deletingIds?.length} members`}?`}
        onConfirm={async () => {
          if (!deletingIds) return;
          try {
            await Promise.all(deletingIds.map((id) => del.mutateAsync(id)));
            toast.success('Deleted'); setRowSelection({}); setDeletingIds(null);
          } catch (e) { toast.error(e instanceof Error ? e.message : 'Failed'); }
        }}
        pending={del.isPending}
      />
    </div>
  );
}

function TeamForm({ mode }: { mode: 'create' | 'edit' }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const memberId = Number(id);
  const { data: existing, isLoading } = hooks.useOne(mode === 'edit' ? memberId : null);
  const create = hooks.useCreate();
  const update = hooks.useUpdate(memberId || 0);
  const del = hooks.useDelete();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const { register, handleSubmit, formState: { errors }, setValue, watch, reset } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', title: '', bio: '', imageUrl: '', email: '', linkedIn: '', sortOrder: 0, isActive: true },
  });

  useEffect(() => {
    if (existing && mode === 'edit') {
      reset({
        name: existing.name, title: existing.title,
        bio: existing.bio ?? '', imageUrl: existing.imageUrl ?? '',
        email: existing.email ?? '', linkedIn: existing.linkedIn ?? '',
        sortOrder: existing.sortOrder, isActive: existing.isActive,
      });
    }
  }, [existing, mode, reset]);

  const onSubmit = async (values: FormValues) => {
    try {
      const payload = {
        ...values,
        bio: values.bio || undefined,
        imageUrl: values.imageUrl || undefined,
        email: values.email || undefined,
        linkedIn: values.linkedIn || undefined,
      };
      if (mode === 'create') {
        const created = await create.mutateAsync(payload);
        toast.success('Team member added');
        navigate(`/team/${created.id}`);
      } else {
        await update.mutateAsync(payload);
        toast.success('Saved');
      }
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Save failed'); }
  };

  if (mode === 'edit' && isLoading) return <div className="flex items-center justify-center py-16 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading…</div>;

  const isActive = watch('isActive');
  const imageUrl = watch('imageUrl');
  const name = watch('name');

  return (
    <div className="space-y-6 animate-fade-in pb-24">
      <PageHeader title={mode === 'create' ? 'New team member' : existing?.name || 'Edit member'} backTo="/team" backLabel="Back to team" />

      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-5 lg:grid-cols-[1fr_300px]">
        <Card>
          <CardContent className="p-6 space-y-5">
            <div className="flex items-center gap-4">
              <Avatar className="h-16 w-16">
                {imageUrl && <AvatarImage src={imageUrl} alt={name} />}
                <AvatarFallback>{initials(name)}</AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <FormField label="Photo URL" error={errors.imageUrl?.message} hint="A square, professional headshot looks best.">
                  <Input {...register('imageUrl')} placeholder="https://…" />
                </FormField>
              </div>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField label="Name" required error={errors.name?.message}>
                <Input {...register('name')} placeholder="Jane Doe" maxLength={200} />
              </FormField>
              <FormField label="Title" required error={errors.title?.message}>
                <Input {...register('title')} placeholder="Head of Engineering" maxLength={200} />
              </FormField>
            </div>
            <FormField label="Bio" error={errors.bio?.message} hint="A short description shown on the About page.">
              <Textarea {...register('bio')} rows={5} maxLength={1000} placeholder="Briefly introduce this team member…" />
            </FormField>
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField label="Email" error={errors.email?.message}>
                <Input type="email" {...register('email')} placeholder="jane@company.com" />
              </FormField>
              <FormField label="LinkedIn URL" error={errors.linkedIn?.message}>
                <Input {...register('linkedIn')} placeholder="https://linkedin.com/in/jane" />
              </FormField>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 space-y-5">
            <FormField label="Sort order" hint="Lower numbers appear first.">
              <Input type="number" {...register('sortOrder', { valueAsNumber: true })} min={0} />
            </FormField>
            <div className="flex items-center justify-between rounded-md border border-border p-3">
              <div>
                <div className="text-sm font-medium">Show publicly</div>
                <div className="text-xs text-muted-foreground">Display this member on the site.</div>
              </div>
              <Switch checked={isActive} onCheckedChange={(v) => setValue('isActive', v, { shouldDirty: true })} />
            </div>
            {mode === 'edit' && (
              <Button type="button" variant="ghost" className="w-full text-destructive hover:text-destructive" onClick={() => setConfirmDelete(true)}>
                <Trash2 /> Remove member
              </Button>
            )}
          </CardContent>
        </Card>
      </form>

      <SaveBar
        cancelTo="/team"
        saveLabel={mode === 'create' ? 'Add member' : 'Save changes'}
        saving={create.isPending || update.isPending}
        onSave={handleSubmit(onSubmit)}
      />

      <DeleteDialog
        open={confirmDelete} onOpenChange={setConfirmDelete}
        title="Remove this team member?"
        onConfirm={async () => {
          try { await del.mutateAsync(memberId); toast.success('Removed'); navigate('/team'); }
          catch (e) { toast.error(e instanceof Error ? e.message : 'Failed'); }
        }}
        pending={del.isPending}
      />
    </div>
  );
}

export function TeamCreateRoute() { return <TeamForm mode="create" />; }
export function TeamEditRoute() { return <TeamForm mode="edit" />; }
