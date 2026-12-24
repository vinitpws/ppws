"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import { Breadcrumb } from "@/components/layout/breadcrumb";
import { formatQuotationDateEnIn } from "@/components/quotation/quotation-columns";
import {
  QuotationDetailSections,
  QuotationDetailSkeleton,
} from "@/components/quotation/quotation-detail-sections";
import {
  readQuotationRouteState,
  useCreatePolicyMutation,
  useQuotationDetailQuery,
} from "@/queries/quotation/quotation.queries";
import { openPrintReportWindow } from "@/lib/utils/export";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Copy,
  Download,
  Phone,
  Printer,
  ReceiptText,
  ShieldCheck,
} from "lucide-react";
import {
  getQuotationCompanyPalette,
  formatInr,
} from "@/components/quotation/quotation-detail-sections";
import { getInitials } from "@/lib/formatters/string";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export function QuotationDetailClient() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const quotationId = typeof params?.id === "string" ? params.id : "";

  const detailQuery = useQuotationDetailQuery(quotationId);
  const createPolicyMutation = useCreatePolicyMutation();
  const quotation = detailQuery.data;

  const routeMeta = useMemo(
    () => (quotationId ? readQuotationRouteState(quotationId) : null),
    [quotationId]
  );

  if (detailQuery.isLoading) {
    return <QuotationDetailSkeleton />;
  }

  if (detailQuery.isError || !quotation) {
    return (
      <div className="p-3.5 sm:p-6 max-w-3xl mx-auto">
        <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-xs">
          <CardContent className="p-6 sm:p-10 text-center space-y-4">
            <ReceiptText className="mx-auto h-10 w-10 text-[var(--text-muted)]" />
            <h1 className="text-xl font-bold text-[var(--text-primary)]">
              Quotation not found
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              {detailQuery.isError
                ? (detailQuery.error as Error)?.message ||
                  "Unable to fetch this quotation record."
                : "The requested quotation record does not exist or may have been removed."}
            </p>
            <Link href="/admin/quotations">
              <Button className="gap-2">
                <ArrowLeft className="h-4 w-4" />
                Back to Quotation Dashboard
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const createdByName =
    routeMeta?.createdBy && routeMeta.createdBy !== "System"
      ? routeMeta.createdBy
      : quotation.created_by || "System";

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(quotation.unique_code);
      toast.success(`Copied quotation code: ${quotation.unique_code}`);
    } catch {
      toast.error("Unable to copy quotation code.");
    }
  };

  const handleExportSummary = () => {
    openPrintReportWindow({
      title: `Quotation ${quotation.unique_code} - Prime Wealth Care`,
      heading: `Quotation Summary — ${quotation.unique_code}`,
      subtitle: `${quotation.full_name} • ${quotation.company_name} • ${formatQuotationDateEnIn(quotation.created_at)}`,
      headers: [
        "Customer",
        "Mobile",
        "Product",
        "Company",
        "Sum Insured",
        "Duration",
        "Total Premium",
        "Status",
      ],
      bodyRowsHtml: `
        <tr>
          <td>${quotation.full_name}</td>
          <td>${quotation.mobile}</td>
          <td>${quotation.product_name || "N/A"}</td>
          <td>${quotation.is_bajaj ? "BAJAJ" : "GENERALI"}</td>
          <td>${quotation.sum_insured}</td>
          <td>${quotation.duration}</td>
          <td>${quotation.total_premium}</td>
          <td>${quotation.current_status}</td>
        </tr>`,
      hasRows: true,
    });
  };

  const handleStartProposal = async () => {
    if (quotation.is_policy_start && quotation.policy_uuid) {
      const target =
        quotation.company_type === "BAJAJ"
          ? `/admin/bajaj-proposal/${quotation.policy_uuid}?step=1`
          : `/admin/generali-central-proposal/${quotation.policy_uuid}?step=1`;
      router.push(target);
      return;
    }
    try {
      const result = await createPolicyMutation.mutateAsync({
        quotation_uuid: quotation.uuid,
        company_type: quotation.company_type,
      });
      toast.success("Proposal started successfully.");
      const target =
        quotation.company_type === "BAJAJ"
          ? `/admin/bajaj-proposal/${result.policy_uuid}?step=1`
          : `/admin/generali-central-proposal/${result.policy_uuid}?step=1`;
      router.push(target);
    } catch (err: any) {
      toast.error(err?.message || "Failed to start proposal.");
    }
  };

  const statusTone =
    quotation.current_status === "SUBMITTED"
      ? "success"
      : quotation.current_status === "LOST"
        ? "error"
        : "warning";

  const palette = getQuotationCompanyPalette(quotation.is_bajaj);

  return (
    <div className="flex flex-col min-h-full">
      {/* Enhanced Sticky Top Header */}
      <div className="sticky top-0 z-20 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-xs px-3.5 py-3 sm:px-5 sm:py-3.5 2xl:px-6 shadow-2xs space-y-2.5">
        <Breadcrumb
          items={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Quote", href: "/admin/quotations" },
            { label: "Quotation Dashboard", href: "/admin/quotations" },
            { label: quotation.unique_code || "Details" },
          ]}
        />
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 lg:gap-4">
          {/* Left: Back + Single-line Quotation Number + Badges */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => router.push("/admin/quotations")}
                className="h-8 px-2.5 text-xs gap-1 sm:gap-1.5 shrink-0"
              >
                <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span>Back</span>
              </Button>

              {/* Mobile-only right status pills on top line */}
              <div className="flex sm:hidden items-center gap-1.5 shrink-0">
                <span
                  className={cn(
                    "inline-flex items-center rounded-full border px-2 py-0.5 text-[10.5px] font-semibold",
                    palette.pillBorder,
                    palette.pillBg,
                    palette.pillText
                  )}
                >
                  {quotation.is_bajaj ? "BAJAJ" : "GENERALI"}
                </span>
                <TagBadge tone={statusTone} dot>
                  {quotation.current_status}
                </TagBadge>
              </div>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 min-w-0">
                <h1 className="font-mono text-[15px] sm:text-lg 2xl:text-xl font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap truncate">
                  {quotation.unique_code}
                </h1>
                <button
                  type="button"
                  onClick={() => void handleCopyCode()}
                  title="Copy quotation number"
                  aria-label="Copy quotation number"
                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--background)] text-[var(--text-secondary)] hover:border-[var(--teal)] hover:text-[var(--teal-dark)] transition-colors cursor-pointer"
                >
                  <Copy className="h-3 w-3" />
                </button>
                <div className="hidden sm:flex items-center gap-1.5 shrink-0">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                      palette.pillBorder,
                      palette.pillBg,
                      palette.pillText
                    )}
                  >
                    {quotation.is_bajaj ? "BAJAJ" : "GENERALI CENTRAL"}
                  </span>
                  <TagBadge tone={statusTone} dot>
                    {quotation.current_status}
                  </TagBadge>
                </div>
              </div>
              <p className="text-[11px] sm:text-xs text-[var(--text-secondary)] truncate mt-0.5">
                {quotation.full_name} • Created by {createdByName}
              </p>
            </div>
          </div>

          {/* Right: Single-Row Action Bar */}
          <div className="flex flex-nowrap items-center gap-1.5 sm:gap-2 w-full lg:w-auto overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleCopyCode()}
              className="h-8 px-2.5 text-[11.5px] sm:h-9 sm:px-3 sm:text-xs gap-1 sm:gap-1.5 whitespace-nowrap shrink-0"
            >
              <Copy className="h-3.5 w-3.5 shrink-0" />
              <span className="sm:hidden">Copy</span>
              <span className="hidden sm:inline">Copy Code</span>
            </Button>
            {quotation.pdf_url && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  window.open(quotation.pdf_url, "_blank", "noopener,noreferrer")
                }
                className="h-8 px-2.5 text-[11.5px] sm:h-9 sm:px-3 sm:text-xs gap-1 sm:gap-1.5 whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5 shrink-0" />
                <span className="sm:hidden">PDF</span>
                <span className="hidden sm:inline">Quotation PDF</span>
              </Button>
            )}
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleExportSummary}
              className="h-8 px-2.5 text-[11.5px] sm:h-9 sm:px-3 sm:text-xs gap-1 sm:gap-1.5 whitespace-nowrap shrink-0"
            >
              <Printer className="h-3.5 w-3.5 shrink-0" />
              <span className="sm:hidden">Summary</span>
              <span className="hidden sm:inline">Export Summary</span>
            </Button>
            <Button
              type="button"
              size="sm"
              isLoading={createPolicyMutation.isPending}
              onClick={() => void handleStartProposal()}
              className={cn(
                "ml-auto lg:ml-0 h-8 px-3 text-[11.5px] sm:h-9 sm:px-3.5 sm:text-xs gap-1 sm:gap-1.5 font-semibold border whitespace-nowrap shrink-0 shadow-xs",
                palette.buttonBg
              )}
            >
              {quotation.is_policy_start ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                  <span className="sm:hidden">Started</span>
                  <span className="hidden sm:inline">Policy Started</span>
                </>
              ) : (
                <>
                  <span className="sm:hidden">Proposal</span>
                  <span className="hidden sm:inline">Start Proposal</span>
                  <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      <div className="p-3.5 sm:p-5 2xl:p-6 space-y-4 sm:space-y-5 2xl:space-y-6">
        {/* Streamlined Executive Summary Banner (Key Details Only) */}
        <section
          className={cn(
            "relative overflow-hidden rounded-2xl p-4 sm:p-5 2xl:p-6 text-white shadow-md",
            palette.bannerGradient
          )}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/10 blur-2xl"
          />
          <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-6">
            <div className="space-y-3 min-w-0 flex-1">
              {/* Top Line: Insurer Label + Tenure Pill */}
              <div className="flex items-center justify-between lg:justify-start gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/85 truncate">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-white/90" />
                  <span className="truncate">{quotation.company_name}</span>
                </span>
                <span className="shrink-0 rounded-full bg-white/15 border border-white/20 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide">
                  {quotation.duration}
                </span>
              </div>

              {/* Customer Name + Plan Name */}
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-xl bg-white/15 border border-white/25 text-sm sm:text-base font-bold text-white shadow-xs">
                  {getInitials(quotation.full_name || "QT")}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg sm:text-2xl font-bold tracking-tight truncate">
                    {quotation.full_name}
                  </h2>
                  <p className="text-xs sm:text-sm font-medium text-white/90 truncate mt-0.5">
                    {quotation.product_name || "Health Plan"}
                    {quotation.sub_product_name &&
                    quotation.sub_product_name !== "—"
                      ? ` • ${quotation.sub_product_name}`
                      : ""}
                  </p>
                </div>
              </div>

              {/* Subtle Meta Line: Mobile + Quote Date */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11.5px] text-white/85">
                {quotation.mobile && quotation.mobile !== "—" && (
                  <a
                    href={`tel:${quotation.mobile}`}
                    className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
                  >
                    <Phone className="h-3 w-3 shrink-0" />
                    <span className="font-medium tabular-nums">
                      {quotation.mobile}
                    </span>
                  </a>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3 w-3 shrink-0" />
                  <span>
                    Quoted {formatQuotationDateEnIn(quotation.created_at)}
                  </span>
                </span>
              </div>
            </div>

            {/* Key Financials: Sum Insured & Total Premium */}
            <div className="grid grid-cols-2 sm:flex sm:flex-row gap-2.5 sm:gap-3 shrink-0">
              <div className="rounded-xl bg-black/20 backdrop-blur-xs border border-white/15 px-3.5 py-3 sm:px-4 sm:py-3.5 2xl:px-5 2xl:py-4 space-y-0.5 sm:min-w-[160px] 2xl:min-w-[175px]">
                <p className="text-[10px] sm:text-[11px] uppercase tracking-wider text-white/75 font-semibold">
                  Sum Insured
                </p>
                <p className="text-lg sm:text-xl font-bold tabular-nums">
                  {formatInr(quotation.sum_insured)}
                </p>
                <p className="text-[10.5px] text-white/80 truncate">
                  {quotation.policy_type || "Health Cover"}
                </p>
              </div>

              <div className="rounded-xl bg-white/15 backdrop-blur-xs border border-white/25 px-3.5 py-3 sm:px-4 sm:py-3.5 2xl:px-5 2xl:py-4 space-y-0.5 sm:min-w-[160px] 2xl:min-w-[175px]">
                <p className="text-[10px] sm:text-[11px] uppercase tracking-wider text-white/80 font-semibold">
                  Total Premium
                </p>
                <p className="text-lg sm:text-xl font-bold tabular-nums">
                  {formatInr(quotation.total_premium)}
                </p>
                <p className="text-[10.5px] text-white/85 truncate">
                  {quotation.members.length}{" "}
                  {quotation.members.length === 1 ? "Member" : "Members"} •{" "}
                  {quotation.duration}
                </p>
              </div>
            </div>
          </div>
        </section>

        <QuotationDetailSections
          quotation={quotation}
          createdByName={createdByName}
        />

        {/* Bottom-Right Action Footer */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 sm:px-5 shadow-2xs">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => router.push("/admin/quotations")}
            className="h-9 px-3.5 text-xs gap-1.5"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Quotations
          </Button>

          <Button
            type="button"
            size="default"
            isLoading={createPolicyMutation.isPending}
            onClick={() => void handleStartProposal()}
            className={cn(
              "h-10 px-5 text-xs sm:text-sm gap-2 font-semibold border shadow-xs sm:ml-auto",
              palette.buttonBg
            )}
          >
            {quotation.is_policy_start ? (
              <>
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>Open Policy Proposal</span>
              </>
            ) : (
              <>
                <span>Process To Proposal</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
