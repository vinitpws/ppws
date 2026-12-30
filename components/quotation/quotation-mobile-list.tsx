"use client";

import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { DataTablePagination } from "@/components/ui/data-table/data-table-pagination";
import {
  TagBadge,
  type TagBadgeTone,
} from "@/components/ui/data-table/table-primitives";
import {
  formatQuotationDateEnIn,
  getQuotationCompanyBadge,
} from "@/components/quotation/quotation-columns";
import { copyPolicyText, formatPolicyAmount } from "@/helpers/policy.helper";
import type { QuotationItem } from "@/types/quotation";
import { cn } from "@/lib/utils";
import {
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  Inbox,
  Loader2,
  Phone,
  ShieldCheck,
} from "lucide-react";

interface QuotationMobileListProps {
  items: QuotationItem[];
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
  startingPolicyId: string | null;
  onViewDetails: (quotation: QuotationItem) => void;
  onStartProposal: (quotation: QuotationItem) => void;
}

function getQuotationStatusMeta(status?: string): {
  label: string;
  tone: TagBadgeTone;
} {
  const upper = (status || "").trim().toUpperCase();
  if (upper === "SUBMITTED") return { label: "Submitted", tone: "success" };
  if (upper === "IN_PROCESS") return { label: "In Progress", tone: "warning" };
  if (upper === "LOST") return { label: "Lost", tone: "error" };
  if (!upper) return { label: "Active", tone: "neutral" };
  return { label: upper.replace(/_/g, " "), tone: "neutral" };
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

/**
 * Mobile and small-tablet card list for Quotations, matching the Policy mobile card layout.
 */
export function QuotationMobileList({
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
  startingPolicyId,
  onViewDetails,
  onStartProposal,
}: QuotationMobileListProps) {
  return (
    <div className="space-y-3">
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <Card
              key={`mob-quote-skel-${idx}`}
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
              Unable to load quotations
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
              No quotations found
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Adjust your search or status filter, or create a new quotation.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {items.map((item, idx) => {
            const primaryCode =
              item.unique_code && item.unique_code !== "—"
                ? item.unique_code
                : item.bajaj_qno || "";
            const isBusy = startingPolicyId === item.uuid;
            const companyBadge = getQuotationCompanyBadge(item);
            const companyLabel = companyBadge.label;
            const statusMeta = getQuotationStatusMeta(item.current_status);

            const productName = item.product_name?.trim() || "—";
            const rawPlan = (
              item.plan_name ||
              item.sub_product_name ||
              ""
            ).trim();
            const hasPlan =
              Boolean(rawPlan) &&
              rawPlan !== "—" &&
              rawPlan.toUpperCase() !== "N/A" &&
              rawPlan.toLowerCase() !== productName.toLowerCase();

            const quoteCodeColorClass = item.is_bajaj
              ? "text-[#205F99] dark:text-sky-400"
              : "text-[#C83E4D] dark:text-rose-400";

            const sumFormatted = formatPolicyAmount(item.sum_insured);
            const premiumFormatted = formatPolicyAmount(item.total_premium);
            const hasPremium = premiumFormatted !== "—";

            return (
              <Card
                key={`${item.uuid || item.id || "quote"}-${idx}`}
                onClick={() => onViewDetails(item)}
                className="flex flex-col border border-[var(--border)] bg-[var(--surface)] transition-all cursor-pointer hover:border-[var(--teal)]/45 active:scale-[0.995]"
              >
                <CardContent className="flex flex-1 flex-col justify-between p-3.5 space-y-2.5">
                  {/* Header Row: Quotation Code + Copy + Date + Company/Status */}
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1 min-w-0">
                          <span
                            title={primaryCode || undefined}
                            className={cn(
                              "font-mono text-xs font-bold truncate",
                              quoteCodeColorClass
                            )}
                          >
                            {primaryCode || "—"}
                          </span>
                          {primaryCode && (
                            <MobileCopyChip
                              value={primaryCode}
                              label="Quotation number"
                            />
                          )}
                        </div>
                        <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                          <Calendar className="h-3 w-3 shrink-0" />
                          <span>{formatQuotationDateEnIn(item.created_at)}</span>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-1 shrink-0 max-w-[48%]">
                        <span
                          title={item.company_name || companyLabel}
                          className="text-[11px] font-semibold text-[var(--text-secondary)] truncate max-w-[130px]"
                        >
                          {companyLabel}
                        </span>
                        <TagBadge tone={statusMeta.tone} dot>
                          {statusMeta.label}
                        </TagBadge>
                      </div>
                    </div>

                    {/* Customer Name, Product/Plan & Quick Chips */}
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-[var(--text-primary)] leading-snug break-words">
                        {item.full_name || "—"}
                      </p>
                      <p className="text-xs text-[var(--text-body)] leading-relaxed line-clamp-2">
                        {productName}
                        {hasPlan ? ` • Plan: ${rawPlan}` : ""}
                        {item.business_type ? ` • ${item.business_type}` : ""}
                      </p>
                      <div
                        className="flex flex-wrap items-center gap-1.5 pt-0.5 text-xs text-[var(--text-secondary)]"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {item.mobile && item.mobile !== "—" && (
                          <a
                            href={`tel:${item.mobile}`}
                            className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--background)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--teal)] hover:text-[var(--teal-dark)]"
                          >
                            <Phone className="h-2.5 w-2.5 text-[var(--teal)]" />
                            <span className="font-mono">{item.mobile}</span>
                          </a>
                        )}
                        <TagBadge tone={companyBadge.tone} dot>
                          {companyLabel}
                        </TagBadge>
                        {item.policy_type && (
                          <TagBadge tone="neutral">{item.policy_type}</TagBadge>
                        )}
                      </div>
                    </div>

                    {/* Metrics Strip */}
                    <div className="grid grid-cols-2 gap-2 rounded-lg border border-[var(--border-light)] bg-[var(--background)] p-2.5">
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                          Sum Insured
                        </p>
                        <p className="text-xs font-semibold text-[var(--text-primary)] tabular-nums truncate">
                          {sumFormatted}
                        </p>
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                          {hasPremium ? "Premium" : "Duration"}
                        </p>
                        <p
                          className={cn(
                            "text-xs tabular-nums truncate",
                            hasPremium
                              ? "font-bold text-[var(--success)]"
                              : "font-semibold text-[var(--text-primary)]"
                          )}
                        >
                          {hasPremium ? premiumFormatted : item.duration || "—"}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Footer Action Bar */}
                  <div
                    className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-light)]"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
                      {hasPremium && item.duration ? (
                        <TagBadge tone="neutral">{item.duration}</TagBadge>
                      ) : item.is_policy_start ? (
                        <span className="inline-flex items-center gap-1 text-[var(--success)] font-semibold">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Policy Started
                        </span>
                      ) : (
                        <TagBadge tone="neutral">
                          {item.members?.length
                            ? `${item.members.length} ${
                                item.members.length === 1 ? "Member" : "Members"
                              }`
                            : "Quick Quote Ready"}
                        </TagBadge>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 ml-auto">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => onViewDetails(item)}
                        className="h-8 gap-1 rounded-lg px-2.5 text-xs"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        View
                      </Button>
                      <Button
                        type="button"
                        variant={item.is_policy_start ? "secondary" : "teal"}
                        size="sm"
                        disabled={isBusy}
                        onClick={() => onStartProposal(item)}
                        className="h-8 gap-1 rounded-lg px-2.5 text-xs font-semibold"
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : item.is_policy_start ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5 text-[var(--success)]" />
                            <span>Started</span>
                          </>
                        ) : (
                          <>
                            <span>PROPOSAL</span>
                            <ArrowRight className="h-3 w-3" />
                          </>
                        )}
                      </Button>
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
