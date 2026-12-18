import React, { useMemo } from "react";
import { createColumnHelper, type PaginationState } from "@tanstack/react-table";
import { Hash, Map as MapIcon, Calendar, Pencil, Trash2, Search } from "lucide-react";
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
import type { Pincode, City, State } from "@/types/location";

const pincodeCol = createColumnHelper<DataTableFeatures, Pincode>();

interface PincodesTabProps {
  data: Pincode[];
  totalCount: number;
  totalPages: number;
  pagination: PaginationState;
  onPaginationChange: React.Dispatch<React.SetStateAction<PaginationState>>;
  search: string;
  onSearchChange: (search: string) => void;
  cityFilter: string;
  onCityFilterChange: (cityId: string) => void;
  cities: City[];
  cityMap: Map<string, City>;
  stateMap: Map<string, State>;
  isLoading: boolean;
  togglingId: string | null;
  onToggleStatus: (pincode: Pincode, active: boolean) => Promise<void>;
  onEdit: (pincode: Pincode) => void;
  onDelete: (pincode: Pincode) => void;
}

export function PincodesTab({
  data,
  totalCount,
  totalPages,
  pagination,
  onPaginationChange,
  search,
  onSearchChange,
  cityFilter,
  onCityFilterChange,
  cities,
  cityMap,
  stateMap,
  isLoading,
  togglingId,
  onToggleStatus,
  onEdit,
  onDelete,
}: PincodesTabProps) {
  const columns = useMemo(
    () =>
      pincodeCol.columns([
        pincodeCol.accessor("code", {
          header: "Pincode / Postal Code",
          cell: ({ row }) => {
            const pin = row.original;
            return (
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-500/20 bg-amber-500/10 text-amber-600 shadow-xs dark:text-amber-400">
                  <Hash className="h-5 w-5" />
                </div>
                <div className="flex min-w-0 flex-col">
                  <span className="font-mono text-sm font-bold tracking-wider text-[var(--text-primary)]">
                    {pin.code}
                  </span>
                  <IdCopyBadge id={pin.id} />
                </div>
              </div>
            );
          },
        }),
        pincodeCol.accessor("city_id", {
          header: "City & State Hierarchy",
          cell: ({ row }) => {
            const city =
              row.original.city || cityMap.get(row.original.city_id);
            const state = city ? stateMap.get(city.state_id) : null;
            return (
              <div className="flex flex-col text-xs">
                <div className="flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
                  <MapIcon className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  <span>{city?.name || "—"}</span>
                </div>
                {state && (
                  <span className="ml-5 text-[10px] text-[var(--text-muted)]">
                    {state.name} ({state.code})
                  </span>
                )}
              </div>
            );
          },
        }),
        pincodeCol.accessor((row) => row.is_active ?? row.isActive ?? true, {
          id: "status",
          header: "Status",
          cell: ({ row }) => {
            const pincode = row.original;
            const active = pincode.is_active ?? pincode.isActive ?? true;
            const isUpdating = togglingId === pincode.id;
            return (
              <StatusToggleCell
                isActive={active}
                isLoading={isUpdating}
                onToggle={(checked) => onToggleStatus(pincode, checked)}
                ariaLabel={`Toggle status for ${pincode.code}`}
              />
            );
          },
        }),
        pincodeCol.accessor("created_at", {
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
        pincodeCol.display({
          id: "actions",
          header: () => <div className="text-center font-semibold">Actions</div>,
          cell: ({ row }) => {
            const pincode = row.original;
            return (
              <div className="flex items-center justify-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 cursor-pointer text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)] hover:text-[var(--text-primary)]"
                  title="Edit pincode"
                  onClick={() => onEdit(pincode)}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 cursor-pointer text-red-500 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40"
                  title="Deactivate pincode"
                  onClick={() => onDelete(pincode)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            );
          },
        }),
      ]),
    [cityMap, stateMap, togglingId, onToggleStatus, onEdit, onDelete]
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
      emptyTitle="No pincodes found"
      emptyDescription="Add pincodes for city-level postal mapping."
      toolbar={
        <div className="flex w-full flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-80">
            <Input
              placeholder="Search pincode (e.g. 380001)..."
              value={search}
              onChange={(e) => {
                onSearchChange(e.target.value);
                onPaginationChange((p) => ({ ...p, pageIndex: 0 }));
              }}
              leftIcon={<Search className="h-4 w-4 text-[var(--text-muted)]" />}
              className="h-9 font-mono text-xs"
            />
          </div>
          <div className="flex items-center gap-2">
            <div className="w-52">
              <Select
                value={cityFilter}
                onValueChange={(val) => {
                  onCityFilterChange(val);
                  onPaginationChange((p) => ({ ...p, pageIndex: 0 }));
                }}
              >
                <SelectTrigger size="sm" aria-label="Filter by city">
                  <SelectValue placeholder="All Cities" />
                </SelectTrigger>
                <SelectContent className="max-h-56">
                  <SelectItem value="all">All Cities</SelectItem>
                  {cities.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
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
