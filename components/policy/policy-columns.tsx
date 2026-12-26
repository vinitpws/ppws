"use client";

import React, { useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import type { DataTableFeatures } from "@/components/ui/data-table/data-table-features";
import { Button } from "@/components/ui/button";
import {
  SortableHeader,
  TagBadge,
} from "@/components/ui/data-table/table-primitives";
import { StatusDropdownCell } from "@/components/policy/status-dropdown-cell";
import {
  copyPolicyText,
  formatPolicyAmount,
  formatPolicyDateEnIn,
  getPolicyDisplayCode,
} from "@/helpers/policy.helper";
import { sanitizeNonUuidText } from "@/lib/regex";
import type { PolicyItem, PolicyStatusAction } from "@/types/policy";
import {
  Check,
  Copy,
  CopyPlus,
  Download,
  Loader2,
  SquarePen,
} from "lucide-react";

export const POLICY_COLUMN_DEFS: {
  id: string;
  label: string;
  defaultVisible: boolean;
}[] = [
    { id: "sr_no", label: "Sr.", defaultVisible: true },
    { id: "policy_number", label: "Policy Number", defaultVisible: true },
    { id: "full_name", label: "Policy Holder Name", defaultVisible: true },
    { id: "product_name", label: "Product Name", defaultVisible: true },
    { id: "product_category_name", label: "Category", defaultVisible: true },
    { id: "business_type", label: "Business Type", defaultVisible: true },
    { id: "rm_name", label: "Risk Manager", defaultVisible: true },
    { id: "login_date", label: "Login Date", defaultVisible: true },
    { id: "source", label: "Source", defaultVisible: true },
    { id: "step", label: "Step", defaultVisible: true },
    { id: "status", label: "Status", defaultVisible: true },
    { id: "total_premium", label: "Premium", defaultVisible: true },
    { id: "company_name", label: "Company", defaultVisible: true },
    { id: "payment_mode", label: "Payment", defaultVisible: true },
    { id: "clone", label: "Clone", defaultVisible: true },
  ];

function CopyButton({
  value,
  label,
}: {
  value: string;
  label: string;
}) {
  const [copied, setCopied] = useState(false);

  if (!value || value === "—") return null;

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const ok = await copyPolicyText(value, label);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    }
  };

  return (
    <button
      type="button"
      onClick={(e) => void handleCopy(e)}
      className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-[var(--text-muted)] transition-colors hover:bg-[var(--section-teal)] hover:text-[var(--teal-dark)] cursor-pointer"
      title={`Copy ${label}`}
      aria-label={`Copy ${label}`}
    >
      {copied ? (
        <Check className="h-3 w-3 text-[var(--success)]" />
      ) : (
        <Copy className="h-3 w-3" />
      )}
    </button>
  );
}

