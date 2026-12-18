"use client";

import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ColumnVisibilityPopover } from "@/components/ui/data-table/table-primitives";
import { Filter, RotateCcw, Search, X } from "lucide-react";

interface PolicyCompanyFilterBarProps {
  searchInput: string;
  onSearchChange: (val: string) => void;
  onClearSearch: () => void;
  activeDrawerCount: number;
  onOpenFilterDrawer: () => void;
  onResetFilters: () => void;
  hasActiveFilters: boolean;
  activeFilterSummary: string[];
  columns: { id: string; label: string }[];
  getColumn: (
    id: string
  ) =>
    | { getIsVisible: () => boolean; toggleVisibility: (v: boolean) => void }
    | undefined;
}

export function PolicyCompanyFilterBar({
  searchInput,
  onSearchChange,
  onClearSearch,
  activeDrawerCount,
  onOpenFilterDrawer,
  onResetFilters,
  hasActiveFilters,
  activeFilterSummary,
  columns,
  getColumn,
}: PolicyCompanyFilterBarProps) {
  return (
    <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-2xs">
      <CardContent className="p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex-1 max-w-md">
            <Input
              type="text"
              value={searchInput}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search policy #, proposal #, customer name, or mobile..."
              leftIcon={
                <Search className="h-4 w-4 text-[var(--text-muted)]" />
              }
              rightIcon={
                searchInput ? (
                  <button
                    type="button"
                    onClick={onClearSearch}
                    className="p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    aria-label="Clear policy search"
                  >
                    <X className="h-4 w-4" />
                  </button>
                ) : null
              }
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onOpenFilterDrawer}
              className="gap-1.5"
            >
              <Filter className="h-4 w-4 text-[var(--teal-dark)]" />
              <span>Filters</span>
              {activeDrawerCount > 0 && (
                <span className="ml-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--teal)] px-1.5 text-[10px] font-bold text-white">
                  {activeDrawerCount}
                </span>
              )}
            </Button>

            <div className="hidden md:block">
              <ColumnVisibilityPopover
                columns={columns}
                getColumn={getColumn}
                title="Visible Policy Columns"
              />
            </div>

            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onResetFilters}
                className="gap-1.5 text-[var(--error)] hover:bg-[var(--error)]/10 hover:text-[var(--error)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset All
              </Button>
            )}
          </div>
        </div>

        {activeFilterSummary.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--section-blue)] px-3.5 py-2 text-xs text-[var(--text-primary)] dark:bg-[var(--section-blue)]/80">
            <span>
              <strong className="font-semibold">Active Filters:</strong>{" "}
              {activeFilterSummary.join("  •  ")}
            </span>
            <button
              type="button"
              onClick={onResetFilters}
              className="font-semibold text-[var(--teal-dark)] hover:underline cursor-pointer"
            >
              Clear all
            </button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
