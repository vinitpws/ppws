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
import type { AgencyItem, AgencyStatus } from "@/types/agency";

export const AGENCY_COLUMN_DEFS: {
  id: string;
  label: string;
  defaultVisible: boolean;
}[] = [
    { id: "sr_no", label: "Sr. No.", defaultVisible: true },
    { id: "company_name", label: "Company", defaultVisible: true },
    { id: "agency_name", label: "Agency Name", defaultVisible: true },
    { id: "agency_code", label: "Code", defaultVisible: true },
    { id: "helpline_number", label: "Helpline Number", defaultVisible: true },
    { id: "city", label: "City", defaultVisible: true },
    { id: "status", label: "Status", defaultVisible: true },
    { id: "branch_name", label: "Branch Name", defaultVisible: false },
    { id: "branch_manager_name", label: "Branch Manager", defaultVisible: false },
    {
      id: "branch_manager_number",
      label: "Branch Manager Number",
      defaultVisible: false,
    },
    { id: "sales_manager_name", label: "Sales Manager", defaultVisible: false },
    {
      id: "sales_manager_number",
      label: "Sales Manager Number",
      defaultVisible: false,
    },
    { id: "email", label: "Email", defaultVisible: false },
    { id: "company_percentage", label: "Company %", defaultVisible: false },
    { id: "license_no", label: "License No.", defaultVisible: false },
    {
      id: "license_valid_from",
      label: "License Valid From",
      defaultVisible: false,
    },
    {
      id: "license_valid_till",
      label: "License Valid Till",
      defaultVisible: false,
    },
    { id: "imf_code", label: "IMF Code", defaultVisible: false },
    { id: "address_line1", label: "Address Line 1", defaultVisible: false },
    { id: "address_line2", label: "Address Line 2", defaultVisible: false },
    { id: "state", label: "State", defaultVisible: false },
    { id: "country", label: "Country", defaultVisible: false },
    { id: "pincode", label: "Pincode", defaultVisible: false },
    { id: "created_at", label: "Created At", defaultVisible: false },
  ];

export const AGENCY_INITIAL_VISIBILITY: Record<string, boolean> =
  AGENCY_COLUMN_DEFS.reduce<Record<string, boolean>>((acc, col) => {
    acc[col.id] = col.defaultVisible;
    return acc;
  }, {});

