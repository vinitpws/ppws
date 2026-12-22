"use client";

import React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import type { DataTableFeatures } from "@/components/ui/data-table/data-table-features";
import {
  SortableHeader,
  TagBadge,
} from "@/components/ui/data-table/table-primitives";
import { Button } from "@/components/ui/button";
import { formatDisplayDate, formatInrCurrency } from "@/lib/utils/commission-status";
import type { CommissionRuleItem } from "@/types/commission";
import { Eye, Pencil, Trash2 } from "lucide-react";

export const COMMISSION_COLUMN_DEFS: {
  id: string;
  label: string;
  defaultVisible: boolean;
}[] = [
  { id: "sr_no", label: "Sr. No.", defaultVisible: true },
  { id: "company_name", label: "Company", defaultVisible: true },
  { id: "product_category_name", label: "Category", defaultVisible: true },
  { id: "product_name", label: "Product", defaultVisible: true },
  { id: "policy_type", label: "Policy Type", defaultVisible: true },
  { id: "percentage_type", label: "Rate / Mode", defaultVisible: true },
  { id: "year_split", label: "Split / Age", defaultVisible: true },
  { id: "status", label: "Status", defaultVisible: true },
  { id: "created_at", label: "Created At", defaultVisible: false },
];

export const COMMISSION_INITIAL_VISIBILITY: Record<string, boolean> =
  COMMISSION_COLUMN_DEFS.reduce<Record<string, boolean>>((acc, col) => {
    acc[col.id] = col.defaultVisible;
    return acc;
  }, {});

export function getRateSummaryText(rule: CommissionRuleItem): string {
  if (rule.percentage_type === "fix") {
    const first = rule.fix_percentage_range[0];
    if (!first) return "Fix (%)";
    const extra =
      rule.fix_percentage_range.length > 1
        ? ` (+${rule.fix_percentage_range.length - 1})`
        : "";
    return `${first.percentage}%${extra}`;
  }
  const first = rule.range_wise_percentage[0];
  if (!first) return "Range (%)";
  const extra =
    rule.range_wise_percentage.length > 1
      ? ` (+${rule.range_wise_percentage.length - 1})`
      : "";
  return `${first.range_percentage}% (${formatInrCurrency(first.range_from)}–${formatInrCurrency(first.range_to)})${extra}`;
}

export function getCommissionColumns({
  pageIndex = 0,
  pageSize = 10,
  onView,
  onEdit,
  onDelete,
  onPrefetch,
}: {
  pageIndex?: number;
  pageSize?: number;
  onView: (rule: CommissionRuleItem) => void;
  onEdit: (rule: CommissionRuleItem) => void;
  onDelete: (rule: CommissionRuleItem) => void;
  onPrefetch?: (uuid: string) => void;
}): ColumnDef<DataTableFeatures, CommissionRuleItem, any>[] {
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
      header: () => <SortableHeader label="Company" />,
      cell: ({ row }) => (
        <div className="min-w-[140px] max-w-[200px] mx-auto text-center">
          <p className="font-semibold text-[var(--text-primary)] truncate">
            {row.original.company_name || "—"}
          </p>
        </div>
      ),
    },
    {
      id: "product_category_name",
      accessorKey: "product_category_name",
      header: () => <SortableHeader label="Category" />,
      cell: ({ row }) => (
        <TagBadge tone="teal">
          {row.original.product_category_name || "—"}
        </TagBadge>
      ),
    },
    {
      id: "product_name",
      accessorKey: "product_name",
      header: () => <SortableHeader label="Product" />,
      cell: ({ row }) => (
        <span className="text-xs font-medium text-[var(--text-primary)] block max-w-[180px] mx-auto truncate">
          {row.original.product_name || "—"}
        </span>
      ),
    },
    {
      id: "policy_type",
      accessorKey: "policy_type",
      header: () => <SortableHeader label="Policy Type" />,
      cell: ({ row }) => (
        <TagBadge tone="blue">{row.original.policy_type || "NEW"}</TagBadge>
      ),
    },
    {
      id: "percentage_type",
      accessorKey: "percentage_type",
      header: () => <SortableHeader label="Rate / Mode" />,
      cell: ({ row }) => (
        <div className="flex flex-col items-center gap-0.5">
          <TagBadge
            tone={row.original.percentage_type === "fix" ? "success" : "warning"}
          >
            {row.original.percentage_type === "fix" ? "Fix %" : "Range %"}
          </TagBadge>
          <span className="text-[11px] font-medium text-[var(--text-secondary)] tabular-nums">
            {getRateSummaryText(row.original)}
          </span>
        </div>
      ),
    },
    {
      id: "year_split",
      header: () => <SortableHeader label="Split / Age" />,
      cell: ({ row }) => {
        const rule = row.original;
        return (
          <div className="flex flex-wrap items-center justify-center gap-1">
            {rule.is_split_commission && (
              <TagBadge tone="teal">Split</TagBadge>
            )}
            {rule.age_criteria && (
              <TagBadge tone="blue">Age ≤{rule.max_age}</TagBadge>
            )}
            {!rule.is_split_commission && !rule.age_criteria && (
              <span className="text-xs text-[var(--text-muted)]">Standard</span>
            )}
          </div>
        );
      },
    },
    {
      id: "status",
      accessorKey: "status",
      header: () => <SortableHeader label="Status" />,
      cell: ({ row }) => (
        <TagBadge
          tone={row.original.status === "ACTIVE" ? "success" : "error"}
          dot
        >
          {row.original.status}
        </TagBadge>
      ),
    },
    {
      id: "created_at",
      accessorKey: "created_at",
      header: () => <SortableHeader label="Created At" />,
      cell: ({ row }) => (
        <span className="text-xs text-[var(--text-secondary)] whitespace-nowrap">
          {formatDisplayDate(row.original.created_at)}
        </span>
      ),
    },
    {
      id: "actions",
      header: () => <SortableHeader label="Actions" />,
      cell: ({ row }) => {
        const item = row.original;
        return (
          <div
            className="flex items-center justify-center gap-1.5"
            onClick={(e) => e.stopPropagation()}
          >
            <Button
              type="button"
              variant="outline"
              size="sm"
              onMouseEnter={() => onPrefetch?.(item.uuid)}
              onClick={() => onView(item)}
              className="h-8 gap-1 rounded-lg border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--teal-dark)] hover:border-[var(--teal)]/50 hover:bg-[var(--section-teal)]"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>View</span>
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onMouseEnter={() => onPrefetch?.(item.uuid)}
              onClick={() => onEdit(item)}
              className="h-8 gap-1 rounded-lg px-2.5 text-xs font-medium"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>Edit</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onDelete(item)}
              className="h-8 gap-1 rounded-lg border-rose-200 bg-rose-50/70 px-2.5 text-xs font-medium text-[var(--error)] hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/30"
              title="Delete commission rule"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        );
      },
    },
  ];
}
