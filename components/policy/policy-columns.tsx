"use client";

import React, { useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import type { DataTableFeatures } from "@/components/ui/data-table/data-table-features";
import { Button } from "@/components/ui/button";
import {
  SortableHeader,
  StatusToggleCell,
  TagBadge,
} from "@/components/ui/data-table/table-primitives";
import {
  copyPolicyText,
  formatPolicyAmount,
  formatPolicyDateEnIn,
  getPolicyStageBadge,
} from "@/helpers/policy.helper";
import type { PolicyActiveStatus, PolicyItem } from "@/types/policy";
import {
  Check,
  Copy,
  CopyPlus,
  Download,
  Eye,
  Loader2,
} from "lucide-react";

export const POLICY_COLUMN_DEFS: {
  id: string;
  label: string;
  defaultVisible: boolean;
}[] = [
  { id: "unique_code", label: "Policy / Code #", defaultVisible: true },
  { id: "created_at", label: "Date", defaultVisible: true },
  { id: "full_name", label: "Customer", defaultVisible: true },
  { id: "company_name", label: "Insurer", defaultVisible: true },
  { id: "product_name", label: "Product / Plan", defaultVisible: true },
  { id: "total_premium", label: "Premium", defaultVisible: true },
  { id: "rm_name", label: "Risk Manager", defaultVisible: true },
  { id: "current_status", label: "Stage", defaultVisible: true },
  { id: "status", label: "Status", defaultVisible: true },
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
      className="inline-flex h-5 w-5 items-center justify-center rounded text-[var(--text-muted)] transition-colors hover:bg-[var(--section-teal)] hover:text-[var(--teal-dark)] cursor-pointer"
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
  pendingStatusId,
  pendingCloneId,
  onViewDetails,
  onRequestStatusToggle,
  onRequestClone,
  onDownloadPdf,
}: {
  pendingStatusId: string | null;
  pendingCloneId: string | null;
  onViewDetails: (policy: PolicyItem) => void;
  onRequestStatusToggle: (
    policy: PolicyItem,
    nextStatus: PolicyActiveStatus
  ) => void;
  onRequestClone: (policy: PolicyItem) => void;
  onDownloadPdf: (policy: PolicyItem) => void;
}): ColumnDef<DataTableFeatures, PolicyItem, any>[] {
  return [
    {
      id: "unique_code",
      accessorKey: "unique_code",
      header: ({ column }) => (
        <SortableHeader
          label="Policy / Code #"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        />
      ),
      cell: ({ row }) => {
        const item = row.original;
        const primaryCode = item.policy_number || item.unique_code || "—";
        return (
          <div className="min-w-[145px] space-y-1 text-center">
            <div className="inline-flex items-center justify-center gap-1">
              <span className="font-mono text-xs font-semibold text-[var(--text-primary)] whitespace-nowrap">
                {primaryCode}
              </span>
              <CopyButton value={primaryCode} label="Policy number" />
            </div>
            <div className="flex flex-wrap items-center justify-center gap-1">
              {item.policy_number &&
                item.unique_code &&
                item.unique_code !== "—" && (
                  <span className="font-mono text-[10px] text-[var(--text-muted)]">
                    {item.unique_code}
                  </span>
                )}
              {item.is_manual && <TagBadge tone="teal">Manual</TagBadge>}
            </div>
          </div>
        );
      },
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
        <div className="whitespace-nowrap text-center space-y-0.5">
          <p className="text-xs font-medium text-[var(--text-primary)]">
            {formatPolicyDateEnIn(row.original.created_at)}
          </p>
          {row.original.policy_start_date && (
            <p className="text-[10px] text-[var(--text-muted)]">
              Start: {formatPolicyDateEnIn(row.original.policy_start_date)}
            </p>
          )}
        </div>
      ),
    },
    {
      id: "full_name",
      accessorKey: "full_name",
      header: ({ column }) => (
        <SortableHeader
          label="Customer"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        />
      ),
      cell: ({ row }) => {
        const item = row.original;
        return (
          <div className="min-w-[160px] space-y-0.5 text-center">
            <p className="font-medium text-[var(--text-primary)]">
              {item.full_name}
            </p>
            <div className="inline-flex items-center justify-center gap-1">
              <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                {item.mobile}
              </span>
              <CopyButton value={item.mobile} label="Mobile number" />
            </div>
          </div>
        );
      },
    },
    {
      id: "company_name",
      accessorKey: "company_name",
      header: "Insurer",
      cell: ({ row }) => {
        const item = row.original;
        return (
          <span className="text-xs font-medium text-[var(--text-primary)] whitespace-nowrap">
            {item.company_short_name || item.company_name || "—"}
          </span>
        );
      },
    },
    {
      id: "product_name",
      accessorKey: "product_name",
      header: "Product / Plan",
      cell: ({ row }) => {
        const item = row.original;
        return (
          <div className="min-w-[155px] space-y-0.5 text-center">
            {item.product_name ? (
              <p className="text-xs font-medium text-[var(--text-primary)]">
                {item.product_name}
              </p>
            ) : (
              <p className="text-xs italic text-[var(--text-muted)]">N/A</p>
            )}
            <p className="text-[11px] text-[var(--text-secondary)]">
              SI: {formatPolicyAmount(item.sum_insured)}
              {item.duration ? ` • ${item.duration}` : ""}
            </p>
          </div>
        );
      },
    },
    {
      id: "total_premium",
      accessorKey: "total_premium",
      header: "Premium",
      cell: ({ row }) => (
        <span className="text-xs font-semibold text-[var(--text-primary)] tabular-nums whitespace-nowrap">
          {formatPolicyAmount(row.original.total_premium)}
        </span>
      ),
    },
    {
      id: "rm_name",
      accessorKey: "rm_name",
      header: "Risk Manager",
      cell: ({ row }) => (
        <span className="text-xs text-[var(--text-secondary)] whitespace-nowrap">
          {row.original.rm_name || "—"}
        </span>
      ),
    },
    {
      id: "current_status",
      accessorKey: "current_status",
      header: "Stage",
      cell: ({ row }) => {
        const badge = getPolicyStageBadge(row.original.current_status);
        return (
          <TagBadge tone={badge.tone} dot>
            {badge.label}
          </TagBadge>
        );
      },
    },
    {
      id: "status",
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <StatusToggleCell
          status={row.original.status}
          isBusy={pendingStatusId === row.original.uuid}
          onToggle={(nextStatus) =>
            onRequestStatusToggle(row.original, nextStatus)
          }
        />
      ),
    },
    {
      id: "actions",
      header: () => <span className="block text-center">Actions</span>,
      cell: ({ row }) => {
        const item = row.original;
        const isCloning = pendingCloneId === item.uuid;

        return (
          <div
            className="flex items-center justify-center gap-1.5"
            onClick={(e) => e.stopPropagation()}
          >
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onViewDetails(item)}
              title="Preview policy details"
              className="h-8 gap-1 rounded-lg border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--teal-dark)] hover:border-[var(--teal)]/50 hover:bg-[var(--section-teal)]"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>View</span>
            </Button>

            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={isCloning}
              onClick={() => onRequestClone(item)}
              title="Clone policy"
              className="h-8 gap-1 rounded-lg px-2.5 text-xs font-medium"
            >
              {isCloning ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CopyPlus className="h-3.5 w-3.5" />
              )}
              <span>Clone</span>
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
