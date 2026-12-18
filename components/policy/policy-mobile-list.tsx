"use client";

import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { DataTablePagination } from "@/components/ui/data-table/data-table-pagination";
import {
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
  Calendar,
  Check,
  Copy,
  CopyPlus,
  Download,
  Eye,
  Inbox,
  Loader2,
  Phone,
  UserCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface PolicyMobileListProps {
  items: PolicyItem[];
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  errorMessage?: string;
  onRetry: () => void;
  pageIndex: number;
  pageSize: number;
  pageCount: number;
  totalItems: number;
  onPageChange: (idx: number) => void;
  onPageSizeChange: (size: number) => void;
  pendingStatusId: string | null;
  pendingCloneId: string | null;
  onViewDetails: (policy: PolicyItem) => void;
  onRequestStatusToggle: (
    policy: PolicyItem,
    nextStatus: PolicyActiveStatus
  ) => void;
  onRequestClone: (policy: PolicyItem) => void;
  onDownloadPdf: (policy: PolicyItem) => void;
}

function MobileCopyChip({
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
      className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--section-teal)] hover:text-[var(--teal-dark)] cursor-pointer"
      aria-label={`Copy ${label}`}
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 text-[var(--success)]" />
      ) : (
        <Copy className="h-3.5 w-3.5" />
      )}
    </button>
  );
}

export function PolicyMobileList({
  items,
  isLoading,
  isFetching,
  isError,
  errorMessage,
  onRetry,
  pageIndex,
  pageSize,
  pageCount,
  totalItems,
  onPageChange,
  onPageSizeChange,
  pendingStatusId,
  pendingCloneId,
  onViewDetails,
  onRequestStatusToggle,
  onRequestClone,
  onDownloadPdf,
}: PolicyMobileListProps) {
  return (
    <div className="space-y-3.5">
      {isLoading ? (
        Array.from({ length: 4 }).map((_, idx) => (
          <Card
            key={`mob-skel-${idx}`}
            className="border border-[var(--border)] bg-[var(--surface)]"
          >
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-5 w-20 rounded-md" />
              </div>
              <Skeleton className="h-5 w-44" />
              <div className="grid grid-cols-2 gap-2">
                <Skeleton className="h-10 w-full rounded-lg" />
                <Skeleton className="h-10 w-full rounded-lg" />
              </div>
              <Skeleton className="h-9 w-full rounded-lg" />
            </CardContent>
          </Card>
        ))
      ) : isError ? (
        <Card className="border border-[var(--border)] bg-[var(--surface)]">
          <CardContent className="py-10 px-5 text-center">
            <p className="text-sm font-semibold text-[var(--error)]">
              Unable to load policies
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {errorMessage || "Please check your API connection and try again."}
            </p>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={onRetry}
              className="mt-3"
            >
              Retry
            </Button>
          </CardContent>
        </Card>
      ) : items.length === 0 ? (
        <Card className="border border-[var(--border)] bg-[var(--surface)]">
          <CardContent className="py-12 px-5 flex flex-col items-center text-center">
            <Inbox className="h-8 w-8 text-[var(--text-muted)] mb-2" />
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              No policies found
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Adjust your search, insurer, or status filters, or create a manual policy.
            </p>
          </CardContent>
        </Card>
      ) : (
        items.map((item) => {
          const primaryCode = item.policy_number || item.unique_code || "—";
          const stageBadge = getPolicyStageBadge(item.current_status);
          const isCloning = pendingCloneId === item.uuid;

          return (
            <Card
              key={item.uuid || item.id}
              onClick={() => onViewDetails(item)}
              className={cn(
                "border border-[var(--border)] bg-[var(--surface)] transition-all cursor-pointer hover:border-[var(--teal)]/45 active:scale-[0.995]"
              )}
            >
              <CardContent className="p-4 space-y-3">
                {/* Header Row: Code + Insurer + Stage */}
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <span className="font-mono text-xs font-bold text-[var(--primary)] truncate">
                        {primaryCode}
                      </span>
                      <MobileCopyChip value={primaryCode} label="Policy number" />
                    </div>
                    <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                      <Calendar className="h-3 w-3 shrink-0" />
                      {formatPolicyDateEnIn(item.created_at)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0">
                    <span className="text-xs font-medium text-[var(--text-secondary)]">
                      {item.company_short_name || item.company_name}
                    </span>
                    <TagBadge tone={stageBadge.tone} dot>
                      {stageBadge.label}
                    </TagBadge>
                  </div>
                </div>

                {/* Customer & Product */}
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    {item.full_name}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-secondary)]">
                    <span className="inline-flex items-center gap-1 font-mono">
                      <Phone className="h-3 w-3 text-[var(--text-muted)]" />
                      {item.mobile}
                      <MobileCopyChip value={item.mobile} label="Mobile number" />
                    </span>
                    {item.rm_name && item.rm_name !== "—" && (
                      <span className="inline-flex items-center gap-1">
                        <UserCheck className="h-3 w-3 text-[var(--text-muted)]" />
                        {item.rm_name}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[var(--text-body)]">
                    {item.product_name || "Standard Plan"}
                    {item.duration ? ` • ${item.duration}` : ""}
                  </p>
                </div>

                {/* Metrics Strip */}
                <div className="grid grid-cols-2 gap-2 rounded-lg border border-[var(--border-light)] bg-[var(--background)] p-2.5">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Sum Insured
                    </p>
                    <p className="text-xs font-semibold text-[var(--text-primary)] tabular-nums">
                      {formatPolicyAmount(item.sum_insured)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Total Premium
                    </p>
                    <p className="text-xs font-bold text-[var(--teal-dark)] tabular-nums">
                      {formatPolicyAmount(item.total_premium)}
                    </p>
                  </div>
                </div>

                {/* Footer Action Bar */}
                <div
                  className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--border-light)]"
                  onClick={(e) => e.stopPropagation()}
                >
                  <StatusToggleCell
                    status={item.status}
                    isBusy={pendingStatusId === item.uuid}
                    onToggle={(nextStatus) =>
                      onRequestStatusToggle(item, nextStatus)
                    }
                  />

                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onViewDetails(item)}
                      className="h-8 gap-1 rounded-lg px-2.5 text-xs"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      View
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={isCloning}
                      onClick={() => onRequestClone(item)}
                      className="h-8 gap-1 rounded-lg px-2.5 text-xs"
                    >
                      {isCloning ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <CopyPlus className="h-3.5 w-3.5" />
                      )}
                      Clone
                    </Button>
                    {item.pdf_url && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => onDownloadPdf(item)}
                        aria-label="Download policy PDF"
                        className="h-8 w-8 rounded-lg text-[var(--primary)]"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })
      )}

      {/* Mobile Pagination */}
      <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
        <DataTablePagination
          pageIndex={pageIndex}
          pageSize={pageSize}
          pageCount={pageCount}
          totalItems={totalItems}
          canPreviousPage={pageIndex > 0}
          canNextPage={pageIndex + 1 < pageCount}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
          isLoading={isLoading || isFetching}
        />
      </div>
    </div>
  );
}
