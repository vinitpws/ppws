"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { BrandLoaderOverlay } from "@/components/ui/dual-ring-loader";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/layout/page-header";
import { useQuickQuotePaths } from "@/components/quotation/quick/quick-quote-paths";
import { useCreatePolicyMutation } from "@/queries/quotation/quotation.queries";
import {
  clearTravelSession,
  downloadBajajTravelPdf,
  normalizeTravelCovers,
  readTravelPreviewSession,
  reconstructFormDataFromPayload,
  saveTravelFormDraft,
} from "@/queries/quotation/travel-quotation.queries";
import type {
  TravelPlanCoverItem,
  TravelPreviewSessionState,
} from "@/types/travel-quotation";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  Globe2,
  Hash,
  IndianRupee,
  Plane,
  Plus,
  ShieldCheck,
  Users,
} from "lucide-react";
import { toast } from "sonner";

function formatInr(val: number): string {
  return `₹${Math.round(Number(val) || 0).toLocaleString("en-IN")}`;
}

function formatPolicyTypeLabel(policyType?: string): string {
  return policyType === "FAMILY_FLOATER" ? "Family Floater" : "Individual";
}

function CoverBreakdownTable({
  title,
  items,
}: {
  title: string;
  items: TravelPlanCoverItem[];
}) {
  if (items.length === 0) return null;
  return (
    <div className="space-y-2">
      <h4 className="text-xs font-bold uppercase tracking-wider text-[#205F99] dark:text-sky-300">
        {title} ({items.length})
      </h4>
      <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)]/50 text-[var(--text-secondary)]">
              <th className="px-3 py-2 font-semibold">Benefit / Cover</th>
              <th className="px-3 py-2 font-semibold">Limit</th>
              <th className="px-3 py-2 font-semibold">Deductible</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, idx) => (
              <tr
                key={`${item.benefit}-${idx}`}
                className="border-b border-[var(--border-light)] last:border-0"
              >
                <td className="px-3 py-2 font-medium text-[var(--text-primary)]">
                  {item.benefit}
                </td>
                <td className="px-3 py-2 font-semibold text-[#205F99] dark:text-sky-300">
                  {item.limit}
                </td>
                <td className="px-3 py-2 text-[var(--text-secondary)]">
                  {item.deductible || "Nil"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/**
 * Preview summary view for generated Bajaj Travel quotations with top info badges,
 * trip & cover breakdown, click-to-copy Quotation No., PDF download, and Edit reconstruction.
 */
export function BajajTravelQuotationPreview({
  isPublicMode = false,
}: {
  isPublicMode?: boolean;
}) {
  const router = useRouter();
  const paths = useQuickQuotePaths(isPublicMode);
  const createPolicyMutation = useCreatePolicyMutation();
  const [mounted, setMounted] = useState(false);
  const [sessionState, setSessionState] =
    useState<TravelPreviewSessionState | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [copiedQuoteNo, setCopiedQuoteNo] = useState(false);

  useEffect(() => {
    setMounted(true);
    setSessionState(readTravelPreviewSession());
  }, []);

  const quoteData = useMemo(
    () => sessionState?.quoteData ?? sessionState?.preview?.quoteData ?? {},
    [sessionState]
  );
  const originalPayload = useMemo(
    () =>
      sessionState?.originalPayload ??
      sessionState?.preview?.originalPayload ??
      {},
    [sessionState]
  );

  const coverList = useMemo(
    () =>
      sessionState?.preview?.cover_list ??
      normalizeTravelCovers(quoteData?.cover_list),
    [sessionState, quoteData]
  );
  const optionalCoverList = useMemo(
    () =>
      sessionState?.preview?.optional_cover_list ??
      normalizeTravelCovers(quoteData?.optional_cover_list),
    [sessionState, quoteData]
  );

  if (!mounted) {
    return null;
  }

  if (!sessionState) {
    return (
      <div className="p-6">
        <EmptyState
          icon={<Plane className="h-6 w-6" />}
          title="No Travel Quotation Found"
          description="Your travel quotation session has expired or hasn't been generated yet."
          action={
            <Button
              type="button"
              variant="blue"
              onClick={() => router.push(paths.bajajTravelForm)}
              className="gap-1.5"
            >
              <Plus className="h-4 w-4" />
              Create Travel Quote
            </Button>
          }
        />
      </div>
    );
  }

  const { preview } = sessionState;
  const quotationNo = String(
    quoteData?.quotation_no ??
    quoteData?.quotationNo ??
    preview.quotationNo ??
    preview.travelRefNo ??
    "—"
  );
  const travelPlan = String(
    quoteData?.travel_plan ||
    originalPayload?.bajaj_json?.travel_plan ||
    preview.planName ||
    "—"
  );
  const areaPlan = String(
    quoteData?.area_plan ||
    originalPayload?.bajaj_json?.area_plan ||
    preview.geographicalCover ||
    "—"
  );
  const fromDate = String(
    quoteData?.fromDate ||
    originalPayload?.bajaj_json?.fromDate ||
    preview.startDate ||
    "—"
  );
  const toDate = String(
    quoteData?.toDate ||
    originalPayload?.bajaj_json?.toDate ||
    preview.endDate ||
    "—"
  );
  const destinationCountries: string[] = Array.isArray(
    originalPayload?.bajaj_json?.destination_country
  )
    ? originalPayload.bajaj_json.destination_country
    : preview.destinationCountry || [];

  const handleCopyQuotationNo = async () => {
    if (!quotationNo || quotationNo === "—") return;
    try {
      await navigator.clipboard.writeText(quotationNo);
      setCopiedQuoteNo(true);
      toast.success(`Quotation No. ${quotationNo} copied to clipboard.`);
      setTimeout(() => setCopiedQuoteNo(false), 2000);
    } catch {
      toast.error("Unable to copy Quotation No.");
    }
  };

  const handleEditQuotation = () => {
    const reconstructed = reconstructFormDataFromPayload(
      originalPayload,
      quoteData,
      sessionState.formData
    );
    if (reconstructed) {
      saveTravelFormDraft({
        formData: reconstructed,
        planLimits: sessionState.planLimits,
        originalPayload,
      });
    }
    router.push(`${paths.bajajTravelForm}?edit=1`);
  };

  const resolvedPolicyUuid = String(
    quoteData?.policy_uuid ?? quoteData?.policyUuid ?? ""
  ).trim();
  const resolvedQuotationUuid = String(
    quoteData?.quotation_uuid ??
    quoteData?.quotationUuid ??
    quoteData?.uuid ??
    ""
  ).trim();

  const handleProceedToProposal = async () => {
    if (resolvedPolicyUuid) {
      toast.success("Proposal initialized! Redirecting to Bajaj Proposal...");
      router.push(`/admin/bajaj-proposal/${resolvedPolicyUuid}?step=1`);
      return;
    }
    if (!resolvedQuotationUuid) {
      toast.error("Quotation UUID missing. Please re-submit quotation first.");
      return;
    }
    try {
      const res = await createPolicyMutation.mutateAsync({
        quotation_uuid: resolvedQuotationUuid,
        company_type: "BAJAJ",
      });
      toast.success("Proposal initialized! Redirecting to Bajaj Proposal...");
      router.push(`/admin/bajaj-proposal/${res.policy_uuid}?step=1`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to proceed to proposal.");
    }
  };

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      const { url, isBlob } = await downloadBajajTravelPdf({
        quotation_no: preview.quotationNo,
        travel_ref_no: preview.travelRefNo,
      });
      window.open(url, "_blank", "noopener,noreferrer");
      if (isBlob) {
        setTimeout(() => URL.revokeObjectURL(url), 60_000);
      }
      toast.success("Travel quotation PDF opened.");
    } catch (err: any) {
      toast.error(err?.message || "Unable to download travel PDF.");
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <div className="flex flex-col min-h-full">
      <BrandLoaderOverlay
        open={createPolicyMutation.isPending}
        text="Creating Bajaj Proposal..."
        subtext="Initializing policy & preparing proposer Step 1 details"
      />

      <PageHeader
        title="Bajaj Travel Quotation Preview"
        description="Review your travel plan coverage, geographical area, included benefits, and premium breakdown."
        breadcrumbHomeHref={paths.isPublic ? paths.quotationHome : "/dashboard"}
        breadcrumbs={
          paths.isPublic
            ? [
              { label: "Quick Quotation", href: paths.companySelect },
              { label: "Bajaj", href: paths.companySelect },
              { label: "Travel", href: `${paths.bajajTravelForm}?edit=1` },
              { label: "Preview" },
            ]
            : [
              { label: "Dashboard", href: "/dashboard" },
              { label: "Quote", href: "/admin/quotations" },
              { label: "Quick Quotation", href: paths.companySelect },
              { label: "Bajaj", href: paths.companySelect },
              { label: "Travel", href: `${paths.bajajTravelForm}?edit=1` },
              { label: "Preview" },
            ]
        }
        actions={
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleEditQuotation}
              className="gap-1.5"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Edit Quotation
            </Button>
            <Button
              type="button"
              variant="blue"
              size="sm"
              isLoading={downloadingPdf}
              onClick={handleDownloadPdf}
              className="gap-1.5"
            >
              <Download className="h-3.5 w-3.5" />
              Download PDF
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                clearTravelSession();
                router.push(paths.bajajTravelForm);
              }}
              className="gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" />
              New Quote
            </Button>
            {!paths.isPublic && (
              <Button
                type="button"
                size="sm"
                isLoading={createPolicyMutation.isPending}
                onClick={() => void handleProceedToProposal()}
                className="gap-1.5 bg-[#16845B] hover:bg-[#126b49] text-white font-semibold shadow-2xs whitespace-nowrap"
              >
                <span className="sm:hidden">Proposal</span>
                <span className="hidden sm:inline">Process To Proposal</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
              </Button>
            )}
          </div>
        }
      />

      <div className="p-4 sm:p-6 space-y-5">
        {/* 1. Top Info Badges Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Quotation No. (Click to Copy) */}
          <button
            type="button"
            onClick={handleCopyQuotationNo}
            disabled={!quotationNo || quotationNo === "—"}
            className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-left transition-colors hover:border-[#205F99] cursor-pointer disabled:cursor-default"
          >
            <div className="min-w-0">
              <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                <Hash className="h-3 w-3 text-[#205F99]" />
                Quotation No.
              </p>
              <p className="mt-1 truncate font-mono text-sm font-bold text-[var(--text-primary)]">
                {quotationNo}
              </p>
            </div>
            {quotationNo !== "—" && (
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAF3FA] text-[#205F99] dark:bg-sky-950/60 dark:text-sky-300">
                {copiedQuoteNo ? (
                  <Check className="h-4 w-4 text-[#16845B]" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </span>
            )}
          </button>

          {/* Travel Plan */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              <Plane className="h-3 w-3 text-[#205F99]" />
              Travel Plan
            </p>
            <p className="mt-1 truncate text-sm font-bold text-[var(--text-primary)]">
              {travelPlan}
            </p>
            <p className="text-[11px] text-[var(--text-secondary)]">
              Category: {preview.planCategory || "NON ACE"}
            </p>
          </div>

          {/* Geographical Cover */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              <Globe2 className="h-3 w-3 text-[#205F99]" />
              Geographical Cover
            </p>
            <p className="mt-1 truncate text-sm font-bold text-[var(--text-primary)]">
              {areaPlan}
            </p>
            <p className="text-[11px] text-[var(--text-secondary)]">
              {preview.numberOfDays} {preview.numberOfDays === 1 ? "Day" : "Days"}
            </p>
          </div>

          {/* Total Premium */}
          <div className="rounded-xl border border-[#BFDBFE] bg-[#EAF3FA] p-4 dark:border-sky-800 dark:bg-sky-950/50">
            <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[#205F99] dark:text-sky-300">
              <CheckCircle2 className="h-3 w-3" />
              Total Premium
            </p>
            <p className="mt-1 flex items-center gap-0.5 text-xl font-bold text-[#173F5F] dark:text-white tabular-nums">
              <IndianRupee className="h-4 w-4" />
              {formatInr(preview.totalPremium).replace("₹", "")}
            </p>
            <p className="text-[11px] text-[var(--text-secondary)]">
              Base: {formatInr(preview.basePremium)} • GST:{" "}
              {formatInr(preview.gstAmount)}
            </p>
          </div>
        </div>

        {/* 2. Trip & Journey Summary Card */}
        <Card className="border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
          <div className="flex items-center gap-2 border-b border-[var(--border-light)] pb-3">
            <ShieldCheck className="h-4 w-4 text-[#205F99]" />
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              Trip &amp; Journey Summary
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                Travel Plan
              </p>
              <p className="mt-1 font-bold text-[var(--text-primary)]">
                {travelPlan}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                Area Plan (Sub-Plan / Zone)
              </p>
              <p className="mt-1 font-bold text-[var(--text-primary)]">
                {areaPlan}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                Policy Type
              </p>
              <p className="mt-1 font-bold text-[var(--text-primary)]">
                {formatPolicyTypeLabel(preview.policyType)}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                Travel Dates
              </p>
              <p className="mt-1 flex items-center gap-1.5 font-bold text-[var(--text-primary)] tabular-nums">
                <CalendarDays className="h-3.5 w-3.5 text-[#205F99]" />
                <span>
                  {fromDate} to {toDate}
                </span>
              </p>
            </div>
          </div>

          {/* Destination Countries Tag Chips */}
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-secondary)] mb-2">
              Destination Countries
            </p>
            <div className="flex flex-wrap gap-1.5">
              {destinationCountries.length > 0 ? (
                destinationCountries.map((country) => (
                  <span
                    key={country}
                    className="inline-flex items-center gap-1 rounded-full border border-[#BFDBFE] bg-[#EAF3FA] px-2.5 py-1 text-xs font-semibold text-[#205F99] dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300"
                  >
                    <Globe2 className="h-3 w-3" />
                    {country}
                  </span>
                ))
              ) : (
                <span className="text-xs text-[var(--text-muted)]">—</span>
              )}
            </div>
          </div>

          {/* API Cover List / Optional Cover List Breakdown */}
          {(coverList.length > 0 || optionalCoverList.length > 0) && (
            <div className="space-y-4 border-t border-[var(--border-light)] pt-4">
              <CoverBreakdownTable
                title="Included Covers & Benefits"
                items={coverList}
              />
              <CoverBreakdownTable
                title="Optional Covers & Riders"
                items={optionalCoverList}
              />
            </div>
          )}
        </Card>

        {/* Travellers Table */}
        <Card className="border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#205F99]" />
            <h3 className="text-sm font-bold text-[var(--text-primary)]">
              Covered Travellers ({preview.travellers.length})
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[var(--border)] text-[var(--text-secondary)]">
                  <th className="py-2 pr-3 font-semibold">#</th>
                  <th className="py-2 pr-3 font-semibold">Name</th>
                  <th className="py-2 pr-3 font-semibold">Relation</th>
                  <th className="py-2 pr-3 font-semibold">Gender</th>
                  <th className="py-2 pr-3 font-semibold">DOB</th>
                  <th className="py-2 pr-3 font-semibold">Passport</th>
                  <th className="py-2 font-semibold">Role</th>
                </tr>
              </thead>
              <tbody>
                {preview.travellers.map((t, i) => (
                  <tr
                    key={t.id || i}
                    className="border-b border-[var(--border-light)] last:border-0"
                  >
                    <td className="py-2.5 pr-3 tabular-nums">{i + 1}</td>
                    <td className="py-2.5 pr-3 font-semibold text-[var(--text-primary)]">
                      {[t.title, t.firstName, t.middleName, t.lastName]
                        .filter(Boolean)
                        .join(" ")}
                    </td>
                    <td className="py-2.5 pr-3">{t.relation}</td>
                    <td className="py-2.5 pr-3">{t.gender}</td>
                    <td className="py-2.5 pr-3 tabular-nums">{t.dateOfBirth}</td>
                    <td className="py-2.5 pr-3 font-mono">{t.passportNumber}</td>
                    <td className="py-2.5">
                      {t.isHead ? (
                        <span className="rounded-full bg-[#EAF3FA] px-2 py-0.5 text-[10px] font-semibold text-[#205F99]">
                          Head of Family
                        </span>
                      ) : (
                        "Member"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Bottom Action Footer */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 sm:px-5 shadow-2xs">
          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => router.push(paths.companySelect)}
              className="w-full sm:w-auto h-9 px-3.5 text-xs gap-1.5 justify-center"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
              Back to Insurers
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleEditQuotation}
              className="w-full sm:w-auto h-9 px-3.5 text-xs gap-1.5 justify-center"
            >
              <Edit3 className="h-3.5 w-3.5 shrink-0" />
              Edit Quotation
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              isLoading={downloadingPdf}
              onClick={handleDownloadPdf}
              className="col-span-2 sm:col-span-1 w-full sm:w-auto h-9 px-3.5 text-xs gap-1.5 justify-center"
            >
              <Download className="h-3.5 w-3.5 shrink-0" />
              Download Quote
            </Button>
          </div>

          {!paths.isPublic && (
            <Button
              type="button"
              size="default"
              isLoading={createPolicyMutation.isPending}
              onClick={() => void handleProceedToProposal()}
              className="w-full sm:w-auto h-10 px-5 text-xs sm:text-sm gap-2 justify-center bg-[#0277BD] hover:bg-[#01579B] text-white font-semibold shadow-xs sm:ml-auto"
            >
              <span>Process To Proposal</span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
