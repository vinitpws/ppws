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
  X,
} from "lucide-react";

interface PolicyCompanyFilterBarProps {
  searchInput: string;
  onSearchChange: (val: string) => void;
  onClearSearch: () => void;
  activeDrawerCount: number;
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
 * Keeps all filters inside PolicyFilterDrawer with no open filter section above the table.
 */
export function PolicyCompanyFilterBar({
  searchInput,
  onSearchChange,
  onClearSearch,
  activeDrawerCount,
  onOpenFilterDrawer,
  onResetFilters,
  hasActiveFilters,
  onExportExcel,
  onExportPdf,
  columns,
  getColumn,
}: PolicyCompanyFilterBarProps) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 px-3.5 py-2.5 sm:px-4 sm:py-3 bg-[var(--surface)]">
      <div className="w-full sm:flex-1 sm:max-w-sm">
        <Input
          type="text"
          value={searchInput}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search..."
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

      <div className="flex flex-nowrap items-center gap-1.5 sm:gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {hasActiveFilters && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onResetFilters}
            className="h-9 gap-1.5 text-[var(--error)] hover:bg-[var(--error)]/10 hover:text-[var(--error)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </Button>
        )}

        <Popover>
          <PopoverTrigger asChild>
            <Button type="button" variant="outline" size="sm" className="h-9 gap-1.5">
              <Download className="h-4 w-4 text-[var(--text-secondary)]" />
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
          className="relative h-9 gap-1.5 px-2.5"
        >
          <Filter className="h-4 w-4 text-[var(--teal-dark)]" />
          {activeDrawerCount > 0 && (
            <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--teal)] px-1 text-[10px] font-bold text-white">
              {activeDrawerCount}
            </span>
          )}
        </Button>
      </div>
    </div>
  );
}
