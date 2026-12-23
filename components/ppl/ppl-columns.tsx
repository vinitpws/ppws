"use client";

import React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import type { DataTableFeatures } from "@/components/ui/data-table/data-table-features";
import {
  TableActionButtons,
  TagBadge,
  type TagBadgeTone,
} from "@/components/ui/data-table/table-primitives";
import { formatDate } from "@/lib/formatters/date";
import { getInitials } from "@/lib/formatters/string";
import { ProspectStatus, type PplProspect } from "@/types/ppl";
import { Star } from "lucide-react";

export const PPL_TOGGLEABLE_COLUMNS: { id: string; label: string }[] = [
  { id: "sr_no", label: "Sr No" },
  { id: "name", label: "Prospect Name" },
  { id: "contact", label: "Contact Info" },
  { id: "assigned_rm", label: "Assigned RM / User" },
  { id: "prospect_status", label: "Prospect Status" },
  { id: "lead_source", label: "Lead Source" },
  { id: "activity_type", label: "Activity & Meeting" },
  { id: "stage_date", label: "Stage Date" },
  { id: "rating", label: "Rating" },
];

export function getDateColumnHeader(selectedStatus?: string): string {
  const normalized = String(selectedStatus ?? "").trim().toLowerCase();
  switch (normalized) {
    case "":
    case "all":
    case "suspect":
      return "Suspect Date";
    case "prospect":
      return "Prospect Date";
    case "approach":
      return "Approach Date";
    case "meeting":
      return "Meeting Date";
    case "closing":
      return "Closing Date";
    case "sell":
      return "Sell Date";
    default:
      return "Date/Time";
  }
}

function resolveStageDateValue(
  row: PplProspect,
  selectedStatus?: string
): string {
  const normalized = String(selectedStatus ?? "").trim().toLowerCase();
  const stageDate =
    normalized === "prospect"
      ? row.prospect_date
      : normalized === "approach"
        ? row.approach_date
        : normalized === "meeting"
          ? row.meeting_date
          : normalized === "closing"
            ? row.closing_date
            : normalized === "sell"
              ? row.sell_date
              : row.suspect_date;

  return stageDate || row.created_at || "";
}

function getProspectStatusBadgeTone(status: string): TagBadgeTone {
  const upper = status.trim().toUpperCase();
  switch (upper) {
    case "SELL":
      return "success";
    case "CLOSING":
      return "error";
    case "MEETING":
      return "teal";
    case "APPROACH":
      return "warning";
    case "PROSPECT":
      return "blue";
    default:
      return "neutral";
  }
}

