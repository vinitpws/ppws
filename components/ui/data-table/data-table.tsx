"use client";

import React, { useState } from "react";
import {
  useTable,
  type ColumnDef,
  type RowData,
  type PaginationState,
} from "@tanstack/react-table";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { DataTablePagination } from "./data-table-pagination";
import { features, type DataTableFeatures } from "./data-table-features";
import { cn } from "@/lib/utils";
import { Inbox } from "lucide-react";

export interface DataTableProps<TData extends RowData> {
  columns: ColumnDef<DataTableFeatures, TData, any>[];
  data: TData[];
  // Pagination options
  manualPagination?: boolean;
  pageCount?: number;
  rowCount?: number;
  pagination?: PaginationState;
  onPaginationChange?: (updater: any) => void;
  pageSizeOptions?: number[];
  // Status and toolbar
  isLoading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  toolbar?: React.ReactNode;
  className?: string;
}

export function DataTable<TData extends RowData>({
  columns,
  data,
  manualPagination = false,
  pageCount,
  rowCount,
  pagination,
  onPaginationChange,
  pageSizeOptions = [10, 20, 50, 100, 250, 450, 500],
  isLoading = false,
  emptyTitle = "No records found",
  emptyDescription = "There is no data matching your criteria at this moment.",
  toolbar,
  className,
}: DataTableProps<TData>) {
  // Client-side pagination state fallback
  const [internalPagination, setInternalPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });

  const activePagination = pagination ?? internalPagination;
  const handlePaginationChange = onPaginationChange ?? setInternalPagination;

  const tableOptions: any = {
    features,
    data,
    columns,
    state: {
      pagination: activePagination,
    },
    onPaginationChange: handlePaginationChange,
  };

  if (manualPagination) {
    tableOptions.manualPagination = true;
    if (typeof pageCount === "number") {
      tableOptions.pageCount = pageCount;
    }
    if (typeof rowCount === "number") {
      tableOptions.rowCount = rowCount;
    }
  }

  const table = useTable(tableOptions);

  const rows = table.getRowModel().rows ?? [];
  const totalDisplayRows = manualPagination ? (rowCount ?? data.length) : data.length;
  const calculatedPageCount = manualPagination
    ? (pageCount ?? Math.ceil(totalDisplayRows / activePagination.pageSize))
    : table.getPageCount();

  return (
    <div className={cn("space-y-3 w-full", className)}>
      {/* Optional Toolbar / Search / Filter Slot */}
      {toolbar && (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {toolbar}
        </div>
      )}

      {/* Main Table Container */}
      <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-xs">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="hover:bg-transparent">
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder ? null : (
                      <table.FlexRender header={header} />
                    )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>

          <TableBody>
            {isLoading ? (
              // Shimmer loading skeleton rows
              Array.from({ length: 5 }).map((_, rIdx) => (
                <TableRow key={`skeleton-row-${rIdx}`}>
                  {columns.map((_, cIdx) => (
                    <TableCell key={`skeleton-cell-${rIdx}-${cIdx}`} className="py-4">
                      <Skeleton className="h-4.5 w-full rounded-md" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : rows.length ? (
              rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && "selected"}
                  className="group transition-colors duration-150 hover:bg-[var(--table-row-hover)]"
                >
                  {(typeof row.getVisibleCells === "function"
                    ? row.getVisibleCells()
                    : row.getAllCells()
                  ).map((cell) => (
                    <TableCell key={cell.id} className="py-3.5">
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              // Empty State
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-44 text-center"
                >
                  <div className="flex flex-col items-center justify-center p-6 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--surface-secondary)] text-[var(--text-muted)] border border-[var(--border)] mb-3">
                      <Inbox className="h-6 w-6" />
                    </div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      {emptyTitle}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)] mt-1 max-w-sm">
                      {emptyDescription}
                    </p>
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        {/* Integrated Pagination Footer */}
        <DataTablePagination
          pageIndex={activePagination.pageIndex}
          pageSize={activePagination.pageSize}
          pageCount={calculatedPageCount}
          totalItems={totalDisplayRows}
          canPreviousPage={table.getCanPreviousPage()}
          canNextPage={table.getCanNextPage()}
          onPageChange={(newIdx) => table.setPageIndex(newIdx)}
          onPageSizeChange={(newSize) => table.setPageSize(newSize)}
          pageSizeOptions={pageSizeOptions}
          isLoading={isLoading}
        />
      </div>
    </div>
  );
}
