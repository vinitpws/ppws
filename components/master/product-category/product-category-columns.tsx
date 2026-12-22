"use client";

import React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import type { DataTableFeatures } from "@/components/ui/data-table/data-table-features";
import {
  SortableHeader,
  StatusToggleCell,
  TableActionButtons,
  TagBadge,
} from "@/components/ui/data-table/table-primitives";
import { formatDate } from "@/lib/formatters/date";
import type { MasterStatus, ProductCategoryItem } from "@/types/product-master";

export const PRODUCT_CATEGORY_COLUMN_DEFS: {
  id: string;
  label: string;
  defaultVisible: boolean;
}[] = [
    { id: "sr_no", label: "Sr. No.", defaultVisible: true },
    {
      id: "product_category_name",
      label: "Product Category Name",
      defaultVisible: true,
    },
    { id: "status", label: "Status", defaultVisible: true },
    { id: "created_at", label: "Created At", defaultVisible: false },
  ];

export const PRODUCT_CATEGORY_INITIAL_VISIBILITY: Record<string, boolean> =
  PRODUCT_CATEGORY_COLUMN_DEFS.reduce<Record<string, boolean>>((acc, col) => {
    acc[col.id] = col.defaultVisible;
    return acc;
  }, {});

export function getProductCategoryColumns({
  pageIndex = 0,
  pageSize = 10,
  pendingStatusId,
  onStatusToggle,
  onPreview,
  onEdit,
  onPrefetch,
}: {
  pageIndex?: number;
  pageSize?: number;
  pendingStatusId: string | null;
  onStatusToggle: (
    category: ProductCategoryItem,
    nextStatus: MasterStatus
  ) => void;
  onPreview: (category: ProductCategoryItem) => void;
  onEdit: (category: ProductCategoryItem) => void;
  onPrefetch: (uuid: string) => void;
}): ColumnDef<DataTableFeatures, ProductCategoryItem, any>[] {
  return [
    {
      id: "sr_no",
      header: "Sr. No.",
      cell: ({ row }) => (
        <span className="inline-block min-w-[32px] text-xs font-medium text-[var(--text-secondary)] tabular-nums">
          {pageIndex * pageSize + row.index + 1}
        </span>
      ),
    },
    {
      id: "product_category_name",
      accessorKey: "product_category_name",
      header: ({ column }) => (
        <SortableHeader
          label="PRODUCT CATEGORY NAME"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        />
      ),
      cell: ({ row }) => (
        <span className="font-medium uppercase text-[var(--text-primary)]">
          {row.original.product_category_name || "—"}
        </span>
      ),
    },
    {
      id: "status",
      accessorKey: "status",
      header: "STATUS",
      cell: ({ row }) => (
        <div className="flex items-center justify-center gap-2.5">
          <TagBadge
            tone={row.original.status === "ACTIVE" ? "success" : "error"}
            dot
          >
            {row.original.status}
          </TagBadge>
          <StatusToggleCell
            status={row.original.status}
            isBusy={pendingStatusId === row.original.uuid}
            onToggle={(next) => onStatusToggle(row.original, next)}
          />
        </div>
      ),
    },
    {
      id: "created_at",
      accessorKey: "created_at",
      header: "CREATED AT",
      cell: ({ row }) => (
        <span className="text-xs text-[var(--text-secondary)] whitespace-nowrap">
          {formatDate(row.original.created_at, "short")}
        </span>
      ),
    },
    {
      id: "actions",
      header: () => <span className="block text-center">Actions</span>,
      cell: ({ row }) => (
        <TableActionButtons
          onPreview={() => onPreview(row.original)}
          onEdit={() => onEdit(row.original)}
          onEditHover={() => onPrefetch(row.original.uuid)}
        />
      ),
    },
  ];
}
