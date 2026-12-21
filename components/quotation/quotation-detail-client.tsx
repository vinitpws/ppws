"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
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
  CheckCircle2,
  Copy,
  Download,
  Mail,
  Phone,
  Printer,
  ReceiptText,
} from "lucide-react";
import { getQuotationCompanyPalette, formatInr } from "@/components/quotation/quotation-detail-sections";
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
      <div className="p-6 max-w-3xl mx-auto">
        <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-xs">
          <CardContent className="p-10 text-center space-y-4">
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
    try {
      const result = await createPolicyMutation.mutateAsync({
        quotation_uuid: quotation.uuid,
        company_type: quotation.company_type,
      });
      toast.success("Proposal started successfully.");
      const target =
        quotation.company_type === "BAJAJ"
          ? `/admin/bajaj-proposal/${result.policy_uuid}`
          : `/admin/generali-central-proposal/${result.policy_uuid}`;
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
      {/* Sticky Top Header */}
      <div className="sticky top-0 z-20 flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-6 py-4 shadow-2xs">
        <div className="flex items-center gap-3 min-w-0">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => router.push("/admin/quotations")}
            className="gap-1.5 shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-[var(--text-primary)] truncate">
                {quotation.unique_code}
              </h1>
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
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
            <p className="text-xs text-[var(--text-secondary)] truncate">
              {quotation.full_name} • Created by {createdByName}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void handleCopyCode()}
            className="gap-1.5"
          >
            <Copy className="h-3.5 w-3.5" />
            Copy Code
          </Button>
          {quotation.pdf_url && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                window.open(quotation.pdf_url, "_blank", "noopener,noreferrer")
              }
              className="gap-1.5"
            >
              <Download className="h-3.5 w-3.5" />
              Quotation PDF
            </Button>
          )}
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleExportSummary}
            className="gap-1.5"
          >
            <Printer className="h-3.5 w-3.5" />
            Export Summary
          </Button>
          <Button
            type="button"
            size="sm"
            isLoading={createPolicyMutation.isPending}
            onClick={() => void handleStartProposal()}
            className={cn("gap-1.5 font-semibold border", palette.buttonBg)}
          >
            {quotation.is_policy_start ? (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Policy Started
              </>
            ) : (
              <>
                Start Proposal
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
        </div>
      </div>

      <div className="p-6 space-y-6">
        {/* Flat Solid Company-Themed Summary Banner (Blue for Bajaj, Red for GC) */}
        <section
          className={cn("rounded-2xl p-6 text-white shadow-sm", palette.bannerBg)}
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={cn(
                    "rounded-md px-2.5 py-1 text-xs font-semibold",
                    palette.bannerInnerBg
                  )}
                >
                  {quotation.company_name}
                </span>
                <span className="rounded-md bg-white/15 px-2.5 py-1 text-xs font-semibold">
                  Product: {quotation.product_name || "N/A"}
                </span>
                <span className="rounded-md bg-white/15 px-2.5 py-1 text-xs font-semibold">
                  Tenure: {quotation.duration}
                </span>
                {quotation.sub_product_name &&
                  quotation.sub_product_name !== "—" && (
                    <span className="rounded-md bg-white/15 px-2.5 py-1 text-xs font-semibold">
                      Plan: {quotation.sub_product_name}
                    </span>
                  )}
              </div>

              <h2 className="text-2xl font-bold tracking-tight">
                {quotation.full_name}
              </h2>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5 text-xs text-white/90">
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5" />
                  {quotation.mobile}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5" />
                  {quotation.email}
                </span>
                {quotation.pincode && quotation.pincode !== "—" && (
                  <span>Pincode: {quotation.pincode}</span>
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 shrink-0">
              <div
                className={cn(
                  "rounded-xl px-5 py-4 space-y-1 min-w-[180px]",
                  palette.bannerInnerBg
                )}
              >
                <p className="text-[11px] uppercase tracking-wider text-white/80 font-medium">
                  Sum Insured
                </p>
                <p className="text-xl font-bold tabular-nums">
                  {formatInr(quotation.sum_insured)}
                </p>
                <p className="text-[11px] text-white/80">
                  Quoted on {formatQuotationDateEnIn(quotation.created_at)}
                </p>
              </div>

              <div
                className={cn(
                  "rounded-xl px-5 py-4 space-y-1 min-w-[180px]",
                  palette.bannerInnerBg
                )}
              >
                <p className="text-[11px] uppercase tracking-wider text-white/80 font-medium">
                  Total Premium
                </p>
                <p className="text-xl font-bold tabular-nums">
                  {formatInr(quotation.total_premium)}
                </p>
                <p className="text-[11px] text-white/80">
                  {quotation.members.length}{" "}
                  {quotation.members.length === 1 ? "Member" : "Members"} Covered
                </p>
              </div>
            </div>
          </div>
        </section>

        <QuotationDetailSections
          quotation={quotation}
          createdByName={createdByName}
        />
      </div>
    </div>
  );
}
