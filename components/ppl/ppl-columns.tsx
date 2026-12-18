"use client";

import React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import type { DataTableFeatures } from "@/components/ui/data-table/data-table-features";
import {
  TableActionButtons,
  TagBadge,
} from "@/components/ui/data-table/table-primitives";
import { formatDate } from "@/lib/formatters/date";
import type { PplProspect } from "@/types/ppl";

export const PPL_TOGGLEABLE_COLUMNS: { id: string; label: string }[] = [
  { id: "sr_no", label: "Sr. No." },
  { id: "name", label: "Prospect Name" },
  { id: "contact", label: "Mobile / Email" },
  { id: "lead_source", label: "Lead Source" },
  { id: "assigned_rm", label: "Assigned RM" },
  { id: "stage_step", label: "Current Stage / Step" },
  { id: "prospect_status", label: "Prospect Status" },
  { id: "created_at", label: "Created Date" },
];

export function getPplColumns({
  pageIndex,
  pageSize,
  onPreview,
  onOpenDetail,
}: {
  pageIndex: number;
  pageSize: number;
  onPreview: (prospect: PplProspect) => void;
  onOpenDetail: (prospect: PplProspect) => void;
}): ColumnDef<DataTableFeatures, PplProspect, any>[] {
  return [
    {
      id: "sr_no",
      header: "Sr. No.",
      cell: ({ row }) => (
        <span className="text-xs font-medium text-[var(--text-secondary)]">
          {pageIndex * pageSize + row.index + 1}
        </span>
      ),
    },
    {
      id: "name",
      accessorKey: "name",
      header: "Prospect Name",
      cell: ({ row }) => (
        <div className="min-w-[140px] text-center">
          <p className="font-medium text-[var(--text-primary)]">
            {row.original.name}
          </p>
          {row.original.city && (
            <p className="text-[11px] font-normal text-[var(--text-secondary)]">
              {row.original.city}
            </p>
          )}
        </div>
      ),
    },
    {
      id: "contact",
      header: "Mobile / Email",
      cell: ({ row }) => (
        <div className="min-w-[155px] space-y-0.5 text-center">
          <p className="text-xs font-normal text-[var(--text-primary)]">
            {row.original.mobile}
          </p>
          {row.original.email && row.original.email !== "—" && (
            <p className="text-[11px] font-normal text-[var(--text-secondary)] truncate max-w-[190px] mx-auto">
              {row.original.email}
            </p>
          )}
        </div>
      ),
    },
    {
      id: "lead_source",
      accessorKey: "lead_source",
      header: "Lead Source",
      cell: ({ row }) => (
        <TagBadge tone="blue">{row.original.lead_source}</TagBadge>
      ),
    },
    {
      id: "assigned_rm",
      accessorKey: "assigned_rm",
      header: "Assigned RM",
      cell: ({ row }) => (
        <span className="text-xs font-normal text-[var(--text-primary)]">
          {row.original.assigned_rm}
        </span>
      ),
    },
    {
      id: "stage_step",
      header: "Current Stage / Step",
      cell: ({ row }) => (
        <TagBadge tone="teal">
          <span>{row.original.current_stage}</span>
          <span className="opacity-75">
            Step {row.original.current_step}/{row.original.total_steps}
          </span>
        </TagBadge>
      ),
    },
    {
      id: "prospect_status",
      accessorKey: "prospect_status",
      header: "Prospect Status",
      cell: ({ row }) => {
        const st = row.original.prospect_status;
        const lower = st.toLowerCase();
        const tone =
          lower === "sell"
            ? "success"
            : lower === "closing"
              ? "blue"
              : "neutral";
        return (
          <TagBadge tone={tone} dot>
            {st}
          </TagBadge>
        );
      },
    },
    {
      id: "created_at",
      accessorKey: "created_at",
      header: "Created Date",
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
          onEdit={() => onOpenDetail(row.original)}
          editLabel="View"
        />
      ),
    },
  ];
}
