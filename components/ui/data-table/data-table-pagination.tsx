"use client";

import React from "react";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";

interface DataTablePaginationProps {
  pageIndex: number; // 0-based
  pageSize: number;
  pageCount: number;
  totalItems?: number;
  canPreviousPage: boolean;
  canNextPage: boolean;
  onPageChange: (newPageIndex: number) => void;
  onPageSizeChange?: (newPageSize: number) => void;
  pageSizeOptions?: number[];
  isLoading?: boolean;
}

export function DataTablePagination({
  pageIndex,
  pageSize,
  pageCount,
  totalItems,
  canPreviousPage,
  canNextPage,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 20, 50, 100, 250, 450, 500],
  isLoading = false,
}: DataTablePaginationProps) {
  const currentPage = pageIndex + 1;
  const safePageCount = Math.max(pageCount, 1);

  const normalizedOptions = React.useMemo(() => {
    const set = new Set<number>(pageSizeOptions);
    if (pageSize > 0) set.add(pageSize);
    return Array.from(set).sort((a, b) => a - b);
  }, [pageSizeOptions, pageSize]);

  const startRecord =
    totalItems !== undefined
      ? totalItems === 0
        ? 0
        : pageIndex * pageSize + 1
      : null;

  const endRecord =
    totalItems !== undefined
      ? Math.min((pageIndex + 1) * pageSize, totalItems)
      : null;

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 sm:gap-4 px-3.5 py-2.5 sm:px-4 sm:py-3 border-t border-[var(--border)] bg-[var(--surface-secondary)]/60 font-[family-name:var(--font-poppins)] text-xs">
      {/* Left: Summary Count */}
      <div className="text-[var(--text-secondary)] font-medium text-center sm:text-left">
        {totalItems !== undefined ? (
          <span>
            Showing{" "}
            <span className="font-semibold text-[var(--text-primary)]">
              {startRecord}
            </span>{" "}
            to{" "}
            <span className="font-semibold text-[var(--text-primary)]">
              {endRecord}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-[var(--text-primary)]">
              {totalItems}
            </span>{" "}
            records
          </span>
        ) : (
          <span>
            Page{" "}
            <span className="font-semibold text-[var(--text-primary)]">
              {currentPage}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-[var(--text-primary)]">
              {safePageCount}
            </span>
          </span>
        )}
      </div>

      {/* Right: Page Size Selector & Controls */}
      <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-5">
        {onPageSizeChange && (
          <div className="flex items-center gap-2">
            <span className="text-[var(--text-secondary)] whitespace-nowrap hidden sm:inline">
              Rows per page
            </span>
            <Select
              value={String(pageSize)}
              onValueChange={(val) => onPageSizeChange(Number(val))}
            >
              <SelectTrigger
                size="sm"
                aria-label="Rows per page"
                disabled={isLoading}
                className="h-8 w-[4.75rem] px-2.5 text-xs rounded-md"
              >
                <SelectValue placeholder={String(pageSize)} />
              </SelectTrigger>
              <SelectContent align="end" className="min-w-[5rem] w-auto">
                {normalizedOptions.map((size) => (
                  <SelectItem key={size} value={String(size)}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <div className="flex items-center gap-1.5">
          <span className="text-[var(--text-secondary)] mr-1">
            Page {currentPage} of {safePageCount}
          </span>

          {/* First Page */}
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8 cursor-pointer rounded-md border-[var(--border)]"
            onClick={() => onPageChange(0)}
            disabled={!canPreviousPage || isLoading}
            title="First page"
          >
            <ChevronsLeft className="h-4 w-4" />
          </Button>

          {/* Previous Page */}
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8 cursor-pointer rounded-md border-[var(--border)]"
            onClick={() => onPageChange(pageIndex - 1)}
            disabled={!canPreviousPage || isLoading}
            title="Previous page"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>

          {/* Next Page */}
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8 cursor-pointer rounded-md border-[var(--border)]"
            onClick={() => onPageChange(pageIndex + 1)}
            disabled={!canNextPage || isLoading}
            title="Next page"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>

          {/* Last Page */}
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8 cursor-pointer rounded-md border-[var(--border)]"
            onClick={() => onPageChange(safePageCount - 1)}
            disabled={!canNextPage || isLoading}
            title="Last page"
          >
            <ChevronsRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
