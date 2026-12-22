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
import {
  BranchPills,
  ProfileAvatar,
} from "@/components/leader/shared/leader-ui-primitives";
import type { LeaderEntityStatus, LeaderItem } from "@/types/leader";

export const LEADER_COLUMN_DEFS: {
  id: string;
  label: string;
  defaultVisible: boolean;
}[] = [
  { id: "sr_no", label: "Sr. No.", defaultVisible: true },
  { id: "full_name", label: "Leader", defaultVisible: true },
  { id: "emp_code", label: "Emp Code", defaultVisible: true },
  { id: "contact", label: "Contact", defaultVisible: true },
  { id: "department", label: "Department", defaultVisible: true },
  { id: "branches", label: "Branches", defaultVisible: true },
  { id: "status", label: "Status", defaultVisible: true },
  { id: "joining_date", label: "Joining Date", defaultVisible: false },
  { id: "address_line_1", label: "Address", defaultVisible: false },
  { id: "city", label: "City", defaultVisible: false },
  { id: "state", label: "State", defaultVisible: false },
  { id: "pincode", label: "Pincode", defaultVisible: false },
  { id: "bank_name", label: "Bank Name", defaultVisible: false },
  { id: "account_number", label: "Account Number", defaultVisible: false },
  { id: "ifsc_code", label: "IFSC Code", defaultVisible: false },
];

export const LEADER_INITIAL_VISIBILITY: Record<string, boolean> =
  LEADER_COLUMN_DEFS.reduce<Record<string, boolean>>((acc, col) => {
    acc[col.id] = col.defaultVisible;
    return acc;
  }, {});

export function getLeaderColumns({
  pageIndex = 0,
  pageSize = 10,
  pendingStatusId,
  pendingDownloadId,
  onStatusToggle,
  onView,
  onEdit,
  onDownloadPdf,
  onPrefetch,
}: {
  pageIndex?: number;
  pageSize?: number;
  pendingStatusId: string | null;
  pendingDownloadId?: string | null;
  onStatusToggle: (leader: LeaderItem, nextStatus: LeaderEntityStatus) => void;
  onView: (leader: LeaderItem) => void;
  onEdit: (leader: LeaderItem) => void;
  onDownloadPdf?: (leader: LeaderItem) => void;
  onPrefetch: (uuid: string) => void;
}): ColumnDef<DataTableFeatures, LeaderItem, any>[] {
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
      id: "full_name",
      accessorKey: "full_name",
      header: ({ column }) => (
        <SortableHeader
          label="Leader"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        />
      ),
      cell: ({ row }) => (
        <div className="flex items-center gap-2.5 text-left min-w-[180px]">
          <ProfileAvatar
            src={row.original.profile_photo_url}
            name={row.original.full_name}
          />
          <div className="min-w-0">
            <p className="font-semibold text-[var(--text-primary)] truncate">
              {row.original.full_name}
            </p>
            <p className="text-[11px] text-[var(--text-secondary)] truncate">
              {row.original.role_names.join(", ") || "Leader"}
            </p>
          </div>
        </div>
      ),
    },
    {
      id: "emp_code",
      accessorKey: "emp_code",
      header: "Emp Code",
      cell: ({ row }) => (
        <TagBadge tone="teal" className="tabular-nums font-semibold">
          {row.original.emp_code || "—"}
        </TagBadge>
      ),
    },
    {
      id: "contact",
      accessorKey: "office_mobile",
      header: "Contact",
      cell: ({ row }) => (
        <div className="space-y-0.5 text-center">
          <p className="text-xs font-medium text-[var(--text-primary)] tabular-nums">
            {row.original.office_mobile
              ? `+91 ${row.original.office_mobile}`
              : "—"}
          </p>
          <p className="text-[11px] text-[var(--text-secondary)] truncate max-w-[180px] mx-auto">
            {row.original.office_email || "—"}
          </p>
        </div>
      ),
    },
    {
      id: "department",
      accessorKey: "department",
      header: "Department",
      cell: ({ row }) => (
        <span className="text-xs font-medium text-[var(--text-body)]">
          {row.original.department || "—"}
        </span>
      ),
    },
    {
      id: "branches",
      accessorKey: "branch_names",
      header: "Branches",
      cell: ({ row }) => (
        <BranchPills branches={row.original.branch_names} maxVisible={2} />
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
      id: "joining_date",
      accessorKey: "joining_date",
      header: "Joining Date",
      cell: ({ row }) => (
        <span className="text-xs text-[var(--text-body)] whitespace-nowrap">
          {row.original.joining_date || "—"}
        </span>
      ),
    },
    {
      id: "address_line_1",
      accessorKey: "address",
      header: "Address",
      cell: ({ row }) => (
        <span className="text-xs text-[var(--text-body)] max-w-[180px] truncate block mx-auto">
          {row.original.address || "—"}
        </span>
      ),
    },
    {
      id: "city",
      accessorKey: "city",
      header: "City",
      cell: ({ row }) => (
        <span className="text-xs text-[var(--text-body)]">
          {row.original.city || "—"}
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
      id: "pincode",
      accessorKey: "pincode",
      header: "Pincode",
      cell: ({ row }) => (
        <span className="tabular-nums text-xs text-[var(--text-body)]">
          {row.original.pincode || "—"}
        </span>
      ),
    },
    {
      id: "bank_name",
      accessorKey: "bank_name",
      header: "Bank Name",
      cell: ({ row }) => (
        <span className="text-xs text-[var(--text-body)]">
          {row.original.bank_name || "—"}
        </span>
      ),
    },
    {
      id: "account_number",
      accessorKey: "account_number",
      header: "Account Number",
      cell: ({ row }) => (
        <span className="tabular-nums text-xs text-[var(--text-body)]">
          {row.original.account_number || "—"}
        </span>
      ),
    },
    {
      id: "ifsc_code",
      accessorKey: "ifsc_code",
      header: "IFSC Code",
      cell: ({ row }) => (
        <span className="tabular-nums text-xs text-[var(--text-body)]">
          {row.original.ifsc_code || "—"}
        </span>
      ),
    },
    {
      id: "actions",
      header: () => <span className="block text-center">Actions</span>,
      cell: ({ row }) => (
        <TableActionButtons
          previewLabel="View"
          onPreview={() => onView(row.original)}
          onEdit={() => onEdit(row.original)}
          onDownloadPdf={
            onDownloadPdf ? () => onDownloadPdf(row.original) : undefined
          }
          isDownloadingPdf={pendingDownloadId === row.original.uuid}
          onEditHover={() => onPrefetch(row.original.uuid)}
        />
      ),
    },
  ];
}
