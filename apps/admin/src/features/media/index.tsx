import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Upload, Loader2, Image as ImageIcon, Trash2, MoreHorizontal, Search, X, FileImage,
  Link2, Pencil, RefreshCw, FolderInput, Filter, ArrowDownAZ, ArrowUpAZ, AlertTriangle, Check,
} from 'lucide-react';
import { api, type ApiEnvelope } from '@/lib/api';
import { useDebounce } from '@/hooks/use-debounce';
import { PageHeader } from '@/components/layout/page-header';
import { DeleteDialog } from '@/components/layout/delete-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { FormField } from '@/components/ui/form-field';
import { Label } from '@/components/ui/label';
import { cn, formatDate } from '@/lib/utils';
import { uploadImage } from '@/lib/media';
import { toast } from 'sonner';

type SortBy = 'createdAt' | 'size' | 'originalName';
type SortOrder = 'asc' | 'desc';

interface MediaAsset {
  id: number;
  filename: string;
  originalName: string;
  url: string;
  mimeType: string;
  size: number;
  width?: number | null;
  height?: number | null;
  altText?: string | null;
  folder?: string | null;
  createdAt: string;
  _count?: { articles?: number };
}

interface UsageResponse {
  asset: MediaAsset;
  totalReferences: number;
  articles: { id: number; title: string; slug: string; status: string }[];
  products: { id: number; name: string; slug: string }[];
  team: { id: number; name: string; title: string }[];
  testimonials: { id: number; clientName: string; company?: string | null }[];
}

function useMediaList(params: { page: number; limit: number; search?: string; mimeType?: string; folder?: string; sortBy: SortBy; order: SortOrder }) {
  return useQuery({
    queryKey: ['media', 'list', params],
    queryFn: async () => {
      const json = await api.get<ApiEnvelope<MediaAsset[]>>('/media', {
        query: {
          page: params.page, limit: params.limit, search: params.search,
          mimeType: params.mimeType, folder: params.folder,
          sortBy: params.sortBy, order: params.order,
        },
      });
      return {
        items: json.data ?? [],
        total: json.meta?.total ?? 0,
        totalPages: json.meta?.totalPages ?? 1,
      };
    },
  });
}

