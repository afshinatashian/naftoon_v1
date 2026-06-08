import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { MoreHorizontal, Loader2, Mail, Phone, Building2, Globe, MessageSquare, ArrowLeft } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';
import { api, type ApiEnvelope } from '@/lib/api';
import { createResourceHooks } from '@/lib/crud';
import { useDebounce } from '@/hooks/use-debounce';
import { PageHeader } from '@/components/layout/page-header';
import { DataTable } from '@/components/data-table/data-table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormField } from '@/components/ui/form-field';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { formatRelative, formatDate, initials } from '@/lib/utils';
import { toast } from 'sonner';

type InquiryStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
type InquiryType = 'SALES' | 'SERVICE' | 'GENERAL' | 'QUOTE_REQUEST';

const STATUS_META: Record<InquiryStatus, { label: string; variant: 'warning' | 'default' | 'success' | 'outline'; dot: string }> = {
  OPEN: { label: 'Open', variant: 'warning', dot: 'bg-amber-500' },
  IN_PROGRESS: { label: 'In Progress', variant: 'default', dot: 'bg-blue-500' },
  RESOLVED: { label: 'Resolved', variant: 'success', dot: 'bg-emerald-500' },
  CLOSED: { label: 'Closed', variant: 'outline', dot: 'bg-muted-foreground/50' },
};

const TYPE_LABELS: Record<InquiryType, string> = {
  SALES: 'Sales',
  SERVICE: 'Service',
  GENERAL: 'General',
  QUOTE_REQUEST: 'Quote',
};

interface Inquiry {
  id: number;
  type: InquiryType;
  status: InquiryStatus;
  name: string;
  email: string;
  phone: string;
  company?: string | null;
  country?: string | null;
  productName?: string | null;
  serviceName?: string | null;
  message: string;
  internalNote?: string | null;
  assigneeId?: number | null;
  assignee?: { id: number; firstName?: string | null; lastName?: string | null; email: string } | null;
  createdAt: string;
}

const hooks = createResourceHooks<Inquiry>({ resource: 'inquiries' });

function StatusBadge({ status }: { status: InquiryStatus }) {
  const meta = STATUS_META[status];
  return (
    <Badge variant={meta.variant} className="gap-1.5">
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </Badge>
  );
}

