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
import type { MasterStatus, SubProductItem } from "@/types/product-master";

export const SUB_PRODUCT_COLUMN_DEFS: {
  id: string;
  label: string;
  defaultVisible: boolean;
}[] = [
    { id: "sr_no", label: "Sr. No.", defaultVisible: true },
    { id: "sub_product_name", label: "Sub Product", defaultVisible: true },
    { id: "product_name", label: "Product Name", defaultVisible: true },
    { id: "insurance_company_name", label: "Company Name", defaultVisible: true },
    { id: "status", label: "Status", defaultVisible: true },
    { id: "uuid", label: "UUID", defaultVisible: false },
    { id: "id", label: "ID", defaultVisible: false },
    { id: "product_uuid", label: "Product UUID", defaultVisible: false },
    { id: "product_id", label: "Product ID", defaultVisible: false },
    { id: "copayment", label: "Copayment %", defaultVisible: false },
    { id: "is_copayment", label: "Is Copayment", defaultVisible: false },
    { id: "copayment_exist", label: "Copayment Exist", defaultVisible: false },
    { id: "new_irda", label: "New IRDA", defaultVisible: false },
    { id: "renewal_irda", label: "Renewal IRDA", defaultVisible: false },
    { id: "new_orc", label: "New ORC", defaultVisible: false },
    { id: "renewal_orc", label: "Renewal ORC", defaultVisible: false },
    { id: "new_payable", label: "New Payable", defaultVisible: false },
    { id: "renewal_payable", label: "Renewal Payable", defaultVisible: false },
    { id: "rollover_irda", label: "Rollover IRDA", defaultVisible: false },
    { id: "rollover_orc", label: "Rollover ORC", defaultVisible: false },
    { id: "rollover_payable", label: "Rollover Payable", defaultVisible: false },
    { id: "pre_hospital", label: "Pre Hospital", defaultVisible: false },
    { id: "post_hospital", label: "Post Hospital", defaultVisible: false },
    {
      id: "child_seperation_age",
      label: "Child Separation Age",
      defaultVisible: false,
    },
    { id: "min_age", label: "Min Age", defaultVisible: false },
    { id: "max_age", label: "Max Age", defaultVisible: false },
    { id: "rider_name", label: "Rider Name", defaultVisible: false },
    { id: "sum_insured", label: "Sum Insured", defaultVisible: false },
    { id: "year", label: "Year", defaultVisible: false },
    { id: "toggle", label: "Toggle", defaultVisible: false },
    { id: "admin_id", label: "Admin ID", defaultVisible: false },
    { id: "admin_user", label: "Admin User", defaultVisible: false },
    { id: "admin_state", label: "Admin State", defaultVisible: false },
    { id: "admin_time", label: "Admin Time", defaultVisible: false },
  ];

export const SUB_PRODUCT_INITIAL_VISIBILITY: Record<string, boolean> =
  SUB_PRODUCT_COLUMN_DEFS.reduce<Record<string, boolean>>((acc, col) => {
    acc[col.id] = col.defaultVisible;
    return acc;
  }, {});

function textCol(
  id: string,
  header: string
): ColumnDef<DataTableFeatures, SubProductItem, any> {
  return {
    id,
    accessorKey: id as keyof SubProductItem,
    header,
    cell: ({ row }) => {
      const val = (row.original as Record<string, any>)[id];
      return (
        <span className="text-xs text-[var(--text-body)]">
          {val !== undefined && val !== null && val !== "" ? String(val) : "—"}
        </span>
      );
    },
  };
}

export function getSubProductColumns({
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
  onStatusToggle: (item: SubProductItem, nextStatus: MasterStatus) => void;
  onPreview: (item: SubProductItem) => void;
  onEdit: (item: SubProductItem) => void;
  onPrefetch: (uuid: string) => void;
}): ColumnDef<DataTableFeatures, SubProductItem, any>[] {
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
      id: "sub_product_name",
      accessorKey: "sub_product_name",
      header: ({ column }) => (
        <SortableHeader
          label="SUB PRODUCT"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        />
      ),
      cell: ({ row }) => (
        <span className="font-medium uppercase text-[var(--text-primary)]">
          {row.original.sub_product_name || "—"}
        </span>
      ),
    },
    {
      id: "product_name",
      accessorKey: "product_name",
      header: "PRODUCT NAME",
      cell: ({ row }) => (
        <TagBadge tone="blue" className="uppercase">
          {row.original.product_name || "—"}
        </TagBadge>
      ),
    },
    {
      id: "insurance_company_name",
      accessorKey: "insurance_company_name",
      header: "COMPANY NAME",
      cell: ({ row }) => (
        <span className="text-xs font-normal uppercase text-[var(--text-primary)]">
          {row.original.insurance_company_name || "—"}
        </span>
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
    // Hidden metadata columns for column toggle / export
    textCol("uuid", "UUID"),
    textCol("id", "ID"),
    textCol("product_uuid", "Product UUID"),
    textCol("product_id", "Product ID"),
    textCol("copayment", "Copayment %"),
    textCol("is_copayment", "Is Copayment"),
    textCol("copayment_exist", "Copayment Exist"),
    textCol("new_irda", "New IRDA"),
    textCol("renewal_irda", "Renewal IRDA"),
    textCol("new_orc", "New ORC"),
    textCol("renewal_orc", "Renewal ORC"),
    textCol("new_payable", "New Payable"),
    textCol("renewal_payable", "Renewal Payable"),
    textCol("rollover_irda", "Rollover IRDA"),
    textCol("rollover_orc", "Rollover ORC"),
    textCol("rollover_payable", "Rollover Payable"),
    textCol("pre_hospital", "Pre Hospital"),
    textCol("post_hospital", "Post Hospital"),
    textCol("child_seperation_age", "Child Separation Age"),
    textCol("min_age", "Min Age"),
    textCol("max_age", "Max Age"),
    textCol("rider_name", "Rider Name"),
    textCol("sum_insured", "Sum Insured"),
    textCol("year", "Year"),
    textCol("toggle", "Toggle"),
    textCol("admin_id", "Admin ID"),
    textCol("admin_user", "Admin User"),
    textCol("admin_state", "Admin State"),
    textCol("admin_time", "Admin Time"),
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
