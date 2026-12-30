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
import type { MasterStatus, ProductItem } from "@/types/product-master";

export const PRODUCT_COLUMN_DEFS: {
  id: string;
  label: string;
  defaultVisible: boolean;
}[] = [
    { id: "sr_no", label: "Sr. No.", defaultVisible: true },
    { id: "product_name", label: "Product Name", defaultVisible: true },
    { id: "insurance_company_name", label: "Company Name", defaultVisible: true },
    {
      id: "product_category_name",
      label: "Product Category",
      defaultVisible: true,
    },
    { id: "status", label: "Status", defaultVisible: true },
    { id: "major_class", label: "Major Class", defaultVisible: false },
    { id: "contract_type", label: "Contract Type", defaultVisible: false },
    { id: "code", label: "Product Code", defaultVisible: false },
  ];

export const PRODUCT_INITIAL_VISIBILITY: Record<string, boolean> =
  PRODUCT_COLUMN_DEFS.reduce<Record<string, boolean>>((acc, col) => {
    acc[col.id] = col.defaultVisible;
    return acc;
  }, {});

export function getProductColumns({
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
  onStatusToggle: (product: ProductItem, nextStatus: MasterStatus) => void;
  onPreview: (product: ProductItem) => void;
  onEdit: (product: ProductItem) => void;
  onPrefetch: (uuid: string) => void;
}): ColumnDef<DataTableFeatures, ProductItem, any>[] {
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
      id: "product_name",
      accessorKey: "product_name",
      header: ({ column }) => (
        <SortableHeader
          label="PRODUCT NAME"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        />
      ),
      cell: ({ row }) => (
        <span className="block max-w-[155px] lg:max-w-[200px] mx-auto font-medium uppercase leading-snug text-[var(--text-primary)]">
          {row.original.product_name || "—"}
        </span>
      ),
    },
    {
      id: "insurance_company_name",
      accessorKey: "insurance_company_name",
      header: "COMPANY NAME",
      cell: ({ row }) => (
        <span className="block max-w-[165px] lg:max-w-[210px] mx-auto text-xs font-normal uppercase leading-snug text-[var(--text-primary)]">
          {row.original.insurance_company_name || "—"}
        </span>
      ),
    },
    {
      id: "product_category_name",
      accessorKey: "product_category_name",
      header: "PRODUCT CATEGORY",
      cell: ({ row }) => (
        <TagBadge tone="teal" className="uppercase">
          {row.original.product_category_name || "—"}
        </TagBadge>
      ),
    },
    {
      id: "status",
      accessorKey: "status",
      header: "STATUS",
      cell: ({ row }) => (
        <StatusToggleCell
          status={row.original.status}
          isBusy={pendingStatusId === row.original.uuid}
          onToggle={(next) => onStatusToggle(row.original, next)}
        />
      ),
    },
    {
      id: "major_class",
      accessorKey: "major_class",
      header: "Major Class",
      cell: ({ row }) => (
        <TagBadge tone="blue">{row.original.major_class || "—"}</TagBadge>
      ),
    },
    {
      id: "contract_type",
      accessorKey: "contract_type",
      header: "Contract Type",
      cell: ({ row }) => (
        <span className="text-xs text-[var(--text-body)]">
          {row.original.contract_type || "—"}
        </span>
      ),
    },
    {
      id: "code",
      accessorKey: "code",
      header: "Product Code",
      cell: ({ row }) => (
        <TagBadge tone="neutral">{row.original.code || "—"}</TagBadge>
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
