"use client";

import React from "react";
import type { ColumnDef } from "@tanstack/react-table";
import type { DataTableFeatures } from "@/components/ui/data-table/data-table-features";
import { Button } from "@/components/ui/button";
import {
  SortableHeader,
  TagBadge,
  type TagBadgeTone,
} from "@/components/ui/data-table/table-primitives";
import type { QuotationItem } from "@/types/quotation";
import { ArrowRight, CheckCircle2, FileText, Loader2 } from "lucide-react";

export const QUOTATION_COLUMN_DEFS: {
  id: string;
  label: string;
  defaultVisible: boolean;
}[] = [
    { id: "sr_no", label: "Sr. No.", defaultVisible: true },
    { id: "unique_code", label: "Quotation ", defaultVisible: true },
    { id: "created_at", label: "Date", defaultVisible: true },
    { id: "full_name", label: "Contact Name", defaultVisible: true },
    { id: "mobile", label: "Mobile", defaultVisible: true },
    { id: "product_name", label: "Product / Plan", defaultVisible: true },
    { id: "company_name", label: "Company", defaultVisible: true },
    { id: "sum_insured", label: "Sum Insured", defaultVisible: true },
    { id: "duration", label: "Duration", defaultVisible: true },
  ];

export function formatQuotationDateEnIn(input?: string): string {
  if (!input) return "—";
  const d = new Date(input);
  if (isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function getQuotationCompanyBadge(
  item: Pick<QuotationItem, "is_bajaj" | "company_name">
): { label: string; tone: TagBadgeTone } {
  if (item.is_bajaj) {
    return { label: "BAJAJ", tone: "blue" };
  }
  const upper = (item.company_name || "").trim().toUpperCase();
  if (!upper || upper === "—") {
    return { label: "N/A", tone: "neutral" };
  }
  if (upper.includes("GENERALI") || upper.includes("FUTURE")) {
    return { label: "GENERALI", tone: "error" };
  }
  return {
    label: upper.split(/\s+/)[0] || upper,
    tone: "teal",
  };
}

export function getQuotationColumns({
  pageIndex = 0,
  pageSize = 10,
  startingPolicyId,
  onViewDetails,
  onStartProposal,
}: {
  pageIndex?: number;
  pageSize?: number;
  startingPolicyId: string | null;
  onViewDetails: (row: QuotationItem) => void;
  onStartProposal: (row: QuotationItem) => void;
}): ColumnDef<DataTableFeatures, QuotationItem, any>[] {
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
      id: "unique_code",
      accessorKey: "unique_code",
      header: ({ column }) => (
        <SortableHeader
          label="Quotation"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        />
      ),
      cell: ({ row }) => (
        <span className="font-medium text-[var(--text-primary)] whitespace-nowrap">
          {row.original.unique_code || "—"}
        </span>
      ),
    },
    {
      id: "created_at",
      accessorKey: "created_at",
      header: ({ column }) => (
        <SortableHeader
          label="Date"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        />
      ),
      cell: ({ row }) => (
        <span className="text-xs text-[var(--text-secondary)] whitespace-nowrap">
          {formatQuotationDateEnIn(row.original.created_at)}
        </span>
      ),
    },
    {
      id: "full_name",
      accessorKey: "full_name",
      header: ({ column }) => (
        <SortableHeader
          label="Contact Name"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        />
      ),
      cell: ({ row }) => (
        <span
          className="block max-w-[165px] mx-auto truncate text-xs font-medium text-[var(--text-primary)]"
          title={row.original.full_name}
        >
          {row.original.full_name}
        </span>
      ),
    },
    {
      id: "mobile",
      accessorKey: "mobile",
      header: "Mobile",
      cell: ({ row }) => (
        <span className="font-mono text-xs text-[var(--text-primary)] whitespace-nowrap tabular-nums">
          {row.original.mobile}
        </span>
      ),
    },
    {
      id: "product_name",
      accessorKey: "product_name",
      header: "Product / Plan",
      cell: ({ row }) => {
        const productName = row.original.product_name?.trim() || "";
        const rawPlan = (
          row.original.plan_name ||
          row.original.sub_product_name ||
          ""
        ).trim();
        const hasPlan =
          Boolean(rawPlan) &&
          rawPlan !== "—" &&
          rawPlan.toUpperCase() !== "N/A" &&
          rawPlan.toLowerCase() !== productName.toLowerCase();

        return (
          <div className="min-w-[170px] max-w-[215px] mx-auto text-center space-y-0.5">
            {productName ? (
              <p
                className="truncate text-xs font-medium text-[var(--text-primary)]"
                title={productName}
              >
                {productName}
              </p>
            ) : (
              <p className="text-xs italic text-[var(--text-muted)]">N/A</p>
            )}
            {hasPlan && (
              <p
                className="truncate text-[11px] font-medium text-[var(--teal-dark)]"
                title={rawPlan}
              >
                Plan: {rawPlan}
              </p>
            )}
          </div>
        );
      },
    },
    {
      id: "company_name",
      accessorKey: "company_name",
      header: "Company",
      cell: ({ row }) => {
        const badge = getQuotationCompanyBadge(row.original);
        return (
          <TagBadge tone={badge.tone} dot>
            {badge.label}
          </TagBadge>
        );
      },
    },
    {
      id: "sum_insured",
      accessorKey: "sum_insured",
      header: "Sum Insured",
      cell: ({ row }) => {
        const raw = row.original.sum_insured;
        const num = Number(raw);
        const formatted =
          raw && !isNaN(num) && num > 0 ? `₹${num.toLocaleString("en-IN")}` : raw;
        return (
          <span className="text-xs font-medium text-[var(--text-primary)] whitespace-nowrap">
            {formatted || "—"}
          </span>
        );
      },
    },
    {
      id: "duration",
      accessorKey: "duration",
      header: "Duration",
      cell: ({ row }) => (
        <TagBadge tone="neutral">{row.original.duration || "—"}</TagBadge>
      ),
    },
    {
      id: "actions",
      header: () => <span className="block text-center">Actions</span>,
      cell: ({ row }) => {
        const item = row.original;
        const isBusy = startingPolicyId === item.uuid;
        return (
          <div
            className="flex items-center justify-center gap-1.5"
            onClick={(e) => e.stopPropagation()}
          >
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => onViewDetails(item)}
              className="h-8 gap-1 rounded-lg px-2.5 text-xs font-medium"
              title="View full quotation details"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>View</span>
            </Button>
            <Button
              type="button"
              variant={item.is_policy_start ? "secondary" : "teal"}
              size="sm"
              disabled={isBusy}
              onClick={() => onStartProposal(item)}
              className="h-8 gap-1 rounded-lg px-2.5 text-[11px] font-semibold whitespace-nowrap"
            >
              {isBusy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : item.is_policy_start ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-[var(--success)]" />
                  <span>Policy Started</span>
                </>
              ) : (
                <>
                  <span>PROPOSAL</span>
                  <ArrowRight className="h-3 w-3" />
                </>
              )}
            </Button>
          </div>
        );
      },
    },
  ];
}
