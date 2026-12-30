"use client";

import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { DataTablePagination } from "@/components/ui/data-table/data-table-pagination";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import { StatusDropdownCell } from "@/components/policy/status-dropdown-cell";
import {
  copyPolicyText,
  formatPolicyAmount,
  formatPolicyDateEnIn,
  getPolicyDisplayCode,
  getPolicyStageBadge,
} from "@/helpers/policy.helper";
import { sanitizeNonUuidText } from "@/lib/regex";
import type { PolicyItem, PolicyStatusAction } from "@/types/policy";
import { cn } from "@/lib/utils";
import {
  Calendar,
  Check,
  Copy,
  CopyPlus,
  Download,
  Inbox,
  Loader2,
  Phone,
  SquarePen,
  UserCheck,
} from "lucide-react";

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
  openingPolicyId?: string | null;
  canManageStatus?: boolean;
  onViewDetails: (policy: PolicyItem) => void;
  onRequestStatusToggle: (
    policy: PolicyItem,
    nextStatus: PolicyStatusAction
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
      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--section-teal)] hover:text-[var(--teal-dark)] cursor-pointer"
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
  openingPolicyId,
  canManageStatus = false,
  onViewDetails,
  onRequestStatusToggle,
  onRequestClone,
  onDownloadPdf,
}: PolicyMobileListProps) {
  return (
    <div className="space-y-3">
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <Card
              key={`mob-skel-${idx}`}
              className="border border-[var(--border)] bg-[var(--surface)]"
            >
              <CardContent className="p-3.5 space-y-2.5">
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
          ))}
        </div>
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
              Adjust your search or filters in the filter drawer.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {items.map((item, idx) => {
            const primaryCode = getPolicyDisplayCode(item);
            const cleanRmName = sanitizeNonUuidText(item.rm_name);
            const isCloning = pendingCloneId === item.uuid;
            const companyLabel =
              item.company_short_name || item.company_name || "—";
            const stage = getPolicyStageBadge(item.current_status);

            const isBajaj =
              item.is_bajaj ||
              item.company_type === "BAJAJ" ||
              `${item.company_short_name || ""} ${item.company_name || ""}`
                .toUpperCase()
                .includes("BAJAJ");
            const isGenerali =
              !isBajaj &&
              (item.company_type === "GENERALI_CENTRAL" ||
                `${item.company_short_name || ""} ${item.company_name || ""}`
                  .toUpperCase()
                  .includes("GENERALI"));

            const policyCodeColorClass = isBajaj
              ? "text-[#205F99] dark:text-sky-400"
              : isGenerali
                ? "text-[#C83E4D] dark:text-rose-400"
                : "text-[var(--primary)]";

            return (
              <Card
                key={`${item.uuid || item.id || "policy"}-${idx}`}
                onClick={() => onViewDetails(item)}
                className="flex flex-col border border-[var(--border)] bg-[var(--surface)] transition-all cursor-pointer hover:border-[var(--teal)]/45 active:scale-[0.995]"
              >
                <CardContent className="flex flex-1 flex-col justify-between p-3.5 space-y-2.5">
                  {/* Header Row: Policy Number + Company + Stage/Step */}
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1 min-w-0">
                          <span
                            title={primaryCode || undefined}
                            className={cn(
                              "font-mono text-xs font-bold truncate",
                              policyCodeColorClass
                            )}
                          >
                            {primaryCode || "—"}
                          </span>
                          {primaryCode && (
                            <MobileCopyChip
                              value={primaryCode}
                              label="Policy number"
                            />
                          )}
                        </div>
                        <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                          <Calendar className="h-3 w-3 shrink-0" />
                          <span>
                            {item.login_date
                              ? formatPolicyDateEnIn(item.login_date)
                              : formatPolicyDateEnIn(item.created_at)}
                          </span>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-1 shrink-0 max-w-[48%]">
                        <span
                          title={item.company_name || companyLabel}
                          className="text-[11px] font-semibold text-[var(--text-secondary)] truncate max-w-[130px]"
                        >
                          {companyLabel}
                        </span>
                        {item.step ? (
                          <TagBadge
                            tone="warning"
                            className="bg-amber-600 text-white border-amber-700 font-semibold dark:bg-amber-600 dark:text-white dark:border-amber-500"
                          >
                            {item.total_steps
                              ? `${item.step}/${item.total_steps}`
                              : item.step}
                          </TagBadge>
                        ) : (
                          <TagBadge tone={stage.tone} dot>
                            {stage.label}
                          </TagBadge>
                        )}
                      </div>
                    </div>

                    {/* Policy Holder & Product */}
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-[var(--text-primary)] leading-snug break-words">
                        {item.full_name}
                      </p>
                      <p className="text-xs text-[var(--text-body)] leading-relaxed line-clamp-2">
                        {item.product_name || "—"}
                        {item.business_type ? ` • ${item.business_type}` : ""}
                      </p>
                      <div
                        className="flex flex-wrap items-center gap-1.5 pt-0.5 text-xs text-[var(--text-secondary)]"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <span className="inline-flex items-center gap-1 min-w-0">
                          <UserCheck className="h-3 w-3 shrink-0 text-[var(--text-muted)]" />
                          <span className="text-[var(--text-muted)]">RM:</span>
                          <span
                            className={
                              cleanRmName
                                ? "font-medium text-[var(--text-primary)] truncate max-w-[140px]"
                                : "italic text-[var(--text-muted)]"
                            }
                          >
                            {cleanRmName || "Unassigned"}
                          </span>
                        </span>
                        {item.mobile && item.mobile !== "—" && (
                          <a
                            href={`tel:${item.mobile}`}
                            className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--background)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--teal)] hover:text-[var(--teal-dark)]"
                          >
                            <Phone className="h-2.5 w-2.5 text-[var(--teal)]" />
                            <span className="font-mono">{item.mobile}</span>
                          </a>
                        )}
                        {item.source && (
                          <TagBadge tone="neutral">{item.source}</TagBadge>
                        )}
                        {item.payment_mode && (
                          <TagBadge tone="blue">{item.payment_mode}</TagBadge>
                        )}
                      </div>
                    </div>

                    {/* Metrics Strip */}
                    <div className="grid grid-cols-2 gap-2 rounded-lg border border-[var(--border-light)] bg-[var(--background)] p-2.5">
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                          Category
                        </p>
                        <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                          {item.product_category_name || "—"}
                        </p>
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                          Premium
                        </p>
                        <p className="text-xs font-bold text-[var(--success)] tabular-nums truncate">
                          {formatPolicyAmount(item.total_premium)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Footer Action Bar */}
                  <div
                    className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-light)]"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <StatusDropdownCell
                      policy={item}
                      isBusy={pendingStatusId === item.uuid}
                      canManageStatus={canManageStatus}
                      onSelectStatus={onRequestStatusToggle}
                    />

                    <div className="flex items-center gap-1.5 ml-auto">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={Boolean(openingPolicyId)}
                        onClick={() => onViewDetails(item)}
                        className="h-8 gap-1 rounded-lg px-2.5 text-xs"
                      >
                        {openingPolicyId === item.uuid ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <SquarePen className="h-3.5 w-3.5" />
                        )}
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
          })}
        </div>
      )}

      {/* Mobile Pagination */}
      <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-xs">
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
