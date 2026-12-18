import React, { useMemo } from "react";
import { createColumnHelper, type PaginationState } from "@tanstack/react-table";
import { Map as MapIcon, Building2, Calendar, Pencil, Trash2, Search } from "lucide-react";
import { DataTable } from "@/components/ui/data-table/data-table";
import { type DataTableFeatures } from "@/components/ui/data-table/data-table-features";
import { Button } from "@/components/ui/button";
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
import type { City, State, Country } from "@/types/location";

const cityCol = createColumnHelper<DataTableFeatures, City>();

interface CitiesTabProps {
  data: City[];
  totalCount: number;
  totalPages: number;
  pagination: PaginationState;
  onPaginationChange: React.Dispatch<React.SetStateAction<PaginationState>>;
  search: string;
  onSearchChange: (search: string) => void;
  stateFilter: string;
  onStateFilterChange: (stateId: string) => void;
  states: State[];
  stateMap: Map<string, State>;
  countryMap: Map<string, Country>;
  isLoading: boolean;
  togglingId: string | null;
  onToggleStatus: (city: City, active: boolean) => Promise<void>;
  onEdit: (city: City) => void;
  onDelete: (city: City) => void;
}

export function CitiesTab({
  data,
  totalCount,
  totalPages,
  pagination,
  onPaginationChange,
  search,
  onSearchChange,
  stateFilter,
  onStateFilterChange,
  states,
  stateMap,
  countryMap,
  isLoading,
  togglingId,
  onToggleStatus,
  onEdit,
  onDelete,
}: CitiesTabProps) {
  const columns = useMemo(
    () =>
      cityCol.columns([
        cityCol.accessor("name", {
          header: "City",
          cell: ({ row }) => {
            const city = row.original;
            return (
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-600 shadow-xs dark:text-emerald-400">
                  <MapIcon className="h-5 w-5" />
                </div>
                <div className="flex min-w-0 flex-col">
                  <span className="text-sm font-semibold text-[var(--text-primary)]">
                    {city.name}
                  </span>
                  <IdCopyBadge id={city.id} />
                </div>
              </div>
            );
          },
        }),
        cityCol.accessor("state_id", {
          header: "State & Region",
          cell: ({ row }) => {
            const state =
              row.original.state || stateMap.get(row.original.state_id);
            const country = state ? countryMap.get(state.country_id) : null;
            return (
              <div className="flex flex-col text-xs">
                <div className="flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
                  <Building2 className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                  <span>{state?.name || "—"}</span>
                  {state?.code && (
                    <span className="font-mono text-[10px] text-[var(--text-muted)]">
                      ({state.code})
                    </span>
                  )}
                </div>
                {country && (
                  <span className="ml-5 text-[10px] text-[var(--text-muted)]">
                    {country.name}
                  </span>
                )}
              </div>
            );
          },
        }),
        cityCol.accessor((row) => row.is_active ?? row.isActive ?? true, {
          id: "status",
          header: "Status",
          cell: ({ row }) => {
            const city = row.original;
            const active = city.is_active ?? city.isActive ?? true;
            const isUpdating = togglingId === city.id;
            return (
              <StatusToggleCell
                isActive={active}
                isLoading={isUpdating}
                onToggle={(checked) => onToggleStatus(city, checked)}
                ariaLabel={`Toggle status for ${city.name}`}
              />
            );
          },
        }),
        cityCol.accessor("created_at", {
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
        cityCol.display({
          id: "actions",
          header: () => <div className="text-center font-semibold">Actions</div>,
          cell: ({ row }) => {
            const city = row.original;
            return (
              <div className="flex items-center justify-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 cursor-pointer text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)] hover:text-[var(--text-primary)]"
                  title="Edit city"
                  onClick={() => onEdit(city)}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 cursor-pointer text-red-500 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40"
                  title="Deactivate city"
                  onClick={() => onDelete(city)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            );
          },
        }),
      ]),
    [stateMap, countryMap, togglingId, onToggleStatus, onEdit, onDelete]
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
      emptyTitle="No cities found"
      emptyDescription="Add cities linked to states."
      toolbar={
        <div className="flex w-full flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-80">
            <Input
              placeholder="Search city name..."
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
                value={stateFilter}
                onValueChange={(val) => {
                  onStateFilterChange(val);
                  onPaginationChange((p) => ({ ...p, pageIndex: 0 }));
                }}
              >
                <SelectTrigger size="sm" aria-label="Filter by state">
                  <SelectValue placeholder="All States" />
                </SelectTrigger>
                <SelectContent className="max-h-56">
                  <SelectItem value="all">All States</SelectItem>
                  {states.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name} ({s.code})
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