export function getPplColumns({
  pageIndex,
  pageSize,
  selectedStatus = ProspectStatus.ALL,
  onPreview,
  onOpenDetail,
}: {
  pageIndex: number;
  pageSize: number;
  selectedStatus?: string;
  onPreview: (prospect: PplProspect) => void;
  onOpenDetail: (prospect: PplProspect) => void;
}): ColumnDef<DataTableFeatures, PplProspect, any>[] {
  const upperStatus = String(selectedStatus ?? "").trim().toUpperCase();
  const hideActivityColumn =
    upperStatus === ProspectStatus.SUSPECT ||
    upperStatus === ProspectStatus.PROSPECT;
  const dateHeader = getDateColumnHeader(selectedStatus);

  const columns: ColumnDef<DataTableFeatures, PplProspect, any>[] = [
    {
      id: "sr_no",
      header: "Sr No",
      cell: ({ row }) => (
        <span className="inline-block min-w-[24px] text-center text-xs font-medium text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
          {pageIndex * pageSize + row.index + 1}
        </span>
      ),
    },
    {
      id: "name",
      accessorKey: "name",
      header: "Prospect Name",
      cell: ({ row }) => (
        <div className="flex items-center gap-2.5 max-w-[195px] mx-auto text-left">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[var(--teal)] to-[var(--primary)] text-[10px] font-bold text-white shadow-2xs">
            {getInitials(row.original.name || "PP")}
          </span>
          <div className="min-w-0">
            <p
              className="truncate text-[13px] font-semibold text-[var(--text-primary)]"
              title={row.original.name}
            >
              {row.original.name}
            </p>
            {row.original.city && (
              <p
                className="truncate text-[11px] font-normal text-[var(--text-secondary)]"
                title={row.original.city}
              >
                {row.original.city}
              </p>
            )}
          </div>
        </div>
      ),
    },
    {
      id: "contact",
      header: "Contact Info",
      cell: ({ row }) => (
        <div className="space-y-0.5 text-center">
          <p className="font-mono text-xs font-medium text-[var(--text-primary)] tabular-nums whitespace-nowrap">
            {row.original.mobile}
          </p>
          {row.original.email && row.original.email !== "—" && (
            <p
              className="text-[11px] font-normal text-[var(--text-secondary)] truncate max-w-[150px] mx-auto"
              title={row.original.email}
            >
              {row.original.email}
            </p>
          )}
        </div>
      ),
    },
    {
      id: "assigned_rm",
      accessorKey: "assigned_rm",
      header: "Assigned RM / User",
      cell: ({ row }) => {
        const rm = row.original.assigned_rm?.trim();
        const isUnassigned = !rm || rm.toLowerCase() === "unassigned";
        if (isUnassigned) {
          return (
            <span className="text-xs italic text-[var(--text-muted)] whitespace-nowrap">
              Unassigned
            </span>
          );
        }
        return (
          <span
            className="block max-w-[160px] mx-auto truncate text-xs font-medium text-[var(--text-primary)]"
            title={rm}
          >
            {rm}
          </span>
        );
      },
    },
    {
      id: "prospect_status",
      accessorKey: "prospect_status",
      header: "Prospect Status",
      cell: ({ row }) => {
        const st = row.original.prospect_status;
        return (
          <TagBadge tone={getProspectStatusBadgeTone(st)} dot>
            {st}
          </TagBadge>
        );
      },
    },
    {
      id: "lead_source",
      accessorKey: "lead_source",
      header: "Lead Source",
      cell: ({ row }) => (
        <TagBadge tone="blue">{row.original.lead_source}</TagBadge>
      ),
    },
  ];

  if (!hideActivityColumn) {
    columns.push({
      id: "activity_type",
      accessorKey: "activity_type",
      header: "Activity & Meeting",
      cell: ({ row }) => {
        const activity = row.original.activity_type?.trim();
        return activity ? (
          <TagBadge tone="teal">{activity}</TagBadge>
        ) : (
          <span className="text-xs text-[var(--text-muted)] whitespace-nowrap">
            —
          </span>
        );
      },
    });
  }

  columns.push(
    {
      id: "stage_date",
      accessorKey: "created_at",
      header: dateHeader,
      cell: ({ row }) => {
        const rawDate = resolveStageDateValue(row.original, selectedStatus);
        return (
          <span className="text-xs text-[var(--text-secondary)] whitespace-nowrap tabular-nums">
            {rawDate ? formatDate(rawDate, "short") : "—"}
          </span>
        );
      },
    },
    {
      id: "rating",
      accessorKey: "star_count",
      header: "Rating",
      cell: ({ row }) => {
        const stars = Number(row.original.star_count ?? row.original.rating ?? 0);
        return (
          <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 whitespace-nowrap tabular-nums dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300">
            <Star className="h-3 w-3 fill-amber-400 text-amber-500 shrink-0" />
            <span>{stars} / 5</span>
          </span>
        );
      },
    },
    {
      id: "actions",
      header: () => <span className="block text-center">Actions</span>,
      cell: ({ row }) => (
        <TableActionButtons
          onPreview={() => onPreview(row.original)}
          onEdit={() => onOpenDetail(row.original)}
          editLabel="View"
        />
      ),
    }
  );

  return columns;
}