export function InquiriesListRoute() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search, 300);
  const [status, setStatus] = useState<string>('ALL');
  const [type, setType] = useState<string>('ALL');
  const [page, setPage] = useState(0);

  const { data, isLoading, isFetching } = hooks.useList({
    page: page + 1, limit: 20,
    status: status === 'ALL' ? undefined : status,
    type: type === 'ALL' ? undefined : type,
  });

  // Compute counts from items for the pipeline header
  const items = data?.items ?? [];

  const columns = useMemo<ColumnDef<Inquiry>[]>(() => [
    {
      id: 'name', header: 'From',
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="text-[10px] bg-primary/10 text-primary">{initials(row.original.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <Link to={`/inquiries/${row.original.id}`} className="text-sm font-medium hover:underline" onClick={(e) => e.stopPropagation()}>{row.original.name}</Link>
            <div className="text-xs text-muted-foreground truncate">{row.original.email}</div>
          </div>
        </div>
      ),
    },
    {
      id: 'message', header: 'Message',
      cell: ({ row }) => (
        <div className="max-w-md">
          <div className="text-xs text-muted-foreground mb-0.5">
            {row.original.productName && <>About <span className="text-foreground">{row.original.productName}</span></>}
            {row.original.serviceName && <>About <span className="text-foreground">{row.original.serviceName}</span></>}
            {!row.original.productName && !row.original.serviceName && row.original.company && row.original.company}
          </div>
          <p className="text-sm line-clamp-2">{row.original.message}</p>
        </div>
      ),
    },
    { id: 'type', header: 'Type', size: 100, cell: ({ row }) => <Badge variant="secondary">{TYPE_LABELS[row.original.type]}</Badge> },
    { id: 'status', header: 'Status', size: 120, cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { id: 'createdAt', header: 'Received', size: 110, cell: ({ row }) => <span className="text-xs text-muted-foreground">{formatRelative(row.original.createdAt)}</span> },
    {
      id: 'actions', size: 50, header: () => null,
      cell: ({ row }) => (
        <div onClick={(e) => e.stopPropagation()}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="h-8 w-8"><MoreHorizontal className="h-4 w-4" /></Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => navigate(`/inquiries/${row.original.id}`)}>Open</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ], [navigate]);

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader title="Inquiries" description="Customer questions and quote requests from the contact form." />

      <DataTable
        data={items} columns={columns}
        pageIndex={page} pageCount={data?.totalPages ?? 1} total={data?.total ?? 0} pageSize={20} onPageChange={setPage}
        isLoading={isLoading} isFetching={isFetching}
        rowId={(r) => String(r.id)}
        toolbar={() => (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:flex-wrap">
            <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(0); }} placeholder="Search inquiries…" className="max-w-md flex-1 min-w-[200px]" />
            <Select value={status} onValueChange={(v) => { setStatus(v); setPage(0); }}>
              <SelectTrigger className="w-[160px]"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All statuses</SelectItem>
                {Object.entries(STATUS_META).map(([k, m]) => <SelectItem key={k} value={k}>{m.label}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={type} onValueChange={(v) => { setType(v); setPage(0); }}>
              <SelectTrigger className="w-[160px]"><SelectValue placeholder="Type" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All types</SelectItem>
                {Object.entries(TYPE_LABELS).map(([k, l]) => <SelectItem key={k} value={k}>{l}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        )}
        emptyState={<div className="py-8 text-center"><MessageSquare className="h-8 w-8 mx-auto text-muted-foreground mb-2" /><p className="text-sm font-medium">No inquiries yet</p><p className="text-xs text-muted-foreground mt-1">Customer messages will appear here.</p></div>}
      />
    </div>
  );
}

export function InquiryDetailRoute() {
  const { id } = useParams();
  const navigate = useNavigate();
  const itemId = Number(id);
  const qc = useQueryClient();
  const { data: inquiry, isLoading } = hooks.useOne(itemId);
  const [internalNote, setInternalNote] = useState('');

  useEffect(() => {
    if (inquiry?.internalNote != null) setInternalNote(inquiry.internalNote);
  }, [inquiry?.internalNote]);

  const statusMutation = useMutation({
    mutationFn: async ({ status, note }: { status: InquiryStatus; note?: string }) => {
      const json = await api.patch<ApiEnvelope<Inquiry>>(`/inquiries/${itemId}/status`, { status, internalNote: note });
      return json.data;
    },
    onSuccess: (data) => {
      qc.setQueryData(['inquiries', 'detail', itemId], data);
      qc.invalidateQueries({ queryKey: ['inquiries'] });
    },
  });

  if (isLoading || !inquiry) {
    return <div className="flex items-center justify-center py-16 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading inquiry…</div>;
  }

  const onChangeStatus = async (s: InquiryStatus) => {
    try {
      await statusMutation.mutateAsync({ status: s, note: internalNote || undefined });
      toast.success(`Marked ${STATUS_META[s].label.toLowerCase()}`);
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Failed'); }
  };

  const onSaveNote = async () => {
    try {
      await statusMutation.mutateAsync({ status: inquiry.status, note: internalNote || undefined });
      toast.success('Note saved');
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Failed'); }
  };

  return (
    <div className="space-y-6 animate-fade-in pb-8">
      <header className="space-y-2">
        <Button variant="ghost" size="sm" asChild className="-ml-2 text-muted-foreground">
          <Link to="/inquiries"><ArrowLeft /> Back to inquiries</Link>
        </Button>
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-2xl font-semibold tracking-tight">{inquiry.name}</h2>
          <StatusBadge status={inquiry.status} />
          <Badge variant="secondary">{TYPE_LABELS[inquiry.type]}</Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          Received {formatDate(inquiry.createdAt, { hour: 'numeric', minute: 'numeric' })}
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Message</CardTitle>
              <CardDescription>What the customer wrote.</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-wrap text-sm leading-relaxed">{inquiry.message}</p>
            </CardContent>
          </Card>

          {(inquiry.productName || inquiry.serviceName) && (
            <Card>
              <CardHeader><CardTitle>Reference</CardTitle></CardHeader>
              <CardContent className="text-sm space-y-1">
                {inquiry.productName && <div>Product: <span className="font-medium">{inquiry.productName}</span></div>}
                {inquiry.serviceName && <div>Service: <span className="font-medium">{inquiry.serviceName}</span></div>}
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Internal notes</CardTitle>
              <CardDescription>Visible only to admins. Track progress and context here.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <FormField>
                <Textarea
                  value={internalNote}
                  onChange={(e) => setInternalNote(e.target.value)}
                  rows={5}
                  placeholder="Add an internal note…"
                  maxLength={2000}
                />
              </FormField>
              <div className="flex justify-end">
                <Button size="sm" onClick={onSaveNote} disabled={statusMutation.isPending}>
                  {statusMutation.isPending ? 'Saving…' : 'Save note'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Status</CardTitle>
              <CardDescription>Update the inquiry's workflow state.</CardDescription>
            </CardHeader>
            <CardContent>
              <Select value={inquiry.status} onValueChange={(v) => onChangeStatus(v as InquiryStatus)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(STATUS_META).map(([k, m]) => <SelectItem key={k} value={k}>{m.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Contact</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              <ContactRow icon={Mail} label="Email" value={<a href={`mailto:${inquiry.email}`} className="text-primary hover:underline">{inquiry.email}</a>} />
              <ContactRow icon={Phone} label="Phone" value={<a href={`tel:${inquiry.phone}`} className="text-primary hover:underline">{inquiry.phone}</a>} />
              {inquiry.company && <ContactRow icon={Building2} label="Company" value={inquiry.company} />}
              {inquiry.country && <ContactRow icon={Globe} label="Country" value={inquiry.country} />}
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}

function ContactRow({ icon: Icon, label, value }: { icon: React.ComponentType<{ className?: string }>; label: string; value: React.ReactNode }) {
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
