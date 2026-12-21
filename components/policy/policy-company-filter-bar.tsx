"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ColumnVisibilityPopover } from "@/components/ui/data-table/table-primitives";
import {
  Download,
  FileSpreadsheet,
  Filter,
  Printer,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from "lucide-react";

interface PolicyCompanyFilterBarProps {
  searchInput: string;
  onSearchChange: (val: string) => void;
  onClearSearch: () => void;
  activeDrawerCount: number;
  activeFilterChips?: string[];
  onOpenFilterDrawer: () => void;
  onResetFilters: () => void;
  hasActiveFilters: boolean;
  onExportExcel: () => void;
  onExportPdf: () => void;
  columns: { id: string; label: string }[];
  getColumn: (
    id: string
  ) =>
    | { getIsVisible: () => boolean; toggleVisibility: (v: boolean) => void }
    | undefined;
}

/**
 * Compact table-integrated toolbar (Search + Export + Filter Drawer trigger + Columns).
 * Keeps all filters inside PolicyFilterDrawer with active filter summary chips when refined.
 */
export function PolicyCompanyFilterBar({
  searchInput,
  onSearchChange,
  onClearSearch,
  activeDrawerCount,
  activeFilterChips = [],
  onOpenFilterDrawer,
  onResetFilters,
  hasActiveFilters,
  onExportExcel,
  onExportPdf,
  columns,
  getColumn,
}: PolicyCompanyFilterBarProps) {
  return (
    <div className="bg-[var(--surface)] px-3 py-2.5 sm:px-4 sm:py-3 space-y-2.5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
        <div className="w-full sm:flex-1 sm:max-w-sm lg:max-w-md">
          <Input
            type="text"
            value={searchInput}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search policy #, holder, mobile, RM..."
            className="h-9"
            leftIcon={<Search className="h-4 w-4 text-[var(--text-muted)]" />}
            rightIcon={
              searchInput ? (
                <button
                  type="button"
                  onClick={onClearSearch}
                  className="p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null
            }
          />
          {searchInput.trim().length > 0 && searchInput.trim().length < 3 && (
            <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
              Type at least 3 characters to search.
            </p>
          )}
        </div>

        <div className="flex flex-nowrap items-center justify-between sm:justify-end gap-1.5 sm:gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onResetFilters}
              className="h-9 px-2.5 gap-1.5 text-xs text-[var(--error)] hover:bg-[var(--error)]/10 hover:text-[var(--error)] shrink-0 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </Button>
          )}

          <div className="flex items-center gap-1.5 sm:gap-2 ml-auto sm:ml-0 shrink-0">
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9 px-2.5 sm:px-3 gap-1.5 text-xs whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[var(--text-secondary)]" />
                  <span>Export</span>
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-44 p-1.5">
                <button
                  type="button"
                  onClick={onExportExcel}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--section-teal)] hover:text-[var(--teal-dark)] cursor-pointer"
                >
                  <FileSpreadsheet className="h-3.5 w-3.5 text-[var(--teal)]" />
                  Export Excel
                </button>
                <button
                  type="button"
                  onClick={onExportPdf}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--section-blue)] hover:text-[var(--primary)] cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5 text-[var(--primary)]" />
                  Export PDF
                </button>
              </PopoverContent>
            </Popover>

            <div className="hidden md:block">
              <ColumnVisibilityPopover
                columns={columns}
                getColumn={getColumn}
                title="Visible Policy Columns"
              />
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onOpenFilterDrawer}
              aria-label="Open filters drawer"
              title="Filter Policies"
              className="relative h-9 gap-1.5 px-2.5 sm:px-3 text-xs whitespace-nowrap"
            >
              <Filter className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[var(--teal-dark)]" />
              <span>Filters</span>
              {activeDrawerCount > 0 && (
                <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--teal)] px-1 text-[10px] font-bold text-white">
                  {activeDrawerCount}
                </span>
              )}
            </Button>
          </div>
        </div>
      </div>

      {activeFilterChips.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--section-blue)]/75 px-2.5 py-1.5 text-xs text-[var(--text-primary)]">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--primary)] mr-0.5 shrink-0">
              <Sparkles className="h-3 w-3" />
              Filters:
            </span>
            {activeFilterChips.map((chip) => (
              <span
                key={chip}
                className="inline-flex items-center rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-primary)] max-w-full truncate"
              >
                {chip}
              </span>
            ))}
          </div>
          <button
            type="button"
            onClick={onResetFilters}
            className="text-[11px] font-semibold text-[var(--teal-dark)] hover:underline cursor-pointer shrink-0"
          >
            Clear all
          </button>
        </div>
      )}
    </div>
  );
}
