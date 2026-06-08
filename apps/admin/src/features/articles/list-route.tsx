import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDebounce } from '@/hooks/use-debounce';
import { useArticleList, useDeleteArticle, useChangeArticleStatus } from './api';
import { ARTICLE_CATEGORIES, authorName, getCategoryLabel, type Article, type ArticleStatus } from './types';
import { ArticleStatusBadge, ARTICLE_STATUS_OPTIONS } from './status-badge';
import { DataTable } from '@/components/data-table/data-table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { MoreHorizontal, Plus, Search, FileText, Eye, Trash2, ExternalLink, Pencil, X } from 'lucide-react';
import type { ColumnDef, SortingState } from '@tanstack/react-table';
import { formatRelative } from '@/lib/utils';
import { toast } from 'sonner';

export function ArticlesListRoute() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [status, setStatus] = useState<ArticleStatus | 'ALL'>('ALL');
  const [category, setCategory] = useState<string>('ALL');
  const [page, setPage] = useState(0);
  const [sorting, setSorting] = useState<SortingState>([{ id: 'createdAt', desc: true }]);
  const [rowSelection, setRowSelection] = useState({});
  const [deletingIds, setDeletingIds] = useState<number[] | null>(null);

  const sortBy = (sorting[0]?.id ?? 'createdAt') as 'createdAt' | 'publishedAt' | 'viewCount' | 'title';
  const order = sorting[0]?.desc ? 'desc' : 'asc';

  const { data, isLoading, isFetching } = useArticleList({
    page: page + 1,
    limit: 20,
    search: debouncedSearch || undefined,
    status: status === 'ALL' ? undefined : status,
    category: category === 'ALL' ? undefined : (category as any),
    sortBy,
    order,
  });

  const deleteMutation = useDeleteArticle();
  const statusMutation = useChangeArticleStatus(0); // id replaced inline

  const columns = useMemo<ColumnDef<Article>[]>(
    () => [
      {
        id: 'select',
        size: 36,
        header: ({ table }) => (
          <Checkbox
            checked={
              table.getIsAllPageRowsSelected() ? true : table.getIsSomePageRowsSelected() ? 'indeterminate' : false
            }
            onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)}
            aria-label="Select all"
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(v) => row.toggleSelected(!!v)}
            aria-label="Select row"
            onClick={(e) => e.stopPropagation()}
          />
        ),
        enableSorting: false,
      },
      {
        id: 'title',
        accessorKey: 'title',
        header: 'Title',
        cell: ({ row }) => {
          const a = row.original;
          return (
            <div className="flex items-center gap-3 min-w-0">
              {a.coverImage?.url ? (
                <img src={a.coverImage.url} alt="" className="h-9 w-12 rounded object-cover shrink-0" />
              ) : (
                <div className="flex h-9 w-12 items-center justify-center rounded bg-muted text-muted-foreground shrink-0">
                  <FileText className="h-4 w-4" />
                </div>
              )}
              <div className="min-w-0">
                <Link
                  to={`/articles/${a.id}`}
                  className="block text-sm font-medium truncate hover:underline"
                  onClick={(e) => e.stopPropagation()}
                >
                  {a.title}
                </Link>
                <div className="text-xs text-muted-foreground truncate">/{a.slug}</div>
              </div>
            </div>
          );
        },
      },
      {
        id: 'category',
        accessorKey: 'category',
        header: 'Category',
        enableSorting: false,
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">{getCategoryLabel(row.original.category)}</span>
        ),
      },
      {
        id: 'status',
        accessorKey: 'status',
        header: 'Status',
        enableSorting: false,
        cell: ({ row }) => <ArticleStatusBadge status={row.original.status} />,
      },
      {
        id: 'author',
        header: 'Author',
        enableSorting: false,
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground truncate">{authorName(row.original.author)}</span>
        ),
      },
      {
        id: 'viewCount',
        accessorKey: 'viewCount',
        header: 'Views',
        size: 80,
        cell: ({ row }) => (
          <div className="flex items-center gap-1 text-sm tabular-nums text-muted-foreground">
            <Eye className="h-3.5 w-3.5" />
            {row.original.viewCount.toLocaleString()}
          </div>
        ),
      },
      {
        id: 'createdAt',
        accessorKey: 'createdAt',
        header: 'Created',
        size: 120,
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">{formatRelative(row.original.createdAt)}</span>
        ),
      },
      {
        id: 'actions',
        size: 50,
        header: () => null,
        enableSorting: false,
        cell: ({ row }) => {
          const a = row.original;
          return (
            <div onClick={(e) => e.stopPropagation()}>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => navigate(`/articles/${a.id}`)}>
                    <Pencil /> Edit
                  </DropdownMenuItem>
                  {a.status === 'PUBLISHED' && (
                    <DropdownMenuItem asChild>
                      <a href={`/articles/${a.slug}`} target="_blank" rel="noreferrer">
                        <ExternalLink /> View on site
                      </a>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSub>
                    <DropdownMenuSubTrigger>Change status</DropdownMenuSubTrigger>
                    <DropdownMenuSubContent>
                      {ARTICLE_STATUS_OPTIONS.map((s) => (
                        <DropdownMenuItem
                          key={s.value}
                          disabled={a.status === s.value}
                          onClick={async () => {
                            try {
                              await statusMutation.mutateAsync(s.value, {
                                onSuccess: () => toast.success(`Marked ${s.label.toLowerCase()}`),
                              });
                            } catch (e) {
                              toast.error(e instanceof Error ? e.message : 'Failed');
                            }
                          }}
                        >
                          {s.label}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuSubContent>
                  </DropdownMenuSub>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="text-destructive focus:text-destructive"
                    onClick={() => setDeletingIds([a.id])}
                  >
                    <Trash2 /> Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
      },
    ],
    [navigate, statusMutation],
  );

  const items = data?.items ?? [];

  const onConfirmDelete = async () => {
    if (!deletingIds) return;
    try {
      await Promise.all(deletingIds.map((id) => deleteMutation.mutateAsync(id)));
      toast.success(deletingIds.length > 1 ? `Deleted ${deletingIds.length} articles` : 'Article deleted');
      setRowSelection({});
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Failed to delete');
    } finally {
      setDeletingIds(null);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight">Articles</h2>
          <p className="text-sm text-muted-foreground">Create, edit and publish editorial content.</p>
        </div>
        <Button asChild>
          <Link to="/articles/new">
            <Plus /> New article
          </Link>
        </Button>
      </header>

      <DataTable
        data={items}
        columns={columns}
        pageIndex={page}
        pageCount={data?.totalPages ?? 1}
        total={data?.total ?? 0}
        pageSize={20}
        onPageChange={setPage}
        sorting={sorting}
        onSortingChange={setSorting}
        rowSelection={rowSelection}
        onRowSelectionChange={setRowSelection}
        isLoading={isLoading}
        isFetching={isFetching}
        rowId={(a) => String(a.id)}
        toolbar={() => (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:flex-wrap">
            <div className="relative flex-1 min-w-[200px] max-w-md">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(0);
                }}
                placeholder="Search articles by title or content…"
                className="pl-8 pr-8"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('');
                    setPage(0);
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <Select value={status} onValueChange={(v) => { setStatus(v as ArticleStatus | 'ALL'); setPage(0); }}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All statuses</SelectItem>
                {ARTICLE_STATUS_OPTIONS.map((s) => (
                  <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={category} onValueChange={(v) => { setCategory(v); setPage(0); }}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All categories</SelectItem>
                {ARTICLE_CATEGORIES.map((c) => (
                  <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        bulkActions={(selected, clear) => (
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={clear}>Clear</Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={() => setDeletingIds(selected.map((s) => s.id))}
            >
              <Trash2 /> Delete
            </Button>
          </div>
        )}
        emptyState={
          <div className="flex flex-col items-center gap-3 py-8">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <FileText className="h-5 w-5" />
            </div>
            <div className="text-center">
              <p className="text-sm font-medium">No articles yet</p>
              <p className="text-xs text-muted-foreground mt-1">Get started by creating your first article.</p>
            </div>
            <Button asChild size="sm">
              <Link to="/articles/new"><Plus /> Create article</Link>
            </Button>
          </div>
        }
      />

      <Dialog open={!!deletingIds} onOpenChange={(o) => !o && setDeletingIds(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete {deletingIds?.length === 1 ? 'article' : `${deletingIds?.length} articles`}?</DialogTitle>
            <DialogDescription>
              This action cannot be undone. The {deletingIds?.length === 1 ? 'article' : 'articles'} will be permanently removed.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeletingIds(null)}>Cancel</Button>
            <Button variant="destructive" onClick={onConfirmDelete} disabled={deleteMutation.isPending}>
              {deleteMutation.isPending ? 'Deleting…' : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
