import {
  flexRender,
  getCoreRowModel,
  useReactTable,
  type ColumnDef,
  type Table as TanstackTable,
  type SortingState,
  type RowSelectionState,
  type OnChangeFn,
} from '@tanstack/react-table';
import { ArrowUpDown, ArrowUp, ArrowDown, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

export interface DataTableProps<TData> {
  data: TData[];
  columns: ColumnDef<TData, any>[];
  pageIndex: number;
  pageCount: number;
  total: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  sorting?: SortingState;
  onSortingChange?: OnChangeFn<SortingState>;
  rowSelection?: RowSelectionState;
  onRowSelectionChange?: OnChangeFn<RowSelectionState>;
  isLoading?: boolean;
  isFetching?: boolean;
  emptyState?: ReactNode;
  toolbar?: (table: TanstackTable<TData>) => ReactNode;
  bulkActions?: (selected: TData[], clear: () => void) => ReactNode;
  rowId?: (row: TData) => string;
}

export function DataTable<TData>(props: DataTableProps<TData>) {
  const {
    data,
    columns,
    pageIndex,
    pageCount,
    total,
    pageSize,
    onPageChange,
    sorting,
    onSortingChange,
    rowSelection,
    onRowSelectionChange,
    isLoading,
    isFetching,
    emptyState,
    toolbar,
    bulkActions,
    rowId,
  } = props;

  // TanStack Table internally calls Object.keys(state.rowSelection) for selection
  // computations even when row selection is disabled — defending with a default {}.
  const safeRowSelection = rowSelection ?? {};
  const safeSorting = sorting ?? [];

  const table = useReactTable({
    data,
    columns,
    state: { sorting: safeSorting, rowSelection: safeRowSelection },
    onSortingChange,
    onRowSelectionChange,
    getCoreRowModel: getCoreRowModel(),
    manualSorting: true,
    manualPagination: true,
    pageCount,
    enableRowSelection: !!onRowSelectionChange,
    getRowId: rowId ? (r) => rowId(r) : undefined,
  });

  // Only compute selected rows when bulk-actions is in use; otherwise skip to
  // avoid invoking getSelectedRowModel() on tables without row selection.
  const selectedRows = onRowSelectionChange
    ? table.getSelectedRowModel().rows.map((r) => r.original)
    : [];
  const selectedCount = selectedRows.length;

  return (
    <div className="space-y-4">
      {toolbar && toolbar(table)}

      {selectedCount > 0 && bulkActions && (
        <div className="flex items-center gap-3 rounded-md border border-primary/30 bg-primary/5 px-3 py-2 text-sm animate-fade-in">
          <span className="font-medium text-primary">{selectedCount} selected</span>
          <div className="flex-1" />
          {bulkActions(selectedRows, () => table.resetRowSelection())}
        </div>
      )}

      <div className="rounded-lg border border-border bg-card overflow-hidden shadow-soft">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((hg) => (
              <TableRow key={hg.id} className="bg-muted/30 hover:bg-muted/30">
                {hg.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  const dir = header.column.getIsSorted();
                  return (
                    <TableHead key={header.id} style={{ width: header.getSize() !== 150 ? header.getSize() : undefined }}>
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-1.5 hover:text-foreground transition-colors"
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {dir === 'asc' ? (
                            <ArrowUp className="h-3 w-3" />
                          ) : dir === 'desc' ? (
                            <ArrowDown className="h-3 w-3" />
                          ) : (
                            <ArrowUpDown className="h-3 w-3 opacity-40" />
                          )}
                        </button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-32 text-center text-muted-foreground">
                  <Loader2 className="mx-auto h-5 w-5 animate-spin" />
                </TableCell>
              </TableRow>
            ) : data.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-32 text-center">
                  {emptyState ?? <span className="text-sm text-muted-foreground">No results found.</span>}
                </TableCell>
              </TableRow>
            ) : (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id} data-state={row.getIsSelected() ? 'selected' : undefined}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-xs text-muted-foreground">
          {isFetching && <Loader2 className="inline h-3 w-3 animate-spin mr-1" />}
          {total === 0 ? '0 results' : `${pageIndex * pageSize + 1}–${Math.min((pageIndex + 1) * pageSize, total)} of ${total}`}
        </div>
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onPageChange(pageIndex - 1)}
            disabled={pageIndex <= 0}
          >
            <ChevronLeft className="h-4 w-4" /> Previous
          </Button>
          <div className={cn('px-3 py-1 text-xs text-muted-foreground', pageCount <= 1 && 'opacity-40')}>
            Page {pageIndex + 1} of {Math.max(1, pageCount)}
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onPageChange(pageIndex + 1)}
            disabled={pageIndex + 1 >= pageCount}
          >
            Next <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
