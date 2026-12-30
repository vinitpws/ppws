"use client";

import React from "react";
import { Card, CardContent } from "@/components/ui/card";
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
import { cn } from "@/lib/utils";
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
  isRowExpanded?: (originalRow: any) => boolean;
  renderSubComponent?: (originalRow: any) => React.ReactNode;
  renderMobileCard?: (originalRow: any, index: number) => React.ReactNode;
  errorTitle: string;
  emptyTitle: string;
  emptyDescription: string;
  tableWrapperClassName?: string;
}

/**
 * Shared table container with skeleton loading, error retry, empty state,
 * mobile card rendering when `renderMobileCard` is provided, and pagination.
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
  isRowExpanded,
  renderSubComponent,
  renderMobileCard,
  errorTitle,
  emptyTitle,
  emptyDescription,
  tableWrapperClassName,
}: ManagementTableCardProps) {
  const rows: any[] = table.getRowModel().rows ?? [];
  const visibleCols: any[] = table.getVisibleLeafColumns() ?? [];
  const colSpan = Math.max(1, visibleCols.length);
  const enableInnerScroll = pageSize > 20 && rows.length > 20;

  const paginationNode = (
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
  );

  return (
    <>
      {renderMobileCard && (
        <div className="block md:hidden space-y-3">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, idx) => (
              <Card
                key={`mob-skel-${idx}`}
                className="border border-[var(--border)] bg-[var(--surface)]"
              >
                <CardContent className="p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="h-5 w-16 rounded-md" />
                  </div>
                  <Skeleton className="h-5 w-44" />
                  <div className="grid grid-cols-2 gap-2">
                    <Skeleton className="h-10 w-full rounded-lg" />
                    <Skeleton className="h-10 w-full rounded-lg" />
                  </div>
                  <Skeleton className="h-8 w-full rounded-lg" />
                </CardContent>
              </Card>
            ))
          ) : isError ? (
            <Card className="border border-[var(--border)] bg-[var(--surface)]">
              <CardContent className="py-10 px-4 text-center">
                <p className="text-sm font-semibold text-[var(--error)]">
                  {errorTitle}
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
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
              </CardContent>
            </Card>
          ) : rows.length > 0 ? (
            rows.map((row: any, idx: number) => (
              <React.Fragment key={row.id ?? idx}>
                {renderMobileCard(row.original, idx)}
              </React.Fragment>
            ))
          ) : (
            <Card className="border border-[var(--border)] bg-[var(--surface)]">
              <CardContent className="py-10 px-4 flex flex-col items-center text-center">
                <Inbox className="h-8 w-8 text-[var(--text-muted)] mb-2" />
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  {emptyTitle}
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  {emptyDescription}
                </p>
              </CardContent>
            </Card>
          )}

          <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-xs">
            {paginationNode}
          </div>
        </div>
      )}

      <div
        className={cn(
          renderMobileCard
            ? "hidden md:block w-full max-w-full min-w-0 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-xs [&_th]:h-11 [&_th]:px-2.5 [&_td]:px-2.5 lg:[&_th]:h-12 lg:[&_th]:px-3.5 lg:[&_td]:px-3.5 2xl:[&_th]:px-4 2xl:[&_td]:px-4"
            : "w-full max-w-full min-w-0 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-xs [&_th]:h-11 [&_th]:px-2.5 [&_td]:px-2.5 lg:[&_th]:h-12 lg:[&_th]:px-3.5 lg:[&_td]:px-3.5 2xl:[&_th]:px-4 2xl:[&_td]:px-4",
          tableWrapperClassName
        )}
      >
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
              rows.map((row: any) => {
                const expanded = isRowExpanded
                  ? Boolean(isRowExpanded(row.original))
                  : false;
                return (
                  <React.Fragment key={row.id}>
                    <TableRow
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
                        <TableCell
                          key={cell.id}
                          className="py-4 2xl:py-4.5 text-center"
                        >
                          <table.FlexRender cell={cell} />
                        </TableCell>
                      ))}
                    </TableRow>
                    {expanded && renderSubComponent && (
                      <TableRow className="bg-[var(--background)]/70 hover:bg-[var(--background)]/70">
                        <TableCell colSpan={colSpan} className="p-0 text-left">
                          {renderSubComponent(row.original)}
                        </TableCell>
                      </TableRow>
                    )}
                  </React.Fragment>
                );
              })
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

        {paginationNode}
      </div>
    </>
  );
}
