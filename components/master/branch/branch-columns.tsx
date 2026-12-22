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
import type { BranchItem, BranchStatus } from "@/types/branch";
import { ExternalLink } from "lucide-react";

export const BRANCH_COLUMN_DEFS: {
  id: string;
  label: string;
  defaultVisible: boolean;
}[] = [
    { id: "sr_no", label: "Sr. No.", defaultVisible: true },
    { id: "name", label: "Branch Name", defaultVisible: true },
    { id: "branch_code", label: "Branch Code", defaultVisible: true },
    { id: "helpline_number", label: "Helpline Number", defaultVisible: true },
    { id: "email", label: "Email ID", defaultVisible: true },
    { id: "city", label: "City", defaultVisible: true },
    { id: "branch_manager_name", label: "Manager", defaultVisible: true },
    { id: "status", label: "Status", defaultVisible: true },
    { id: "branch_manager_number", label: "Manager Number", defaultVisible: false },
    { id: "branch_manager_email", label: "Manager Email", defaultVisible: false },
    { id: "country", label: "Country", defaultVisible: false },
    { id: "area_code", label: "Area Code", defaultVisible: false },
    { id: "state", label: "State", defaultVisible: false },
    { id: "pincode", label: "Pincode", defaultVisible: false },
    { id: "address_line_1", label: "Address Line 1", defaultVisible: false },
    { id: "address_line_2", label: "Address Line 2", defaultVisible: false },
    { id: "location_link", label: "Map Location", defaultVisible: false },
  ];

export const BRANCH_INITIAL_VISIBILITY: Record<string, boolean> =
  BRANCH_COLUMN_DEFS.reduce<Record<string, boolean>>((acc, col) => {
    acc[col.id] = col.defaultVisible;
    return acc;
  }, {});

export function getBranchColumns({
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
  onStatusToggle: (branch: BranchItem, nextStatus: BranchStatus) => void;
  onPreview: (branch: BranchItem) => void;
  onEdit: (branch: BranchItem) => void;
  onPrefetch: (uuid: string) => void;
}): ColumnDef<DataTableFeatures, BranchItem, any>[] {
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
      id: "name",
      accessorKey: "name",
      header: ({ column }) => (
        <SortableHeader
          label="Branch Name"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        />
      ),
      cell: ({ row }) => (
        <div className="min-w-[125px] 2xl:min-w-[155px] text-center">
          <p className="font-medium text-[var(--text-primary)] leading-snug">
            {row.original.name || "—"}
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
      id: "branch_code",
      accessorKey: "branch_code",
      header: ({ column }) => (
        <SortableHeader
          label="Branch Code"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        />
      ),
      cell: ({ row }) => (
        <TagBadge tone="teal">{row.original.branch_code || "—"}</TagBadge>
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
      id: "email",
      accessorKey: "email",
      header: "Email ID",
      cell: ({ row }) => (
        <span className="text-xs text-[var(--text-body)] max-w-[155px] 2xl:max-w-[200px] truncate block mx-auto">
          {row.original.email || "—"}
        </span>
      ),
    },
    {
      id: "city",
      accessorKey: "city",
      header: ({ column }) => (
        <SortableHeader
          label="City"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        />
      ),
      cell: ({ row }) => (
        <TagBadge tone="neutral">{row.original.city || "—"}</TagBadge>
      ),
    },
    {
      id: "branch_manager_name",
      accessorKey: "branch_manager_name",
      header: "Manager",
      cell: ({ row }) => (
        <span className="text-xs font-normal text-[var(--text-primary)] whitespace-nowrap">
          {row.original.branch_manager_name || "—"}
        </span>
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
    {
      id: "branch_manager_number",
      accessorKey: "branch_manager_number",
      header: "Manager Number",
      cell: ({ row }) => (
        <span className="text-xs text-[var(--text-body)]">
          {row.original.branch_manager_number || "—"}
        </span>
      ),
    },
    {
      id: "branch_manager_email",
      accessorKey: "branch_manager_email",
      header: "Manager Email",
      cell: ({ row }) => (
        <span className="text-xs text-[var(--text-body)]">
          {row.original.branch_manager_email || "—"}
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
      id: "area_code",
      accessorKey: "area_code",
      header: "Area Code",
      cell: ({ row }) => (
        <TagBadge tone="neutral" mono>
          {row.original.area_code || "—"}
        </TagBadge>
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
      id: "pincode",
      accessorKey: "pincode",
      header: "Pincode",
      cell: ({ row }) => (
        <span className="font-mono text-xs text-[var(--text-body)]">
          {row.original.pincode || "—"}
        </span>
      ),
    },
    {
      id: "address_line_1",
      accessorKey: "address_line_1",
      header: "Address Line 1",
      cell: ({ row }) => (
        <span className="text-xs text-[var(--text-body)] max-w-[180px] truncate block mx-auto">
          {row.original.address_line_1 || "—"}
        </span>
      ),
    },
    {
      id: "address_line_2",
      accessorKey: "address_line_2",
      header: "Address Line 2",
      cell: ({ row }) => (
        <span className="text-xs text-[var(--text-body)] max-w-[180px] truncate block mx-auto">
          {row.original.address_line_2 || "—"}
        </span>
      ),
    },
    {
      id: "location_link",
      accessorKey: "location_link",
      header: "Map Location",
      cell: ({ row }) =>
        row.original.location_link ? (
          <a
            href={row.original.location_link}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--teal-dark)] hover:underline"
          >
            Map <ExternalLink className="h-3 w-3" />
          </a>
        ) : (
          <span className="text-xs text-[var(--text-muted)]">—</span>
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