export function getAgencyColumns({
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
  onStatusToggle: (agency: AgencyItem, nextStatus: AgencyStatus) => void;
  onPreview: (agency: AgencyItem) => void;
  onEdit: (agency: AgencyItem) => void;
  onPrefetch: (uuid: string) => void;
}): ColumnDef<DataTableFeatures, AgencyItem, any>[] {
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
      id: "company_name",
      accessorKey: "company_name",
      header: "Company",
      cell: ({ row }) => (
        <span className="text-xs font-normal text-[var(--text-primary)] max-w-[155px] 2xl:max-w-[190px] truncate block mx-auto">
          {row.original.company_name || "—"}
        </span>
      ),
    },
    {
      id: "agency_name",
      accessorKey: "agency_name",
      header: ({ column }) => (
        <SortableHeader
          label="Agency Name"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        />
      ),
      cell: ({ row }) => (
        <div className="min-w-[130px] 2xl:min-w-[155px] text-center">
          <p className="font-medium text-[var(--text-primary)]">
            {row.original.agency_name || "—"}
          </p>
          {row.original.state && (
            <p className="text-[11px] font-normal text-[var(--text-secondary)] mt-0.5">
              {row.original.state}
            </p>
          )}
        </div>
      ),
    },
    {
      id: "agency_code",
      accessorKey: "agency_code",
      header: ({ column }) => (
        <SortableHeader
          label="Code"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        />
      ),
      cell: ({ row }) => (
        <TagBadge tone="teal">{row.original.agency_code || "—"}</TagBadge>
      ),
    },
    {
      id: "helpline_number",
      accessorKey: "helpline_number",
      header: "Helpline Number",
      cell: ({ row }) =>
        row.original.helpline_number ? (
          <TagBadge tone="blue">+91 {row.original.helpline_number}</TagBadge>
        ) : (
          <span className="text-xs text-[var(--text-muted)]">—</span>
        ),
    },
    {
      id: "city",
      accessorKey: "city",
      header: "City",
      cell: ({ row }) => (
        <TagBadge tone="neutral">{row.original.city || "—"}</TagBadge>
      ),
    },
    {
      id: "status",
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <StatusToggleCell
          status={row.original.status}
          isBusy={pendingStatusId === row.original.uuid}
          onToggle={(next) => onStatusToggle(row.original, next)}
        />
      ),
    },
    // Hidden metadata columns for detail view / column visibility / exports
    {
      id: "branch_name",
      accessorKey: "branch_name",
      header: "Branch Name",
      cell: ({ row }) => (
        <span className="text-xs text-[var(--text-body)]">
          {row.original.branch_name || "—"}
        </span>
      ),
    },
    {
      id: "branch_manager_name",
      accessorKey: "branch_manager_name",
      header: "Branch Manager",
      cell: ({ row }) => (
        <span className="text-xs text-[var(--text-body)]">
          {row.original.branch_manager_name || "—"}
        </span>
      ),
    },
    {
      id: "branch_manager_number",
      accessorKey: "branch_manager_number",
      header: "Branch Manager Number",
      cell: ({ row }) => (
        <span className="text-xs text-[var(--text-body)]">
          {row.original.branch_manager_number || "—"}
        </span>
      ),
    },
    {
      id: "sales_manager_name",
      accessorKey: "sales_manager_name",
      header: "Sales Manager",
      cell: ({ row }) => (
        <span className="text-xs text-[var(--text-body)]">
          {row.original.sales_manager_name || "—"}
        </span>
      ),
    },
    {
      id: "sales_manager_number",
      accessorKey: "sales_manager_number",
      header: "Sales Manager Number",
      cell: ({ row }) => (
        <span className="text-xs text-[var(--text-body)]">
          {row.original.sales_manager_number || "—"}
        </span>
      ),
    },
    {
      id: "email",
      accessorKey: "email",
      header: "Email",
      cell: ({ row }) => (
        <span className="text-xs text-[var(--text-body)]">
          {row.original.email || "—"}
        </span>
      ),
    },
    {
      id: "company_percentage",
      accessorKey: "company_percentage",
      header: "Company %",
      cell: ({ row }) => (
        <TagBadge tone="teal">{row.original.company_percentage || "0"}%</TagBadge>
      ),
    },
    {
      id: "license_no",
      accessorKey: "license_no",
      header: "License No.",
      cell: ({ row }) => (
        <span className="text-xs text-[var(--text-body)]">
          {row.original.license_no || "—"}
        </span>
      ),
    },
    {
      id: "license_valid_from",
      accessorKey: "license_valid_from",
      header: "License Valid From",
      cell: ({ row }) => (
        <span className="text-xs text-[var(--text-secondary)] whitespace-nowrap">
          {formatDate(row.original.license_valid_from, "short")}
        </span>
      ),
    },
    {
      id: "license_valid_till",
      accessorKey: "license_valid_till",
      header: "License Valid Till",
      cell: ({ row }) => (
        <span className="text-xs text-[var(--text-secondary)] whitespace-nowrap">
          {formatDate(row.original.license_valid_till, "short")}
        </span>
      ),
    },
    {
      id: "imf_code",
      accessorKey: "imf_code",
      header: "IMF Code",
      cell: ({ row }) => (
        <span className="text-xs text-[var(--text-body)]">
          {row.original.imf_code || "—"}
        </span>
      ),
    },
    {
      id: "address_line1",
      accessorKey: "address_line1",
      header: "Address Line 1",
      cell: ({ row }) => (
        <span className="text-xs text-[var(--text-body)] max-w-[180px] truncate block mx-auto">
          {row.original.address_line1 || "—"}
        </span>
      ),
    },
    {
      id: "address_line2",
      accessorKey: "address_line2",
      header: "Address Line 2",
      cell: ({ row }) => (
        <span className="text-xs text-[var(--text-body)] max-w-[180px] truncate block mx-auto">
          {row.original.address_line2 || "—"}
        </span>
      ),
    },
    {
      id: "state",
      accessorKey: "state",
      header: "State",
      cell: ({ row }) => (
        <span className="text-xs text-[var(--text-body)]">
          {row.original.state || "—"}
        </span>
      ),
    },
    {
      id: "country",
      accessorKey: "country",
      header: "Country",
      cell: ({ row }) => (
        <span className="text-xs text-[var(--text-body)]">
          {row.original.country || "—"}
        </span>
      ),
    },
    {
      id: "pincode",
      accessorKey: "pincode",
      header: "Pincode",
      cell: ({ row }) => (
        <span className="text-xs text-[var(--text-body)]">
          {row.original.pincode || "—"}
        </span>
      ),
    },
    {
      id: "created_at",
      accessorKey: "created_at",
      header: "Created At",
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
