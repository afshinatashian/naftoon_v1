import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, MoreHorizontal, Pencil, UserX, UserCheck } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';
import { createResourceHooks } from '@/lib/crud';
import { useDebounce } from '@/hooks/use-debounce';
import { PageHeader } from '@/components/layout/page-header';
import { SaveBar } from '@/components/layout/save-bar';
import { DataTable } from '@/components/data-table/data-table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormField } from '@/components/ui/form-field';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { initials, formatRelative } from '@/lib/utils';
import { toast } from 'sonner';

type Role = 'SUPER_ADMIN' | 'ADMIN' | 'EDITOR' | 'USER';

const ROLE_META: Record<Role, { label: string; variant: 'default' | 'warning' | 'secondary' | 'outline' }> = {
  SUPER_ADMIN: { label: 'Super admin', variant: 'warning' },
  ADMIN: { label: 'Admin', variant: 'default' },
  EDITOR: { label: 'Editor', variant: 'secondary' },
  USER: { label: 'User', variant: 'outline' },
};

interface AppUser {
  id: number;
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  phone?: string | null;
  company?: string | null;
  role: Role;
  isActive: boolean;
  emailVerified: boolean;
  lastLoginAt?: string | null;
  createdAt: string;
}

const hooks = createResourceHooks<AppUser>({ resource: 'users' });

const schema = z.object({
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
  phone: z.string().max(20).optional(),
  company: z.string().max(200).optional(),
  role: z.enum(['SUPER_ADMIN', 'ADMIN', 'EDITOR', 'USER']),
  isActive: z.boolean().default(true),
});
type FormValues = z.infer<typeof schema>;

function fullName(u: AppUser): string {
  return [u.firstName, u.lastName].filter(Boolean).join(' ') || u.email;
}

