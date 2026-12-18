import React, { useMemo } from "react";
import { createColumnHelper, type PaginationState } from "@tanstack/react-table";
import { Globe, Phone, Calendar, Pencil, Trash2, Search } from "lucide-react";
import { DataTable } from "@/components/ui/data-table/data-table";
import { type DataTableFeatures } from "@/components/ui/data-table/data-table-features";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { StatusToggleCell, IdCopyBadge } from "../";
import { formatDate } from "@/lib/formatters";
import type { Country } from "@/types/location";

const countryCol = createColumnHelper<DataTableFeatures, Country>();

interface CountriesTabProps {
  data: Country[];
  totalCount: number;
  totalPages: number;
  pagination: PaginationState;
  onPaginationChange: React.Dispatch<React.SetStateAction<PaginationState>>;
  search: string;
  onSearchChange: (search: string) => void;
  isLoading: boolean;
  togglingId: string | null;
  onToggleStatus: (country: Country, active: boolean) => Promise<void>;
  onEdit: (country: Country) => void;
  onDelete: (country: Country) => void;
}

export function CountriesTab({
  data,
  totalCount,
  totalPages,
  pagination,
  onPaginationChange,
  search,
  onSearchChange,
  isLoading,
  togglingId,
  onToggleStatus,
  onEdit,
  onDelete,
}: CountriesTabProps) {
  const columns = useMemo(
    () =>
      countryCol.columns([
        countryCol.accessor("name", {
          header: "Country & Code",
          cell: ({ row }) => {
            const country = row.original;
            return (
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10 text-blue-600 shadow-xs dark:text-blue-400">
                  <Globe className="h-5 w-5" />
                </div>
                <div className="flex min-w-0 flex-col">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[var(--text-primary)]">
                      {country.name}
                    </span>
                    <Badge
                      variant="outline"
                      className="h-4 border-blue-500/20 bg-blue-500/5 px-1.5 py-0 font-mono text-[10px] text-blue-700 dark:text-blue-400"
                    >
                      {country.code}
                    </Badge>
                  </div>
                  <IdCopyBadge id={country.id} />
                </div>
              </div>
            );
          },
        }),
        countryCol.accessor("dial_code", {
          header: "Dial Code",
          cell: ({ row }) => {
            const dial = row.original.dial_code;
            return dial ? (
              <div className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface-secondary)] px-2.5 py-1 font-mono text-xs font-medium text-[var(--text-primary)]">
                <Phone className="h-3 w-3 text-blue-500" />
                <span>{dial}</span>
              </div>
            ) : (
              <span className="text-xs text-[var(--text-muted)] italic">—</span>
            );
          },
        }),
        countryCol.accessor((row) => row.is_active ?? row.isActive ?? true, {
          id: "status",
          header: "Status",
          cell: ({ row }) => {
            const country = row.original;
            const active = country.is_active ?? country.isActive ?? true;
            const isUpdating = togglingId === country.id;
            return (
              <StatusToggleCell
                isActive={active}
                isLoading={isUpdating}
                onToggle={(checked) => onToggleStatus(country, checked)}
                ariaLabel={`Toggle status for ${country.name}`}
              />
            );
          },
        }),
        countryCol.accessor("created_at", {
          header: "Timeline",
          cell: ({ row }) => (
            <div className="flex flex-col text-xs whitespace-nowrap text-[var(--text-secondary)]">
              <span className="flex items-center gap-1">
                <Calendar className="h-3 w-3 text-[var(--text-muted)]" />
                {formatDate(row.original.created_at, "short")}
              </span>
              <span className="text-[10px] text-[var(--text-muted)]">
                Updated {formatDate(row.original.updated_at, "short")}
              </span>
            </div>
          ),
        }),
        countryCol.display({
          id: "actions",
          header: () => <div className="text-center font-semibold">Actions</div>,
          cell: ({ row }) => {
            const country = row.original;
            return (
              <div className="flex items-center justify-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 cursor-pointer text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)] hover:text-[var(--text-primary)]"
                  title="Edit country"
                  onClick={() => onEdit(country)}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 cursor-pointer text-red-500 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40"
                  title="Deactivate country"
                  onClick={() => onDelete(country)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            );
          },
        }),
      ]),
    [togglingId, onToggleStatus, onEdit, onDelete]
  );

  return (
    <DataTable
      columns={columns}
      data={data}
      manualPagination
      rowCount={totalCount}
      pageCount={totalPages}
      pagination={pagination}
      onPaginationChange={onPaginationChange}
      isLoading={isLoading}
      emptyTitle="No countries found"
      emptyDescription="Add your first country to begin geographic setup."
      toolbar={
        <div className="relative w-full sm:w-80">
          <Input
            placeholder="Search country by name or code..."
            value={search}
            onChange={(e) => {
              onSearchChange(e.target.value);
              onPaginationChange((p) => ({ ...p, pageIndex: 0 }));
            }}
            leftIcon={<Search className="h-4 w-4 text-[var(--text-muted)]" />}
            className="h-9 text-xs"
          />
        </div>
      }
    />
  );
}