export function getPolicyColumns({
  pageIndex,
  pageSize,
  pendingStatusId,
  pendingCloneId,
  openingPolicyId,
  canManageStatus = false,
  onViewDetails,
  onRequestStatusToggle,
  onRequestClone,
  onDownloadPdf,
}: {
  pageIndex: number;
  pageSize: number;
  pendingStatusId: string | null;
  pendingCloneId: string | null;
  openingPolicyId?: string | null;
  canManageStatus?: boolean;
  onViewDetails: (policy: PolicyItem) => void;
  onRequestStatusToggle: (
    policy: PolicyItem,
    nextStatus: PolicyStatusAction
  ) => void;
  onRequestClone: (policy: PolicyItem) => void;
  onDownloadPdf: (policy: PolicyItem) => void;
}): ColumnDef<DataTableFeatures, PolicyItem, any>[] {
  return [
    {
      id: "sr_no",
      header: "Sr.",
      cell: ({ row }) => (
        <span className="inline-block min-w-[32px] text-xs font-medium text-[var(--text-secondary)] tabular-nums">
          {pageIndex * pageSize + row.index + 1}
        </span>
      ),
    },
    {
      id: "policy_number",
      accessorKey: "policy_number",
      header: ({ column }) => (
        <SortableHeader
          label="Policy Number"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        />
      ),
      cell: ({ row }) => {
        const item = row.original;
        const primaryCode = getPolicyDisplayCode(item);
        return (
          <div className="min-w-[125px] max-w-[165px] inline-flex items-center justify-center gap-1 whitespace-nowrap">
            {primaryCode ? (
              <>
                <span
                  title={primaryCode}
                  className="font-mono text-xs font-semibold text-[var(--text-primary)] truncate"
                >
                  {primaryCode}
                </span>
                <CopyButton value={primaryCode} label="Policy number" />
              </>
            ) : (
              <span className="text-xs text-[var(--text-muted)]">—</span>
            )}
          </div>
        );
      },
    },
    {
      id: "full_name",
      accessorKey: "full_name",
      header: ({ column }) => (
        <SortableHeader
          label="Policy Holder Name"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        />
      ),
      cell: ({ row }) => (
        <span
          title={row.original.full_name}
          className="inline-block min-w-[125px] max-w-[175px] truncate text-xs font-medium text-[var(--text-primary)] align-middle"
        >
          {row.original.full_name}
        </span>
      ),
    },
    {
      id: "product_name",
      accessorKey: "product_name",
      header: "Product Name",
      cell: ({ row }) =>
        row.original.product_name ? (
          <span
            title={row.original.product_name}
            className="inline-block min-w-[135px] max-w-[190px] truncate text-xs text-[var(--text-primary)] align-middle"
          >
            {row.original.product_name}
          </span>
        ) : (
          <span className="inline-block min-w-[100px] text-xs text-[var(--text-muted)]">
            —
          </span>
        ),
    },
    {
      id: "product_category_name",
      accessorKey: "product_category_name",
      header: "Category",
      cell: ({ row }) => (
        <span
          title={row.original.product_category_name || undefined}
          className="inline-block min-w-[82px] max-w-[120px] truncate text-xs font-medium uppercase text-[var(--text-secondary)] align-middle"
        >
          {row.original.product_category_name || "—"}
        </span>
      ),
    },
    {
      id: "business_type",
      accessorKey: "business_type",
      header: "Business Type",
      cell: ({ row }) => {
        const raw = row.original.business_type;
        const formatted = raw
          ? raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase()
          : "—";
        return (
          <span className="inline-block min-w-[85px] text-xs text-[var(--text-primary)] whitespace-nowrap">
            {formatted}
          </span>
        );
      },
    },
    {
      id: "rm_name",
      accessorKey: "rm_name",
      header: "Risk Manager",
      cell: ({ row }) => {
        const val = sanitizeNonUuidText(row.original.rm_name);
        return val ? (
          <span
            title={val}
            className="inline-block min-w-[115px] max-w-[165px] truncate text-xs font-medium text-[var(--text-primary)] align-middle"
          >
            {val}
          </span>
        ) : (
          <span className="inline-block min-w-[100px] text-xs italic text-[var(--text-muted)] whitespace-nowrap">
            Not Assigned
          </span>
        );
      },
    },
    {
      id: "login_date",
      accessorKey: "login_date",
      header: ({ column }) => (
        <SortableHeader
          label="Login Date"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        />
      ),
      cell: ({ row }) => {
        const rawDate = row.original.login_date;
        return (
          <span className="inline-block min-w-[92px] text-xs text-[var(--text-secondary)] whitespace-nowrap">
            {rawDate ? formatPolicyDateEnIn(rawDate) : "—"}
          </span>
        );
      },
    },
    {
      id: "source",
      accessorKey: "source",
      header: "Source",
      cell: ({ row }) => (
        <div className="min-w-[82px] flex justify-center">
          {row.original.source ? (
            <TagBadge tone="neutral">{row.original.source}</TagBadge>
          ) : (
            <span className="text-xs text-[var(--text-muted)]">—</span>
          )}
        </div>
      ),
    },
    {
      id: "step",
      accessorKey: "step",
      header: "Step",
      cell: ({ row }) => {
        const { step, total_steps } = row.original;
        return (
          <div className="min-w-[64px] flex justify-center">
            {step ? (
              <TagBadge tone="warning">
                {total_steps ? `${step}/${total_steps}` : step}
              </TagBadge>
            ) : (
              <span className="text-xs text-[var(--text-muted)]">—</span>
            )}
          </div>
        );
      },
    },
    {
      id: "status",
      accessorKey: "status",
      header: "Status",
      cell: ({ row, table }) => {
        const visibleRows = table.getRowModel().rows.length;
        const preferTop =
          visibleRows > 2 && row.index >= Math.max(0, visibleRows - 2);
        return (
          <div className="min-w-[116px] flex justify-center">
            <StatusDropdownCell
              policy={row.original}
              isBusy={pendingStatusId === row.original.uuid}
              canManageStatus={canManageStatus}
              preferTop={preferTop}
              onSelectStatus={onRequestStatusToggle}
            />
          </div>
        );
      },
    },
    {
      id: "total_premium",
      accessorKey: "total_premium",
      header: "Premium",
      cell: ({ row }) => {
        const val = row.original.total_premium;
        const formatted = formatPolicyAmount(val, "");
        return (
          <span
            className={
              formatted
                ? "inline-block min-w-[90px] text-xs font-semibold text-[var(--success)] tabular-nums whitespace-nowrap"
                : "inline-block min-w-[75px] text-xs text-[var(--text-muted)]"
            }
          >
            {formatted || "—"}
          </span>
        );
      },
    },
    {
      id: "company_name",
      accessorKey: "company_name",
      header: "Company",
      cell: ({ row }) => {
        const label =
          row.original.company_name || row.original.company_short_name || "—";
        return (
          <span
            title={label}
            className="inline-block min-w-[120px] max-w-[175px] truncate text-xs font-medium text-[var(--text-primary)] align-middle"
          >
            {label}
          </span>
        );
      },
    },
    {
      id: "payment_mode",
      accessorKey: "payment_mode",
      header: "Payment",
      cell: ({ row }) => (
        <div className="min-w-[84px] flex justify-center">
          {row.original.payment_mode ? (
            <TagBadge tone="blue">{row.original.payment_mode}</TagBadge>
          ) : (
            <span className="text-xs text-[var(--text-muted)]">—</span>
          )}
        </div>
      ),
    },
    {
      id: "clone",
      header: "Clone",
      cell: ({ row }) => {
        const item = row.original;
        const isCloning = pendingCloneId === item.uuid;
        return (
          <div
            className="min-w-[52px] flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={isCloning}
              onClick={() => onRequestClone(item)}
              title="Clone policy"
              aria-label="Clone policy"
              className="h-8 w-8 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--section-teal)] hover:text-[var(--teal-dark)]"
            >
              {isCloning ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CopyPlus className="h-3.5 w-3.5" />
              )}
            </Button>
          </div>
        );
      },
    },
    {
      id: "actions",
      header: () => <span className="block text-center">Actions</span>,
      cell: ({ row }) => {
        const item = row.original;
        const isOpening = openingPolicyId === item.uuid;
        return (
          <div
            className="min-w-[74px] flex items-center justify-center gap-1"
            onClick={(e) => e.stopPropagation()}
          >
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={Boolean(openingPolicyId)}
              onClick={() => onViewDetails(item)}
              title={
                item.company_type === "GENERALI_CENTRAL" ||
                  item.company_type === "BAJAJ"
                  ? item.policy_number
                    ? "Open policy stepper"
                    : "Resume proposal stepper"
                  : "View policy details"
              }
              aria-label={
                item.company_type === "GENERALI_CENTRAL" ||
                  item.company_type === "BAJAJ"
                  ? item.policy_number
                    ? "Open policy stepper"
                    : "Resume proposal stepper"
                  : "View policy details"
              }
              className="h-8 w-8 rounded-lg text-[var(--teal-dark)] hover:bg-[var(--section-teal)]"
            >
              {isOpening ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <SquarePen className="h-4 w-4" />
              )}
            </Button>

            {item.pdf_url && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => onDownloadPdf(item)}
                title="Download policy PDF"
                aria-label="Download policy PDF"
                className="h-8 w-8 rounded-lg text-[var(--primary)] hover:bg-[var(--section-blue)]"
              >
                <Download className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        );
      },
    },
  ];
}