export function UsersListRoute() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search, 300);
  const [role, setRole] = useState<string>('ALL');
  const [page, setPage] = useState(0);

  const { data, isLoading, isFetching } = hooks.useList({
    page: page + 1, limit: 20, search: debounced || undefined,
    role: role === 'ALL' ? undefined : role,
  });

  const columns = useMemo<ColumnDef<AppUser>[]>(() => [
    {
      id: 'name', header: 'User',
      cell: ({ row }) => (
        <div className="flex items-center gap-3 min-w-0">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="text-[10px] bg-primary/10 text-primary">{initials(fullName(row.original))}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <Link to={`/users/${row.original.id}`} className="text-sm font-medium hover:underline truncate block" onClick={(e) => e.stopPropagation()}>
              {fullName(row.original)}
            </Link>
            <div className="text-xs text-muted-foreground truncate">{row.original.email}</div>
          </div>
        </div>
      ),
    },
    { id: 'role', header: 'Role', size: 130, cell: ({ row }) => <Badge variant={ROLE_META[row.original.role].variant}>{ROLE_META[row.original.role].label}</Badge> },
    { id: 'company', header: 'Company', cell: ({ row }) => <span className="text-sm text-muted-foreground">{row.original.company || '—'}</span> },
    { id: 'status', header: 'Status', size: 100, cell: ({ row }) => <Badge variant={row.original.isActive ? 'success' : 'destructive'}>{row.original.isActive ? 'Active' : 'Inactive'}</Badge> },
    { id: 'lastLogin', header: 'Last login', size: 120, cell: ({ row }) => <span className="text-xs text-muted-foreground">{row.original.lastLoginAt ? formatRelative(row.original.lastLoginAt) : '—'}</span> },
    {
      id: 'actions', size: 50, header: () => null,
      cell: ({ row }) => (
        <div onClick={(e) => e.stopPropagation()}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => navigate(`/users/${row.original.id}`)}><Pencil /> Edit</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ], [navigate]);

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader title="Users" description="All registered users. Manage roles and access here." />
      <DataTable
        data={data?.items ?? []} columns={columns}
        pageIndex={page} pageCount={data?.totalPages ?? 1} total={data?.total ?? 0} pageSize={20} onPageChange={setPage}
        isLoading={isLoading} isFetching={isFetching}
        rowId={(r) => String(r.id)}
        toolbar={() => (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:flex-wrap">
            <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} placeholder="Search users by name, email or company…" className="max-w-md flex-1 min-w-[200px]" />
            <Select value={role} onValueChange={(v) => { setRole(v); setPage(0); }}>
              <SelectTrigger className="w-[160px]"><SelectValue placeholder="Role" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All roles</SelectItem>
                {Object.entries(ROLE_META).map(([k, m]) => <SelectItem key={k} value={k}>{m.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        )}
      />
    </div>
  );
}

export function UserEditRoute() {
  const { id } = useParams();
  const navigate = useNavigate();
  const itemId = Number(id);
  const { data: user, isLoading } = hooks.useOne(itemId);
  const update = hooks.useUpdate(itemId || 0);

  const { register, handleSubmit, formState: { errors }, setValue, watch, reset } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { role: 'USER', isActive: true },
  });

  useEffect(() => {
    if (user) {
      reset({
        firstName: user.firstName ?? '',
        lastName: user.lastName ?? '',
        phone: user.phone ?? '',
        company: user.company ?? '',
        role: user.role,
        isActive: user.isActive,
      });
    }
  }, [user, reset]);

  const onSubmit = async (values: FormValues) => {
    try {
      const payload = {
        ...values,
        firstName: values.firstName || undefined,
        lastName: values.lastName || undefined,
        phone: values.phone || undefined,
        company: values.company || undefined,
      };
      await update.mutateAsync(payload);
      toast.success('User updated');
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Save failed'); }
  };

  if (isLoading || !user) {
    return <div className="flex items-center justify-center py-16 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading…</div>;
  }

  const isActive = watch('isActive');
  const role = watch('role');

  return (
    <div className="space-y-6 animate-fade-in pb-24">
      <PageHeader title={fullName(user)} description={user.email} backTo="/users" backLabel="Back to users" meta={
        <div className="flex items-center gap-2">
          <Badge variant={ROLE_META[user.role].variant}>{ROLE_META[user.role].label}</Badge>
          {user.emailVerified ? (
            <Badge variant="success" className="gap-1"><UserCheck className="h-3 w-3" /> Verified</Badge>
          ) : (
            <Badge variant="outline" className="gap-1"><UserX className="h-3 w-3" /> Unverified</Badge>
          )}
        </div>
      } />

      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-5 lg:grid-cols-[1fr_300px]">
        <Card>
          <CardContent className="p-6 space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField label="First name" error={errors.firstName?.message}>
                <Input {...register('firstName')} maxLength={100} />
              </FormField>
              <FormField label="Last name" error={errors.lastName?.message}>
                <Input {...register('lastName')} maxLength={100} />
              </FormField>
              <FormField label="Phone" error={errors.phone?.message}>
                <Input {...register('phone')} maxLength={20} />
              </FormField>
              <FormField label="Company" error={errors.company?.message}>
                <Input {...register('company')} maxLength={200} />
              </FormField>
            </div>
            <div className="text-xs text-muted-foreground border-t border-border pt-4">
              Joined {formatRelative(user.createdAt)}
              {user.lastLoginAt && <> · last login {formatRelative(user.lastLoginAt)}</>}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6 space-y-5">
            <FormField label="Role" hint="Controls what this user can do in the admin panel.">
              <Select value={role} onValueChange={(v) => setValue('role', v as Role, { shouldDirty: true })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(ROLE_META).map(([k, m]) => (
                    <SelectItem key={k} value={k}>{m.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
            <div className="flex items-center justify-between rounded-md border border-border p-3">
              <div>
                <div className="text-sm font-medium">Active</div>
                <div className="text-xs text-muted-foreground">Inactive users can't log in.</div>
              </div>
              <Switch checked={isActive} onCheckedChange={(v) => setValue('isActive', v, { shouldDirty: true })} />
            </div>
          </CardContent>
        </Card>
      </form>

      <SaveBar cancelTo="/users" saveLabel="Save changes" saving={update.isPending} onSave={handleSubmit(onSubmit)} />
    </div>
  );
}
