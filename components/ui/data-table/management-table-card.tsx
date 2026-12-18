"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DataTablePagination } from "@/components/ui/data-table/data-table-pagination";
import { Inbox } from "lucide-react";

interface ManagementTableCardProps {
  table: any;
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  errorMessage?: string;
  onRetry: () => void;
  pageIndex: number;
  pageSize: number;
  pageCount: number;
  totalItems: number;
  onPageChange: (idx: number) => void;
  onPageSizeChange: (size: number) => void;
  onRowClick?: (originalRow: any) => void;
  getRowClassName?: (originalRow: any) => string;
  errorTitle: string;
  emptyTitle: string;
  emptyDescription: string;
}

/**
 * Shared table container with skeleton loading, error retry, empty state, and pagination.
 */
export function ManagementTableCard({
  table,
  isLoading,
  isFetching,
  isError,
  errorMessage,
  onRetry,
  pageIndex,
  pageSize,
  pageCount,
  totalItems,
  onPageChange,
  onPageSizeChange,
  onRowClick,
  getRowClassName,
  errorTitle,
  emptyTitle,
  emptyDescription,
}: ManagementTableCardProps) {
  const rows: any[] = table.getRowModel().rows ?? [];
  const visibleCols: any[] = table.getVisibleLeafColumns() ?? [];
  const colSpan = Math.max(1, visibleCols.length);
  const enableInnerScroll = pageSize > 20 && rows.length > 20;

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-xs">
      <Table
        containerClassName={
          enableInnerScroll ? "max-h-[720px] overflow-y-auto" : undefined
        }
      >
        <TableHeader
          className={
            enableInnerScroll
              ? "sticky top-0 z-10 shadow-[0_1px_0_0_var(--border)]"
              : undefined
          }
        >
          {table.getHeaderGroups().map((headerGroup: any) => (
            <TableRow key={headerGroup.id} className="hover:bg-transparent">
              {headerGroup.headers.map((header: any) => (
                <TableHead key={header.id} className="text-center">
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
            Array.from({ length: 6 }).map((_, rIdx) => (
              <TableRow key={`skel-${rIdx}`}>
                {visibleCols.map((col: any) => (
                  <TableCell key={`skel-cell-${rIdx}-${col.id}`}>
                    <Skeleton className="h-4.5 w-full rounded-md" />
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : isError ? (
            <TableRow>
              <TableCell colSpan={colSpan} className="py-12 text-center">
                <p className="text-sm font-semibold text-[var(--error)]">
                  {errorTitle}
                </p>
                <p className="text-xs text-[var(--text-secondary)] mt-1">
                  {errorMessage ||
                    "Please check your API connection and try again."}
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={onRetry}
                  className="mt-3"
                >
                  Retry
                </Button>
              </TableCell>
            </TableRow>
          ) : rows.length > 0 ? (
            rows.map((row: any) => (
              <TableRow
                key={row.id}
                onClick={
                  onRowClick ? () => onRowClick(row.original) : undefined
                }
                className={
                  getRowClassName
                    ? `transition-colors ${onRowClick ? "cursor-pointer" : ""} ${getRowClassName(row.original)}`
                    : onRowClick
                      ? "cursor-pointer transition-colors hover:bg-[var(--table-row-hover)]"
                      : "transition-colors hover:bg-[var(--table-row-hover)]"
                }
              >
                {(typeof row.getVisibleCells === "function"
                  ? row.getVisibleCells()
                  : row.getAllCells()
                ).map((cell: any) => (
                  <TableCell key={cell.id} className="py-3.5 text-center">
                    <table.FlexRender cell={cell} />
                  </TableCell>
                ))}
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={colSpan} className="h-48 text-center">
                <div className="flex flex-col items-center justify-center p-6">
                  <Inbox className="h-8 w-8 text-[var(--text-muted)] mb-2" />
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    {emptyTitle}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] mt-1">
                    {emptyDescription}
                  </p>
                </div>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      <DataTablePagination
        pageIndex={pageIndex}
        pageSize={pageSize}
        pageCount={pageCount}
        totalItems={totalItems}
        canPreviousPage={pageIndex > 0}
        canNextPage={pageIndex + 1 < pageCount}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
        isLoading={isLoading || isFetching}
      />
    </div>
  );
}
