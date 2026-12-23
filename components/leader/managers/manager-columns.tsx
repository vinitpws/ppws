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
import type { LeaderEntityStatus, ManagerItem } from "@/types/leader";
import { ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export const MANAGER_COLUMN_DEFS: {
  id: string;
  label: string;
  defaultVisible: boolean;
}[] = [
  { id: "sr_no", label: "Sr. No.", defaultVisible: true },
  { id: "full_name", label: "Name", defaultVisible: true },
  { id: "emp_code", label: "Emp Code", defaultVisible: true },
  { id: "department", label: "Designation", defaultVisible: true },
  { id: "contact", label: "Contact", defaultVisible: true },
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

export const MANAGER_INITIAL_VISIBILITY: Record<string, boolean> =
  MANAGER_COLUMN_DEFS.reduce<Record<string, boolean>>((acc, col) => {
    acc[col.id] = col.defaultVisible;
    return acc;
  }, {});

export function getManagerColumns({
  pageIndex = 0,
  pageSize = 10,
  entityLabel,
  pendingStatusId,
  pendingDownloadId,
  expandable = false,
  expandedIds,
  onToggleExpand,
  onStatusToggle,
  onView,
  onEdit,
  onDownloadPdf,
  onPrefetch,
}: {
  pageIndex?: number;
  pageSize?: number;
  entityLabel: "Risk Manager" | "Sales Manager" | "Employee";
  pendingStatusId: string | null;
  pendingDownloadId?: string | null;
  expandable?: boolean;
  expandedIds?: Record<string, boolean>;
  onToggleExpand?: (item: ManagerItem) => void;
  onStatusToggle: (item: ManagerItem, nextStatus: LeaderEntityStatus) => void;
  onView: (item: ManagerItem) => void;
  onEdit: (item: ManagerItem) => void;
  onDownloadPdf?: (item: ManagerItem) => void;
  onPrefetch: (uuid: string) => void;
}): ColumnDef<DataTableFeatures, ManagerItem, any>[] {
  const cols: ColumnDef<DataTableFeatures, ManagerItem, any>[] = [];

  if (expandable && onToggleExpand) {
    cols.push({
      id: "expand",
      header: () => <span className="sr-only">Expand</span>,
      cell: ({ row }) => {
        const isExpanded = Boolean(expandedIds?.[row.original.uuid]);
        return (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleExpand(row.original);
            }}
            aria-label={
              isExpanded ? "Collapse risk managers" : "Expand risk managers"
            }
            title="View assigned Risk Managers"
            className={cn(
              "inline-flex h-7 w-7 items-center justify-center rounded-lg border transition-colors cursor-pointer",
              isExpanded
                ? "border-[var(--teal)] bg-[var(--section-teal)] text-[var(--teal-dark)]"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:border-[var(--teal)] hover:text-[var(--teal-dark)]"
            )}
          >
            {isExpanded ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronRight className="h-4 w-4" />
            )}
          </button>
        );
      },
    });
  }

  cols.push(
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
          label={entityLabel}
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        />
      ),
      cell: ({ row }) => (
        <div className="flex items-center gap-2.5 text-left min-w-[180px]">
          <ProfileAvatar
            src={row.original.profile_photo_url}
            name={
              entityLabel === "Employee" &&
              (!row.original.full_name || row.original.full_name === "—")
                ? "EM"
                : row.original.full_name
            }
          />
          <div className="min-w-0">
            <p className="font-semibold text-[var(--text-primary)] truncate">
              {row.original.full_name}
            </p>
            <p className="text-[11px] text-[var(--text-secondary)] truncate">
              Step {Math.min(4, Math.max(1, row.original.step || 1))} / 4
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
      id: "department",
      accessorKey: "department",
      header: entityLabel === "Employee" ? "Department" : "Designation",
      cell: ({ row }) => (
        <span className="text-xs font-medium text-[var(--text-body)]">
          {row.original.department || "—"}
        </span>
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
      accessorKey: "city_name",
      header: "City",
      cell: ({ row }) => (
        <span className="text-xs text-[var(--text-body)]">
          {row.original.city_name || row.original.city || "—"}
        </span>
      ),
    },
    {
      id: "state",
      accessorKey: "state_name",
      header: "State",
      cell: ({ row }) => (
        <span className="text-xs text-[var(--text-body)]">
          {row.original.state_name || row.original.state || "—"}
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
    }
  );

  return cols;
}