function useMediaUsage(id: number | null) {
  return useQuery({
    queryKey: ['media', 'usage', id],
    queryFn: async () => {
      const json = await api.get<ApiEnvelope<UsageResponse>>(`/media/${id}/usage`);
      return json.data;
    },
    enabled: !!id,
  });
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function MediaListRoute() {
  const qc = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [search, setSearch] = useState('');
  const debounced = useDebounce(search, 300);
  const [page, setPage] = useState(1);
  const [mimeFilter, setMimeFilter] = useState<string>('ALL');
  const [folderFilter, setFolderFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<SortBy>('createdAt');
  const [order, setOrder] = useState<SortOrder>('desc');

  const [dragOver, setDragOver] = useState(false);
  const [uploadingCount, setUploadingCount] = useState(0);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [detail, setDetail] = useState<MediaAsset | null>(null);
  const [editAlt, setEditAlt] = useState('');
  const [editName, setEditName] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<MediaAsset | null>(null);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  const { data, isLoading } = useMediaList({
    page, limit: 24, search: debounced || undefined,
    mimeType: mimeFilter === 'ALL' ? undefined : mimeFilter,
    folder: folderFilter === 'ALL' ? undefined : folderFilter,
    sortBy, order,
  });

  useEffect(() => { setPage(1); }, [debounced, mimeFilter, folderFilter]);

  const { data: usage } = useMediaUsage(detail?.id ?? null);

  const deleteMutation = useMutation({
    mutationFn: async ({ id, force }: { id: number; force?: boolean }) => {
      await api.delete(`/media/${id}${force ? '?force=true' : ''}`);
      return id;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['media'] }),
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: async ({ ids, force }: { ids: number[]; force?: boolean }) => {
      const json = await api.post<ApiEnvelope<{ id: number; deleted: boolean; reason?: string }[]>>(
        '/media/bulk-delete',
        { ids, force },
      );
      return json.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['media'] });
      setSelectedIds(new Set());
    },
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...patch }: { id: number; altText?: string; originalName?: string }) => {
      const json = await api.put<ApiEnvelope<MediaAsset>>(`/media/${id}`, patch);
      return json.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['media'] }),
  });

  const scanMutation = useMutation({
    mutationFn: async () => {
      const json = await api.post<ApiEnvelope<{ scanned: number; imported: number; skipped: number }>>('/media/scan');
      return json.data;
    },
    onSuccess: (r) => {
      toast.success(`Scan: ${r.imported} imported, ${r.skipped} skipped`);
      qc.invalidateQueries({ queryKey: ['media'] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'Scan failed'),
  });

  const importStaticMutation = useMutation({
    mutationFn: async () => {
      const json = await api.post<ApiEnvelope<{ scanned: number; imported: number; skipped: number }>>('/media/import-static');
      return json.data;
    },
    onSuccess: (r) => {
      toast.success(`Static import: ${r.imported} imported, ${r.skipped} skipped`);
      qc.invalidateQueries({ queryKey: ['media'] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : 'Import failed'),
  });

  const items = data?.items ?? [];
  const allOnPageSelected = items.length > 0 && items.every((m) => selectedIds.has(m.id));
  const someOnPageSelected = !allOnPageSelected && items.some((m) => selectedIds.has(m.id));

  const onFiles = async (files: FileList | File[]) => {
    const arr = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (!arr.length) {
      toast.error('Only image files are supported');
      return;
    }
    setUploadingCount(arr.length);
    let success = 0;
    for (const file of arr) {
      try {
        await uploadImage(file);
        success++;
      } catch {
        toast.error(`Failed: ${file.name}`);
      }
      setUploadingCount((c) => c - 1);
    }
    if (success) toast.success(`Uploaded ${success} file${success === 1 ? '' : 's'}`);
    qc.invalidateQueries({ queryKey: ['media'] });
  };

  const toggleSelectAllOnPage = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allOnPageSelected) items.forEach((m) => next.delete(m.id));
      else items.forEach((m) => next.add(m.id));
      return next;
    });
  };

  const toggleOne = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const openDetail = (m: MediaAsset) => {
    setDetail(m);
    setEditAlt(m.altText ?? '');
    setEditName(m.originalName);
  };

  const handleBulkDelete = async (force: boolean) => {
    if (selectedIds.size === 0) return;
    try {
      const result = await bulkDeleteMutation.mutateAsync({ ids: Array.from(selectedIds), force });
      const deleted = result.filter((r) => r.deleted).length;
      const skipped = result.length - deleted;
      if (deleted) toast.success(`Deleted ${deleted}`);
      if (skipped) toast.warning(`${skipped} skipped (in use). Click again to force-delete.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Bulk delete failed');
    } finally {
      setBulkDeleting(false);
    }
  };

  const totalRefs = usage?.totalReferences ?? 0;

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Media"
        description="Central library of all assets used across the site."
        action={{ label: 'Upload', onClick: () => fileInputRef.current?.click(), icon: Upload }}
        meta={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button" variant="outline" size="sm"
              onClick={() => scanMutation.mutate()} disabled={scanMutation.isPending}
            >
              {scanMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
              Scan uploads
            </Button>
            <Button
              type="button" variant="outline" size="sm"
              onClick={() => importStaticMutation.mutate()} disabled={importStaticMutation.isPending}
            >
              {importStaticMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <FolderInput className="h-4 w-4" />}
              Import static assets
            </Button>
            {data && <span className="text-xs text-muted-foreground">{data.total.toLocaleString()} files</span>}
          </div>
        }
      />

      {/* Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search files…"
            className="pl-8 pr-8"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label="Clear"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <Select value={mimeFilter} onValueChange={setMimeFilter}>
          <SelectTrigger className="w-[140px]"><Filter className="h-3.5 w-3.5 mr-1" /><SelectValue placeholder="Type" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All types</SelectItem>
            <SelectItem value="image">Images</SelectItem>
            <SelectItem value="image/png">PNG</SelectItem>
            <SelectItem value="image/jpeg">JPEG</SelectItem>
            <SelectItem value="image/webp">WebP</SelectItem>
            <SelectItem value="image/svg">SVG</SelectItem>
          </SelectContent>
        </Select>
        <Select value={folderFilter} onValueChange={setFolderFilter}>
          <SelectTrigger className="w-[140px]"><SelectValue placeholder="Folder" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All folders</SelectItem>
            <SelectItem value="static">Static</SelectItem>
            <SelectItem value="articles">Articles</SelectItem>
            <SelectItem value="imported">Imported</SelectItem>
          </SelectContent>
        </Select>
        <Select value={`${sortBy}:${order}`} onValueChange={(v) => {
          const [s, o] = v.split(':') as [SortBy, SortOrder];
          setSortBy(s); setOrder(o);
        }}>
          <SelectTrigger className="w-[180px]">
            {order === 'asc' ? <ArrowUpAZ className="h-3.5 w-3.5 mr-1" /> : <ArrowDownAZ className="h-3.5 w-3.5 mr-1" />}
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="createdAt:desc">Newest first</SelectItem>
            <SelectItem value="createdAt:asc">Oldest first</SelectItem>
            <SelectItem value="size:desc">Largest first</SelectItem>
            <SelectItem value="size:asc">Smallest first</SelectItem>
            <SelectItem value="originalName:asc">Name A → Z</SelectItem>
            <SelectItem value="originalName:desc">Name Z → A</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Bulk actions bar */}
      {selectedIds.size > 0 && (
        <div className="flex items-center gap-3 rounded-md border border-primary/30 bg-primary/5 px-3 py-2 text-sm animate-fade-in">
          <span className="font-medium text-primary">{selectedIds.size} selected</span>
          <Button variant="ghost" size="sm" onClick={() => setSelectedIds(new Set())}>Clear</Button>
          <div className="flex-1" />
          <Button variant="destructive" size="sm" onClick={() => setBulkDeleting(true)}>
            <Trash2 /> Delete
          </Button>
        </div>
      )}

      {/* Drop zone + grid */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); onFiles(e.dataTransfer.files); }}
        className={cn(
          'rounded-lg border-2 border-dashed transition-colors p-4',
          dragOver ? 'border-primary bg-primary/5' : 'border-border',
        )}
      >
        <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
          {items.length > 0 ? (
            <label className="inline-flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
              <Checkbox
                checked={allOnPageSelected ? true : someOnPageSelected ? 'indeterminate' : false}
                onCheckedChange={toggleSelectAllOnPage}
              />
              Select all on page
            </label>
          ) : <span />}
          <div className="text-xs text-muted-foreground">
            {uploadingCount > 0 && <span><Loader2 className="inline h-3 w-3 animate-spin mr-1" />Uploading {uploadingCount}…</span>}
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {Array.from({ length: 12 }).map((_, i) => <Skeleton key={i} className="aspect-square rounded-md" />)}
          </div>
        ) : !items.length ? (
          <div className="py-16 text-center">
            <FileImage className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
            <p className="text-sm font-medium">No media yet</p>
            <p className="text-xs text-muted-foreground mt-1">Drop files here, click upload, or run "Scan uploads" to index files already on disk.</p>
            <div className="mt-4 flex justify-center gap-2">
              <Button onClick={() => fileInputRef.current?.click()}><Upload /> Upload images</Button>
              <Button variant="outline" onClick={() => scanMutation.mutate()}><RefreshCw /> Scan</Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {items.map((m) => (
              <MediaCard
                key={m.id} asset={m}
                selected={selectedIds.has(m.id)}
                onSelect={() => toggleOne(m.id)}
                onClick={() => openDetail(m)}
                onDelete={() => setDeleteTarget(m)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Pagination */}
      {data && data.totalPages > 1 && (
        <div className="flex justify-center gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
          <div className="px-3 py-1 text-xs text-muted-foreground">Page {page} of {data.totalPages}</div>
          <Button variant="outline" size="sm" disabled={page >= data.totalPages} onClick={() => setPage(page + 1)}>Next</Button>
        </div>
      )}

      <input
        ref={fileInputRef} type="file" accept="image/*" multiple className="hidden"
        onChange={(e) => { if (e.target.files?.length) onFiles(e.target.files); e.target.value = ''; }}
      />

      {/* Detail dialog */}
      <Dialog open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent className="max-w-3xl">
          {detail && (
            <>
              <DialogHeader>
                <DialogTitle className="truncate">{detail.originalName}</DialogTitle>
                <DialogDescription>
                  {detail.mimeType} · {formatSize(detail.size)}
                  {detail.width && detail.height && <> · {detail.width}×{detail.height}</>}
                  {detail.folder && <> · {detail.folder}</>}
                </DialogDescription>
              </DialogHeader>

              <div className="grid gap-4 md:grid-cols-[1fr_280px]">
                <img src={detail.url} alt={detail.altText ?? ''} className="max-h-96 w-full object-contain rounded-md bg-muted" />

                <div className="space-y-4">
                  <FormField label="Filename" hint="Display name shown in the library.">
                    <Input value={editName} onChange={(e) => setEditName(e.target.value)} />
                  </FormField>
                  <FormField label="Alt text" hint="Improves accessibility and SEO.">
                    <Textarea value={editAlt} onChange={(e) => setEditAlt(e.target.value)} placeholder="Describe the image…" rows={3} />
                  </FormField>
                  <FormField>
                    <Label className="text-xs text-muted-foreground">URL</Label>
                    <div className="flex gap-2">
                      <Input readOnly value={detail.url} className="font-mono text-xs" onClick={(e) => (e.target as HTMLInputElement).select()} />
                      <Button
                        type="button" size="icon" variant="outline"
                        onClick={() => { navigator.clipboard.writeText(detail.url); toast.success('URL copied'); }}
                        title="Copy URL"
                      >
                        <Link2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </FormField>

                  <div className="rounded-md border border-border p-3 space-y-2">
                    <div className="flex items-center gap-2">
                      {totalRefs > 0 ? (
                        <Badge variant="warning" className="gap-1"><AlertTriangle className="h-3 w-3" /> In use ({totalRefs})</Badge>
                      ) : (
                        <Badge variant="outline" className="gap-1"><Check className="h-3 w-3" /> Unused</Badge>
                      )}
                    </div>
                    {usage && totalRefs > 0 && <UsageList usage={usage} />}
                  </div>

                  <div className="text-xs text-muted-foreground">
                    Uploaded {formatDate(detail.createdAt, { year: 'numeric', month: 'short', day: 'numeric' })}
                  </div>
                </div>
              </div>

              <DialogFooter className="gap-2">
                <Button
                  variant="ghost" className="text-destructive hover:text-destructive"
                  onClick={() => { setDeleteTarget(detail); setDetail(null); }}
                >
                  <Trash2 /> Delete
                </Button>
                <div className="flex-1" />
                <Button variant="outline" onClick={() => setDetail(null)}>Close</Button>
                <Button
                  onClick={async () => {
                    try {
                      await updateMutation.mutateAsync({
                        id: detail.id,
                        altText: editAlt,
                        originalName: editName.trim() || detail.originalName,
                      });
                      toast.success('Saved');
                      setDetail(null);
                    } catch (e) { toast.error(e instanceof Error ? e.message : 'Failed'); }
                  }}
                  disabled={updateMutation.isPending}
                >
                  {updateMutation.isPending ? 'Saving…' : 'Save'}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Single delete confirm */}
      <DeleteDialog
        open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete this file?"
        description="The file will be removed from storage. If it's referenced by content, you'll be asked to confirm again."
        onConfirm={async () => {
          if (!deleteTarget) return;
          try {
            await deleteMutation.mutateAsync({ id: deleteTarget.id });
            toast.success('Deleted');
            setDeleteTarget(null);
          } catch (e) {
            const msg = e instanceof Error ? e.message : 'Delete failed';
            if (msg.toLowerCase().includes('use')) {
              if (confirm(`${msg}\n\nForce delete anyway?`)) {
                try {
                  await deleteMutation.mutateAsync({ id: deleteTarget.id, force: true });
                  toast.success('Deleted (forced)');
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : 'Failed');
                }
              }
              setDeleteTarget(null);
            } else {
              toast.error(msg);
            }
          }
        }}
        pending={deleteMutation.isPending}
      />

      {/* Bulk delete confirm */}
      <Dialog open={bulkDeleting} onOpenChange={setBulkDeleting}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {selectedIds.size} file{selectedIds.size === 1 ? '' : 's'}?</DialogTitle>
            <DialogDescription>
              Files currently referenced by articles, products, team or testimonials will be skipped automatically.
              Click again with "Force delete" if you really want to remove them anyway.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setBulkDeleting(false)}>Cancel</Button>
            <Button
              variant="destructive"
              onClick={() => handleBulkDelete(false)}
              disabled={bulkDeleteMutation.isPending}
            >
              {bulkDeleteMutation.isPending ? 'Deleting…' : 'Delete (skip in-use)'}
            </Button>
            <Button
              variant="destructive"
              onClick={() => handleBulkDelete(true)}
              disabled={bulkDeleteMutation.isPending}
            >
              Force delete all
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function UsageList({ usage }: { usage: UsageResponse }) {
  const groups: { label: string; items: string[]; href?: (id: number) => string }[] = [
    {
      label: 'Articles',
      items: usage.articles.map((a) => a.title),
      href: (id) => `/articles/${id}`,
    },
    {
      label: 'Products',
      items: usage.products.map((p) => p.name),
      href: (id) => `/products/${id}`,
    },
    {
      label: 'Team',
      items: usage.team.map((t) => t.name),
      href: (id) => `/team/${id}`,
    },
    {
      label: 'Testimonials',
      items: usage.testimonials.map((t) => t.clientName),
      href: (id) => `/testimonials/${id}`,
    },
  ];

  return (
    <div className="space-y-2 text-xs">
      {groups.filter((g) => g.items.length).map((g) => (
        <div key={g.label}>
          <div className="font-medium text-foreground">{g.label}</div>
          <ul className="mt-1 space-y-0.5">
            {g.items.slice(0, 5).map((name, i) => (
              <li key={i} className="text-muted-foreground truncate">• {name}</li>
            ))}
            {g.items.length > 5 && <li className="text-muted-foreground">+ {g.items.length - 5} more</li>}
          </ul>
        </div>
      ))}
    </div>
  );
}

interface MediaCardProps {
  asset: MediaAsset;
  selected: boolean;
  onSelect: () => void;
  onClick: () => void;
  onDelete: () => void;
}

function MediaCard({ asset, selected, onSelect, onClick, onDelete }: MediaCardProps) {
  const isImage = asset.mimeType?.startsWith('image/');
  const refCount = asset._count?.articles ?? 0;
  return (
    <div
      className={cn(
        'group relative rounded-md overflow-hidden border bg-muted aspect-square transition-all',
        selected ? 'border-primary ring-2 ring-primary/30' : 'border-border',
      )}
    >
      <button onClick={onClick} className="block w-full h-full">
        {isImage ? (
          <img src={asset.url} alt={asset.altText ?? ''} className="w-full h-full object-cover" loading="lazy" />
        ) : (
          <div className="flex items-center justify-center w-full h-full text-muted-foreground">
            <ImageIcon className="h-6 w-6" />
          </div>
        )}
      </button>

      {/* Top-left checkbox */}
      <div
        className={cn(
          'absolute top-1.5 left-1.5 transition-opacity',
          selected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100',
        )}
        onClick={(e) => e.stopPropagation()}
      >
        <Checkbox checked={selected} onCheckedChange={onSelect} className="bg-background border-background data-[state=checked]:bg-primary data-[state=checked]:border-primary" />
      </div>

      {/* Bottom overlay */}
      <div className="absolute inset-x-0 bottom-0 px-2 py-1.5 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
        <div className="text-xs text-white truncate">{asset.originalName}</div>
        <div className="text-[10px] text-white/70">
          {asset.width && asset.height ? `${asset.width}×${asset.height}` : '—'} · {formatSize(asset.size)}
        </div>
      </div>

      {/* Top-right menu */}
      <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="secondary" size="icon" className="h-7 w-7 bg-black/60 hover:bg-black/80 text-white border-0">
              <MoreHorizontal className="h-3.5 w-3.5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={onClick}><Pencil /> Details</DropdownMenuItem>
            <DropdownMenuItem onClick={() => { navigator.clipboard.writeText(asset.url); toast.success('URL copied'); }}>
              <Link2 /> Copy URL
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-destructive focus:text-destructive" onClick={onDelete}>
              <Trash2 /> Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* In-use badge */}
      {refCount > 0 && (
        <Badge variant="warning" className="absolute bottom-1.5 left-1.5 text-[9px] py-0 px-1.5 gap-0.5 pointer-events-none">
          <AlertTriangle className="h-2.5 w-2.5" /> {refCount}
        </Badge>
      )}
    </div>
  );
}
