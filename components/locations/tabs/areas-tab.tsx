import React, { useMemo } from "react";
import { createColumnHelper, type PaginationState } from "@tanstack/react-table";
import {
  Navigation,
  Map as MapIcon,
  Hash,
  Calendar,
  Compass,
  Eye,
  Pencil,
  Trash2,
  Search,
} from "lucide-react";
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
import { StatusToggleCell, IdCopyBadge, CoordinatesBadge } from "../";
import { formatDate } from "@/lib/formatters";
import type { Area, City, Pincode } from "@/types/location";

const areaCol = createColumnHelper<DataTableFeatures, Area>();

interface AreasTabProps {
  data: Area[];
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
  pincodeMap: Map<string, Pincode>;
  isLoading: boolean;
  togglingId: string | null;
  onToggleStatus: (area: Area, active: boolean) => Promise<void>;
  onResolveStore: (area: Area) => void;
  onInspect: (area: Area) => void;
  onEdit: (area: Area) => void;
  onDelete: (area: Area) => void;
}

export function AreasTab({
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
  pincodeMap,
  isLoading,
  togglingId,
  onToggleStatus,
  onResolveStore,
  onInspect,
  onEdit,
  onDelete,
}: AreasTabProps) {
  const columns = useMemo(
    () =>
      areaCol.columns([
        areaCol.accessor("name", {
          header: "Area & Slug",
          cell: ({ row }) => {
            const area = row.original;
            return (
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-violet-500/20 bg-violet-500/10 text-violet-600 shadow-xs dark:text-violet-400">
                  <Navigation className="h-5 w-5" />
                </div>
                <div className="flex min-w-0 flex-col">
                  <span className="truncate text-sm font-semibold text-[var(--text-primary)]">
                    {area.name}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-[var(--surface-secondary)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                      /{area.slug}
                    </span>
                    <IdCopyBadge id={area.id} />
                  </div>
                </div>
              </div>
            );
          },
        }),
        areaCol.accessor("city_id", {
          header: "Location Mapping",
          cell: ({ row }) => {
            const city =
              row.original.city || cityMap.get(row.original.city_id);
            const pincode =
              row.original.pincode || pincodeMap.get(row.original.pincode_id);
            return (
              <div className="flex flex-col gap-1 text-xs">
                <div className="flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
                  <MapIcon className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                  <span>{city?.name || "—"}</span>
                </div>
                {pincode && (
                  <div className="ml-5 flex items-center gap-1 font-mono text-[11px] text-[var(--text-muted)]">
                    <Hash className="h-3 w-3 shrink-0 text-amber-500" />
                    <span>{pincode.code}</span>
                  </div>
                )}
              </div>
            );
          },
        }),
        areaCol.accessor("latitude", {
          header: "Coordinates (GPS)",
          cell: ({ row }) => (
            <CoordinatesBadge
              latitude={row.original.latitude}
              longitude={row.original.longitude}
            />
          ),
        }),
        areaCol.accessor((row) => row.is_active ?? row.isActive ?? true, {
          id: "status",
          header: "Status",
          cell: ({ row }) => {
            const area = row.original;
            const active = area.is_active ?? area.isActive ?? true;
            const isUpdating = togglingId === area.id;
            return (
              <StatusToggleCell
                isActive={active}
                isLoading={isUpdating}
                onToggle={(checked) => onToggleStatus(area, checked)}
                ariaLabel={`Toggle status for ${area.name}`}
              />
            );
          },
        }),
        areaCol.accessor("created_at", {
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
        areaCol.display({
          id: "actions",
          header: () => <div className="text-center font-semibold">Actions</div>,
          cell: ({ row }) => {
            const area = row.original;
            return (
              <div className="flex items-center justify-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 cursor-pointer text-cyan-600 hover:bg-cyan-50 hover:text-cyan-700 dark:hover:bg-cyan-950/40"
                  title="Resolve Store Fulfillment"
                  onClick={() => onResolveStore(area)}
                >
                  <Compass className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 cursor-pointer text-indigo-600 hover:bg-indigo-50 hover:text-indigo-700 dark:hover:bg-indigo-950/40"
                  title="Inspect Area (GET by ID & Slug)"
                  onClick={() => onInspect(area)}
                >
                  <Eye className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 cursor-pointer text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)] hover:text-[var(--text-primary)]"
                  title="Edit area"
                  onClick={() => onEdit(area)}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 cursor-pointer text-red-500 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40"
                  title="Deactivate area"
                  onClick={() => onDelete(area)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            );
          },
        }),
      ]),
    [
      cityMap,
      pincodeMap,
      togglingId,
      onToggleStatus,
      onResolveStore,
      onInspect,
      onEdit,
      onDelete,
    ]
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
      emptyTitle="No areas found"
      emptyDescription="Add areas to define delivery boundary regions."
      toolbar={
        <div className="flex w-full flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-80">
            <Input
              placeholder="Search area name or slug..."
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
