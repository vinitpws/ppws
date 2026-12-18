import React, { useMemo } from "react";
import { createColumnHelper, type PaginationState } from "@tanstack/react-table";
import { Layers, Navigation, Calendar, Pencil, Trash2, Search } from "lucide-react";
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
import type { ServiceArea, Area, City } from "@/types/location";

const serviceAreaCol = createColumnHelper<DataTableFeatures, ServiceArea>();

interface ServiceAreasTabProps {
  data: ServiceArea[];
  totalCount: number;
  totalPages: number;
  pagination: PaginationState;
  onPaginationChange: React.Dispatch<React.SetStateAction<PaginationState>>;
  search: string;
  onSearchChange: (search: string) => void;
  areaFilter: string;
  onAreaFilterChange: (areaId: string) => void;
  areas: Area[];
  areaMap: Map<string, Area>;
  cityMap: Map<string, City>;
  isLoading: boolean;
  togglingId: string | null;
  onToggleStatus: (sa: ServiceArea, active: boolean) => Promise<void>;
  onEdit: (sa: ServiceArea) => void;
  onDelete: (sa: ServiceArea) => void;
}

export function ServiceAreasTab({
  data,
  totalCount,
  totalPages,
  pagination,
  onPaginationChange,
  search,
  onSearchChange,
  areaFilter,
  onAreaFilterChange,
  areas,
  areaMap,
  cityMap,
  isLoading,
  togglingId,
  onToggleStatus,
  onEdit,
  onDelete,
}: ServiceAreasTabProps) {
  const columns = useMemo(
    () =>
      serviceAreaCol.columns([
        serviceAreaCol.accessor("name", {
          header: "Service Zone",
          cell: ({ row }) => {
            const sa = row.original;
            return (
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-500/20 bg-rose-500/10 text-rose-600 shadow-xs dark:text-rose-400">
                  <Layers className="h-5 w-5" />
                </div>
                <div className="flex min-w-0 flex-col">
                  <span className="text-sm font-semibold text-[var(--text-primary)]">
                    {sa.name}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-medium text-[var(--text-muted)]">
                      Fulfillment Zone
                    </span>
                    <IdCopyBadge id={sa.id} />
                  </div>
                </div>
              </div>
            );
          },
        }),
        serviceAreaCol.accessor("area_id", {
          header: "Parent Area & Coverage",
          cell: ({ row }) => {
            const area =
              row.original.area || areaMap.get(row.original.area_id);
            const city = area ? cityMap.get(area.city_id) : null;
            return (
              <div className="flex flex-col text-xs">
                <div className="flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
                  <Navigation className="h-3.5 w-3.5 shrink-0 text-violet-500" />
                  <span>{area?.name || "—"}</span>
                </div>
                {city && (
                  <span className="ml-5 text-[10px] text-[var(--text-muted)]">
                    {city.name}
                  </span>
                )}
              </div>
            );
          },
        }),
        serviceAreaCol.accessor(
          (row) => row.is_active ?? row.isActive ?? true,
          {
            id: "status",
            header: "Status",
            cell: ({ row }) => {
              const sa = row.original;
              const active = sa.is_active ?? sa.isActive ?? true;
              const isUpdating = togglingId === sa.id;
              return (
                <StatusToggleCell
                  isActive={active}
                  isLoading={isUpdating}
                  onToggle={(checked) => onToggleStatus(sa, checked)}
                  ariaLabel={`Toggle status for ${sa.name}`}
                />
              );
            },
          }
        ),
        serviceAreaCol.accessor("created_at", {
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
        serviceAreaCol.display({
          id: "actions",
          header: () => <div className="text-center font-semibold">Actions</div>,
          cell: ({ row }) => {
            const sa = row.original;
            return (
              <div className="flex items-center justify-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 cursor-pointer text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)] hover:text-[var(--text-primary)]"
                  title="Edit service area"
                  onClick={() => onEdit(sa)}
                >
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 cursor-pointer text-red-500 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40"
                  title="Deactivate service area"
                  onClick={() => onDelete(sa)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            );
          },
        }),
      ]),
    [areaMap, cityMap, togglingId, onToggleStatus, onEdit, onDelete]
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
      emptyTitle="No service areas found"
      emptyDescription="Add service areas mapped to geographic areas for store fulfillment."
      toolbar={
        <div className="flex w-full flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-80">
            <Input
              placeholder="Search service areas..."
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
                value={areaFilter}
                onValueChange={(val) => {
                  onAreaFilterChange(val);
                  onPaginationChange((p) => ({ ...p, pageIndex: 0 }));
                }}
              >
                <SelectTrigger size="sm" aria-label="Filter by area">
                  <SelectValue placeholder="All Areas" />
                </SelectTrigger>
                <SelectContent className="max-h-56">
                  <SelectItem value="all">All Areas</SelectItem>
                  {areas.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.name}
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
