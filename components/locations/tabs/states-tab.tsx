import React, { useMemo } from "react";
import { createColumnHelper, type PaginationState } from "@tanstack/react-table";
import { Building2, Globe, Calendar, Pencil, Trash2, Search } from "lucide-react";
import { DataTable } from "@/components/ui/data-table/data-table";
import { type DataTableFeatures } from "@/components/ui/data-table/data-table-features";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { StatusToggleCell, IdCopyBadge } from "../";
import { formatDate } from "@/lib/formatters";
import type { State, Country } from "@/types/location";

const stateCol = createColumnHelper<DataTableFeatures, State>();

interface StatesTabProps {
  data: State[];
  totalCount: number;
  totalPages: number;
  pagination: PaginationState;
  onPaginationChange: React.Dispatch<React.SetStateAction<PaginationState>>;
  search: string;
  onSearchChange: (search: string) => void;
  countryFilter: string;
  onCountryFilterChange: (countryId: string) => void;
  countries: Country[];
  countryMap: Map<string, Country>;
  isLoading: boolean;
  togglingId: string | null;
  onToggleStatus: (state: State, active: boolean) => Promise<void>;
  onEdit: (state: State) => void;
  onDelete: (state: State) => void;
}

export function StatesTab({
  data,
  totalCount,
  totalPages,
  pagination,
  onPaginationChange,
  search,
  onSearchChange,
  countryFilter,
  onCountryFilterChange,
  countries,
  countryMap,
  isLoading,
  togglingId,
  onToggleStatus,
  onEdit,
  onDelete,
}: StatesTabProps) {
  const columns = useMemo(
    () =>
      stateCol.columns([
        stateCol.accessor("name", {
          header: "State & Code",
          cell: ({ row }) => {
            const state = row.original;
            return (
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo-500/20 bg-indigo-500/10 text-indigo-600 shadow-xs dark:text-indigo-400">
                  <Building2 className="h-5 w-5" />
                </div>
                <div className="flex min-w-0 flex-col">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[var(--text-primary)]">
                      {state.name}
                    </span>
                    <Badge
                      variant="outline"
                      className="h-4 border-indigo-500/20 bg-indigo-500/5 px-1.5 py-0 font-mono text-[10px] text-indigo-700 dark:text-indigo-400"
                    >
                      {state.code}
                    </Badge>
                  </div>
                  <IdCopyBadge id={state.id} />
                </div>
              </div>
            );
          },
        }),
        stateCol.accessor("country_id", {
          header: "Country Hierarchy",
          cell: ({ row }) => {
            const country =
              row.original.country || countryMap.get(row.original.country_id);
            return (
              <div className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                <Globe className="h-3.5 w-3.5 shrink-0 text-blue-500" />
                {country ? (
                  <span className="font-medium text-[var(--text-primary)]">
                    {country.name}
                    {country.code && (
                      <span className="ml-1 text-[var(--text-muted)]">
                        ({country.code})
                      </span>
                    )}
                  </span>
                ) : (
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    {row.original.country_id?.slice(0, 8)}...
                  </span>
                )}
              </div>
            );
          },
        }),
        stateCol.accessor((row) => row.is_active ?? row.isActive ?? true, {
          id: "status",
          header: "Status",
          cell: ({ row }) => {
            const state = row.original;
            const active = state.is_active ?? state.isActive ?? true;
            const isUpdating = togglingId === state.id;
            return (
              <StatusToggleCell
                isActive={active}
                isLoading={isUpdating}
                onToggle={(checked) => onToggleStatus(state, checked)}
                ariaLabel={`Toggle status for ${state.name}`}
              />
            );
          },
        }),
        stateCol.accessor("created_at", {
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
        stateCol.display({
          id: "actions",
          header: () => <div className="text-center font-semibold">Actions</div>,
          cell: ({ row }) => {
            const state = row.original;
            return (
              <div className="flex items-center justify-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 cursor-pointer text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)] hover:text-[var(--text-primary)]"
                  title="Edit state"
                  onClick={() => onEdit(state)}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 cursor-pointer text-red-500 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40"
                  title="Deactivate state"
                  onClick={() => onDelete(state)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            );
          },
        }),
      ]),
    [countryMap, togglingId, onToggleStatus, onEdit, onDelete]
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
      emptyTitle="No states found"
      emptyDescription="Add states linked to countries for geographic mapping."
      toolbar={
        <div className="flex w-full flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-80">
            <Input
              placeholder="Search state name or code..."
              value={search}
              onChange={(e) => {
                onSearchChange(e.target.value);
                onPaginationChange((p) => ({ ...p, pageIndex: 0 }));
              }}
              leftIcon={<Search className="h-4 w-4 text-[var(--text-muted)]" />}
              className="h-9 text-xs"
            />
          </div>
          <div className="flex items-center gap-2">
            <div className="w-52">
              <Select
                value={countryFilter}
                onValueChange={(val) => {
                  onCountryFilterChange(val);
                  onPaginationChange((p) => ({ ...p, pageIndex: 0 }));
                }}
              >
                <SelectTrigger size="sm" aria-label="Filter by country">
                  <SelectValue placeholder="All Countries" />
                </SelectTrigger>
                <SelectContent className="max-h-56">
                  <SelectItem value="all">All Countries</SelectItem>
                  {countries.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name} ({c.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      }
    />
  );
}
