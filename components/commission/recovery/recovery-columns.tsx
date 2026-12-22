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
  formatDisplayDate,
  formatInrCurrency,
} from "@/lib/utils/commission-status";
import type {
  CommissionRecordStatus,
  RecoveryItem,
  RecoveryType,
} from "@/types/commission";

export const RECOVERY_COLUMN_DEFS: {
  id: string;
  label: string;
  defaultVisible: boolean;
}[] = [
  { id: "sr_no", label: "Sr. No.", defaultVisible: true },
  { id: "party_name", label: "Party / Employee", defaultVisible: true },
  { id: "amount_or_rate", label: "Amount / Rate", defaultVisible: true },
  { id: "schedule_info", label: "Schedule / Slabs", defaultVisible: true },
  { id: "effective_date", label: "Date", defaultVisible: true },
  { id: "loan_status", label: "Loan / Type Status", defaultVisible: true },
  { id: "status", label: "Record Status", defaultVisible: true },
  { id: "remarks", label: "Remarks", defaultVisible: false },
];

export const RECOVERY_INITIAL_VISIBILITY: Record<string, boolean> =
  RECOVERY_COLUMN_DEFS.reduce<Record<string, boolean>>((acc, col) => {
    acc[col.id] = col.defaultVisible;
    return acc;
  }, {});

export function getRecoveryColumns({
  pageIndex = 0,
  pageSize = 10,
  recoveryType,
  pendingStatusId,
  onStatusToggle,
  onView,
  onEdit,
  onPrefetch,
}: {
  pageIndex?: number;
  pageSize?: number;
  recoveryType: RecoveryType;
  pendingStatusId: string | null;
  onStatusToggle: (
    item: RecoveryItem,
    nextStatus: CommissionRecordStatus
  ) => void;
  onView: (item: RecoveryItem) => void;
  onEdit: (item: RecoveryItem) => void;
  onPrefetch?: (uuid: string) => void;
}): ColumnDef<DataTableFeatures, RecoveryItem, any>[] {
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
      id: "party_name",
      accessorKey: "party_name",
      header: () => <SortableHeader label="Party / Employee" />,
      cell: ({ row }) => (
        <div className="min-w-[155px] max-w-[220px] mx-auto text-center">
          <p className="font-semibold text-[var(--text-primary)] truncate">
            {row.original.party_name || "—"}
          </p>
          <p className="text-[11px] text-[var(--text-secondary)]">
            {row.original.commission_type === "RECEIVABLE"
              ? "Insurance Company"
              : row.original.employee_type || "Employee"}
          </p>
        </div>
      ),
    },
    {
      id: "amount_or_rate",
      header: () => (
        <SortableHeader
          label={
            recoveryType === "tds"
              ? "Active TDS %"
              : recoveryType === "advance"
                ? "Advance Amount"
                : "Loan / EMI"
          }
        />
      ),
      cell: ({ row }) => {
        const item = row.original;
        if (item.recovery_type === "tds") {
          return (
            <div className="flex flex-col items-center gap-0.5">
              <span className="text-sm font-bold text-[var(--primary)] tabular-nums">
                {item.tds_percentage}%
              </span>
              <span className="text-[11px] text-[var(--text-secondary)]">
                {item.tds_slabs.length}{" "}
                {item.tds_slabs.length === 1 ? "slab" : "slabs"}
              </span>
            </div>
          );
        }
        if (item.recovery_type === "advance") {
          return (
            <span className="text-sm font-bold text-[var(--text-primary)] tabular-nums">
              {formatInrCurrency(item.loan_amount)}
            </span>
          );
        }
        return (
          <div className="flex flex-col items-center gap-0.5">
            <span className="text-sm font-bold text-[var(--text-primary)] tabular-nums">
              {formatInrCurrency(item.loan_amount)}
            </span>
            <span className="text-[11px] text-[var(--teal-dark)] font-medium tabular-nums">
              EMI: {formatInrCurrency(item.emi_amount)}/mo
            </span>
          </div>
        );
      },
    },
    {
      id: "schedule_info",
      header: () => (
        <SortableHeader
          label={
            recoveryType === "tds"
              ? "Latest Period"
              : recoveryType === "advance"
                ? "Remarks"
                : "EMIs (Paid / Total)"
          }
        />
      ),
      cell: ({ row }) => {
        const item = row.original;
        if (item.recovery_type === "tds") {
          const latest = item.tds_slabs[item.tds_slabs.length - 1];
          return (
            <span className="text-xs text-[var(--text-body)] whitespace-nowrap">
              {latest
                ? `${formatDisplayDate(latest.start_date)} – ${latest.end_date ? formatDisplayDate(latest.end_date) : "Ongoing"}`
                : "—"}
            </span>
          );
        }
        if (item.recovery_type === "advance") {
          return (
            <span className="text-xs text-[var(--text-secondary)] max-w-[180px] truncate block mx-auto">
              {item.remarks || "—"}
            </span>
          );
        }
        return (
          <div className="flex flex-col items-center gap-0.5">
            <span className="text-xs font-semibold text-[var(--text-primary)] tabular-nums">
              {item.paid_emis} / {item.emi_tenure} EMIs
            </span>
            <span className="text-[11px] text-[var(--text-secondary)] tabular-nums">
              Rem: {formatInrCurrency(item.remaining_amount)}
            </span>
          </div>
        );
      },
    },
    {
      id: "effective_date",
      header: () => <SortableHeader label="Date" />,
      cell: ({ row }) => {
        const item = row.original;
        const dateVal =
          item.recovery_type === "tds"
            ? item.tds_slabs[0]?.start_date
            : item.recovery_type === "advance"
              ? item.advance_date
              : item.loan_date;
        return (
          <span className="text-xs text-[var(--text-secondary)] whitespace-nowrap">
            {formatDisplayDate(dateVal)}
          </span>
        );
      },
    },
    {
      id: "loan_status",
      header: () => (
        <SortableHeader
          label={recoveryType === "loan" ? "Loan Status" : "Recovery Type"}
        />
      ),
      cell: ({ row }) => {
        const item = row.original;
        if (item.recovery_type === "loan") {
          return (
            <TagBadge
              tone={item.loan_status === "PAID" ? "success" : "warning"}
              dot
            >
              {item.loan_status}
            </TagBadge>
          );
        }
        return (
          <TagBadge tone="blue" className="uppercase">
            {item.recovery_type}
          </TagBadge>
        );
      },
    },
    {
      id: "status",
      accessorKey: "status",
      header: () => <SortableHeader label="Status" />,
      cell: ({ row }) => (
        <StatusToggleCell
          status={row.original.status}
          isBusy={pendingStatusId === row.original.uuid}
          onToggle={(next) => onStatusToggle(row.original, next)}
        />
      ),
    },
    {
      id: "remarks",
      accessorKey: "remarks",
      header: () => <SortableHeader label="Remarks" />,
      cell: ({ row }) => (
        <span className="text-xs text-[var(--text-secondary)] max-w-[180px] truncate block mx-auto">
          {row.original.remarks || "—"}
        </span>
      ),
    },
    {
      id: "actions",
      header: () => <SortableHeader label="Actions" />,
      cell: ({ row }) => (
        <TableActionButtons
          onPreview={() => onView(row.original)}
          onEdit={() => onEdit(row.original)}
          onEditHover={() => onPrefetch?.(row.original.uuid)}
          previewLabel="View"
          editLabel="Edit"
        />
      ),
    },
  ];
}
