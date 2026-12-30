"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AppSelect } from "@/components/ui/app-select";
import { BrandLoaderOverlay } from "@/components/ui/dual-ring-loader";
import { EmptyState } from "@/components/ui/empty-state";
import { Breadcrumb } from "@/components/layout/breadcrumb";
import { AgentDetailsPopup } from "@/components/quotation/quick/agent-details-popup";
import {
  BAJAJ_DURATION_OPTIONS,
  buildBajajEditFormData,
  buildQuickQuotationPayload,
  computeDefaultPolicyDates,
  extractBajajPremiums,
  normalizeBajajZone,
} from "@/components/quotation/quick/bajaj/bajaj-quick-validation";
import { MEDICAL_CONDITION_ITEMS } from "@/components/quotation/full/bajaj/bajaj-full.constants";
import { generateAndDownloadBajajQuotationPdf } from "@/components/quotation/quick/bajaj/bajaj-quick-pdf";
import { useQuickQuotePaths } from "@/components/quotation/quick/quick-quote-paths";
import {
  getQuotationSumInsured,
  parseBajajQuickQuoteResponse,
  readBajajPreviewSession,
  saveBajajFormDraft,
  saveBajajPreviewSession,
  useCreateQuickQuotationMutation,
} from "@/queries/quotation/quick-quotation.queries";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import type {
  BajajPreviewSessionState,
  BajajQuickFormValues,
  QuickQuoteAgentDetails,
} from "@/types/quick-quotation";
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Edit3,
  Hash,
  IndianRupee,
  MapPin,
  ReceiptText,
  Shield,
  ShieldCheck,
  Users,
} from "lucide-react";
import { toast } from "sonner";

function inr(n: number | string | undefined): string {
  const num = Number(String(n ?? 0).replace(/[₹,\s]/g, ""));
  if (!Number.isFinite(num)) return "₹0";
  return `₹${Math.round(num).toLocaleString("en-IN")}`;
}

function relationDisplayName(rel: string): string {
  const map: Record<string, string> = {
    SELF: "Self",
    SPOU: "Spouse",
    SPOUSE: "Spouse",
    SON: "Son",
    DAUG: "Daughter",
    DAUGHTER: "Daughter",
    FATH: "Father",
    FATHER: "Father",
    MOTH: "Mother",
    MOTHER: "Mother",
    BROTHER: "Brother",
    SISTER: "Sister",
    FATHER_IN_LAW: "Father-in-Law",
    MOTHER_IN_LAW: "Mother-in-Law",
    "GRAND-SON": "Grandson",
    "GRAND-DAUGHTER": "Granddaughter",
    UNCLE: "Uncle",
    AUNT: "Aunt",
  };
  const upper = (rel || "").toUpperCase();
  return map[upper] || upper || "Member";
}

export function BajajQuickQuotationPreviewClient({
  isPublicMode = false,
}: {
  isPublicMode?: boolean;
}) {
  const router = useRouter();
  const paths = useQuickQuotePaths(isPublicMode);
  const { user } = useAuth();
  const reQuoteMutation = useCreateQuickQuotationMutation();

  const [sessionState, setSessionState] =
    useState<BajajPreviewSessionState | null>(null);
  const [mounted, setMounted] = useState(false);
  const [membersExpanded, setMembersExpanded] = useState(true);
  const [agentPopupOpen, setAgentPopupOpen] = useState(false);
  const [reloadingSi, setReloadingSi] = useState(false);
  const [agentDetails, setAgentDetails] = useState<QuickQuoteAgentDetails>({
    name: "",
    phone: "",
    mobile: "",
    email: "",
    rmUuid: "",
    branch: "",
  });

  useEffect(() => {
    setMounted(true);
    setMembersExpanded(true);
    const saved = readBajajPreviewSession();
    if (saved) setSessionState(saved);
  }, []);

  useEffect(() => {
    if (!user) return;
    setAgentDetails((prev) => ({
      ...prev,
      name: prev.name || user.displayName || "",
      phone: prev.phone || user.phone || "",
      mobile: prev.mobile || user.phone || "",
      email: prev.email || user.email || "",
    }));
  }, [user]);

  const handleRecalculate = async (
    patch: Partial<BajajQuickFormValues>,
    nextSubProductUuid?: string
  ) => {
    if (!sessionState) return;
    const updatedForm: BajajQuickFormValues = {
      ...sessionState.formData,
      ...patch,
      members: patch.members ?? sessionState.formData.members,
    };

    let updatedSiOptions = sessionState.sumInsuredOptions;
    let nextSubProductName = sessionState.subProductName;

    if (
      nextSubProductUuid &&
      nextSubProductUuid !== sessionState.formData.sub_product_uuid
    ) {
      nextSubProductName =
        sessionState.subProducts.find((s) => s.uuid === nextSubProductUuid)
          ?.sub_product_name || sessionState.subProductName;

      setReloadingSi(true);
      try {
        const fetchedSi = await getQuotationSumInsured(nextSubProductUuid);
        if (fetchedSi.length > 0) {
          updatedSiOptions = fetchedSi;
          if (updatedForm.family_type === "INDIVIDUAL") {
            updatedForm.members = updatedForm.members.map((m) => {
              const memberExists = fetchedSi.some(
                (si) => si.value === m.sum_insured
              );
              return memberExists
                ? m
                : { ...m, sum_insured: fetchedSi[0].value };
            });
          } else {
            const exists = fetchedSi.some(
              (si) => si.value === updatedForm.sum_insured
            );
            if (!exists) {
              updatedForm.sum_insured = fetchedSi[0].value;
              updatedForm.members = updatedForm.members.map((m) => ({
                ...m,
                sum_insured: fetchedSi[0].value,
              }));
            }
          }
        }
      } catch {
        // Ignore SI fetch error fallback
      } finally {
        setReloadingSi(false);
      }
    }

    const targetSubProduct =
      sessionState.subProducts.find(
        (s) => s.uuid === (nextSubProductUuid || updatedForm.sub_product_uuid)
      ) || null;

    const updatedPayload = buildQuickQuotationPayload(
      updatedForm,
      sessionState.originalPayload,
      {
        subProductName: nextSubProductName,
        productCode: sessionState.productCode,
        subProductRaw: targetSubProduct?.raw,
      }
    );

    try {
      const rawResponse = await reQuoteMutation.mutateAsync(updatedPayload);
      const parsedQuote = parseBajajQuickQuoteResponse(rawResponse);

      if (parsedQuote.errorMessage) {
        toast.error(parsedQuote.errorMessage);
        return;
      }

      const nextSession: BajajPreviewSessionState = {
        ...sessionState,
        formData: updatedForm,
        originalPayload: updatedPayload,
        quotationData: rawResponse,
        parsedQuote,
        sumInsuredOptions: updatedSiOptions,
        subProductName: nextSubProductName,
        updatedAt: new Date().toISOString(),
      };

      setSessionState(nextSession);
      saveBajajPreviewSession(nextSession);
      saveBajajFormDraft({
        formData: updatedForm,
        originalPayload: updatedPayload,
      });
      toast.success("Bajaj quote updated successfully.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to update Bajaj quotation.");
    }
  };

  const handleEditQuote = () => {
    if (!sessionState) return;
    const editFormData = buildBajajEditFormData(sessionState);
    saveBajajFormDraft({
      formData: editFormData,
      originalPayload: sessionState.originalPayload,
    });
    router.push(`${paths.bajajForm}?edit=1`);
  };

  if (!mounted) {
    return null;
  }

  if (!sessionState) {
    return (
      <div className="p-3.5 sm:p-5 2xl:p-6 w-full">
        <Card className="border-[var(--border)] bg-[var(--surface)] p-6 sm:p-10 shadow-xs">
          <EmptyState
            title="No Bajaj Quick Quote Found"
            description="Your Bajaj quick quote is preserved per session. Create a new quote to inspect live premiums, riders & downloadable PDF."
            action={
              <Button
                type="button"
                variant="blue"
                size="sm"
                onClick={() => router.push(paths.companySelect)}
              >
                Create Quick Quotation
              </Button>
            }
          />
        </Card>
      </div>
    );
  }

  const pq = sessionState.parsedQuote;
  const premiums = extractBajajPremiums(pq);
  const sumInsuredOptions = sessionState.sumInsuredOptions;
  const isIndividual = sessionState.formData.family_type === "INDIVIDUAL";

  return (
    <div className="flex flex-col w-full">
      <BrandLoaderOverlay
        open={reQuoteMutation.isPending || reloadingSi}
        text="Recalculating Bajaj Quote..."
        subtext="Updating sum insured, plan variant & policy term premiums"
      />

      <div className="p-3 sm:p-4 2xl:p-6 w-full space-y-3.5 sm:space-y-4 2xl:space-y-5">
        <Breadcrumb
          homeHref={paths.isPublic ? paths.quotationHome : "/dashboard"}
          items={
            paths.isPublic
              ? [
                  { label: "Quick Quotation", href: paths.companySelect },
                  { label: "Bajaj", href: paths.companySelect },
                  { label: "Health", href: `${paths.bajajForm}?edit=1` },
                  { label: "Preview" },
                ]
              : [
                  { label: "Dashboard", href: "/dashboard" },
                  { label: "Quote", href: "/admin/quotations" },
                  { label: "Quick Quotation", href: paths.companySelect },
                  { label: "Bajaj", href: paths.companySelect },
                  { label: "Health", href: `${paths.bajajForm}?edit=1` },
                  { label: "Preview" },
                ]
          }
        />

        {/* Top Mobile/Desktop Back Strip (Outside Hero Banner) */}
        <div className="flex items-center justify-between gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => router.push(paths.companySelect)}
            className="h-8 sm:h-9 px-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold text-[var(--text-primary)] shadow-2xs hover:bg-[var(--surface-muted)] gap-1.5"
          >
            <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span>Back to Insurers</span>
          </Button>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#BFDBFE] dark:border-sky-900/60 bg-[#EAF3FA] dark:bg-sky-950/40 px-2.5 py-1 text-[11px] font-semibold text-[#0277BD] dark:text-sky-300">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#16845B]" />
            <span>{sessionState.formData.family_type} Quote Ready</span>
          </div>
        </div>

        {/* Hero Banner */}
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0277BD] via-[#0266A4] to-[#01579B] p-4 sm:px-5 sm:py-4 2xl:px-6 2xl:py-5 text-white shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-4">
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center justify-between lg:justify-start gap-2">
                <h1 className="text-base sm:text-lg 2xl:text-xl font-bold tracking-tight">
                  Bajaj Quick Quotation
                </h1>
                <span className="rounded-full bg-[#FACC15] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#173F5F] shrink-0">
                  QUICK QUOTE
                </span>
              </div>

              <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center gap-1.5 w-full text-[11px] sm:text-xs text-white/95">
                <span className="rounded-md bg-white/15 px-2.5 py-1 font-mono font-medium text-center truncate sm:w-auto">
                  Ref: {pq.quotationNumber || pq.transactionId || "LIVE QUOTE"}
                </span>
                <span
                  title={sessionState.productName}
                  className="rounded-md bg-white/15 px-2.5 py-1 font-medium text-center truncate sm:w-auto"
                >
                  {sessionState.productName}
                </span>
                {sessionState.subProductName && (
                  <span
                    title={sessionState.subProductName}
                    className="col-span-2 sm:col-span-1 rounded-md bg-white/15 px-2.5 py-1 font-medium text-center truncate sm:w-auto"
                  >
                    {sessionState.subProductName}
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 lg:flex lg:flex-nowrap items-center gap-2 w-full lg:w-auto shrink-0">
              <Button
                type="button"
                size="sm"
                onClick={handleEditQuote}
                className="w-full lg:w-auto h-9 px-3 text-xs gap-1.5 justify-center bg-white text-[#0277BD] hover:bg-[#EAF3FA] font-semibold border-0 shadow-2xs whitespace-nowrap"
              >
                <Edit3 className="h-3.5 w-3.5 shrink-0" />
                <span className="sm:hidden">Edit</span>
                <span className="hidden sm:inline">Edit Quotation</span>
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => setAgentPopupOpen(true)}
                className="w-full lg:w-auto h-9 px-3 text-xs gap-1.5 justify-center bg-[#176B64] hover:bg-[#10534E] text-white border border-white/25 font-semibold shadow-2xs whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5 shrink-0" />
                <span className="sm:hidden">Download PDF</span>
                <span className="hidden sm:inline">Download Quote</span>
              </Button>
            </div>
          </div>
        </section>

        {/* Mobile Quick Payable Highlight (Immediate Visibility on Phones) */}
        <div className="xl:hidden rounded-2xl border border-[#BFDBFE] dark:border-sky-900/60 bg-gradient-to-r from-[#EAF3FA] to-white dark:from-sky-950/35 dark:to-[var(--surface)] px-4 py-3 flex items-center justify-between gap-3 shadow-2xs">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#01579B] dark:text-sky-300">
              Final Payable ({sessionState.formData.duration}{" "}
              {Number(sessionState.formData.duration) === 1 ? "Yr" : "Yrs"})
            </p>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-extrabold text-[#0277BD] dark:text-sky-400 tabular-nums">
                {inr(premiums.finalPremium)}
              </span>
              {premiums.discountAmount > 0 && (
                <span className="text-[11px] font-semibold text-[#16845B]">
                  Saved {inr(premiums.discountAmount)}
                </span>
              )}
            </div>
          </div>
          <a
            href="#bajaj-premium-summary"
            className="shrink-0 rounded-xl bg-[#0277BD] px-3 py-1.5 text-[11px] font-bold text-white shadow-2xs hover:bg-[#01579B] transition-colors"
          >
            Breakdown
          </a>
        </div>

        {/* 4-Card KPI Strip (2x2 on mobile, 4-col on desktop/13" MacBook) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5 2xl:gap-4">
          <div data-kpi-card="icon-left" className="flex items-center gap-2.5 sm:gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 sm:px-4 sm:py-3.5 shadow-2xs">
            <span data-kpi-icon="" className="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF3FA] dark:bg-sky-950/50 text-[#0277BD] dark:text-sky-400">
              <Hash className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] truncate">
                Quotation No.
              </p>
              <p className="mt-0.5 text-xs sm:text-sm font-bold text-[var(--text-primary)] font-mono truncate">
                {pq.quotationNumber || "—"}
              </p>
            </div>
          </div>

          <div data-kpi-card="icon-left" className="flex items-center gap-2.5 sm:gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 sm:px-4 sm:py-3.5 shadow-2xs">
            <span data-kpi-icon="" className="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF3FA] dark:bg-sky-950/50 text-[#0277BD] dark:text-sky-400">
              <ReceiptText className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] truncate">
                Transaction ID
              </p>
              <p className="mt-0.5 text-xs sm:text-sm font-bold text-[var(--text-primary)] font-mono truncate">
                {pq.transactionId || pq.quotationNumber || "—"}
              </p>
            </div>
          </div>

          <div data-kpi-card="icon-left" className="flex items-center gap-2.5 sm:gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 sm:px-4 sm:py-3.5 shadow-2xs">
            <span data-kpi-icon="" className="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF3FA] dark:bg-sky-950/50 text-[#0277BD] dark:text-sky-400">
              <Shield className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] truncate">
                Company
              </p>
              <p className="mt-0.5 text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate">
                BAJAJ GENERAL
              </p>
            </div>
          </div>

          <div data-kpi-card="icon-left" className="flex items-center gap-2.5 sm:gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 sm:px-4 sm:py-3.5 shadow-2xs">
            <span data-kpi-icon="" className="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF3FA] dark:bg-sky-950/50 text-[#0277BD] dark:text-sky-400">
              <Users className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] truncate">
                Members
              </p>
              <p className="mt-0.5 text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate">
                {sessionState.formData.members.length} Insured{" "}
                {sessionState.formData.members.length === 1
                  ? "Member"
                  : "Members"}
              </p>
            </div>
          </div>
        </div>

        {/* Middle Row: Balanced Two-Column Layout */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-5 items-start">
          {/* LEFT COLUMN (7 cols): Interactive Controls + Coverage/Waiting/Plan Features Grid + Active Riders */}
          <div className="xl:col-span-7 space-y-4 sm:space-y-5">
            {/* Card 1: Quick Controls (Floater SI, Plan Selector, Policy Term) */}
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 2xl:p-6 space-y-4 sm:space-y-5 shadow-2xs">
              {sessionState.formData.family_type === "FAMILY" &&
                sumInsuredOptions.length > 0 && (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                        Select Sum Insured
                      </h3>
                      <span className="text-[11px] text-[var(--text-muted)]">
                        Tap to recalculate
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-2.5">
                      {sumInsuredOptions.map((si) => {
                        const active =
                          si.value === sessionState.formData.sum_insured;
                        return (
                          <button
                            key={si.uuid}
                            type="button"
                            onClick={() =>
                              void handleRecalculate({
                                sum_insured: si.value,
                                members: sessionState.formData.members.map(
                                  (m) => ({
                                    ...m,
                                    sum_insured: si.value,
                                  })
                                ),
                              })
                            }
                            className={cn(
                              "rounded-xl border px-3 py-2.5 text-xs sm:text-[13px] font-semibold transition-all cursor-pointer tabular-nums",
                              active
                                ? "border-[#0277BD] bg-[#0277BD] text-white shadow-xs"
                                : "border-[var(--border)] bg-[var(--surface-muted)]/35 text-[var(--text-primary)] hover:border-[#0277BD] hover:bg-[#EAF3FA] dark:hover:bg-sky-950/30"
                            )}
                          >
                            {si.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                    Policy Term (Years)
                  </h3>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    Tap to recalculate
                  </span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 sm:gap-2.5">
                  {BAJAJ_DURATION_OPTIONS.map((opt) => {
                    const active = opt.value === sessionState.formData.duration;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          const dates = computeDefaultPolicyDates(
                            Number(opt.value) || 1
                          );
                          void handleRecalculate({
                            duration:
                              opt.value as BajajQuickFormValues["duration"],
                            policy_start_date: dates.policy_start_date,
                            policy_end_date: dates.policy_end_date,
                          });
                        }}
                        className={cn(
                          "rounded-xl border px-2.5 py-2.5 text-xs sm:text-[13px] font-semibold transition-all cursor-pointer",
                          active
                            ? "border-[#0277BD] bg-[#0277BD] text-white shadow-xs"
                            : "border-[var(--border)] bg-[var(--surface-muted)]/35 text-[var(--text-primary)] hover:border-[#0277BD] hover:bg-[#EAF3FA] dark:hover:bg-sky-950/30"
                        )}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Card 2: Structured Policy Coverage, Waiting Periods & Plan Features Grid */}
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 2xl:p-6 space-y-3.5 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EAF3FA] dark:bg-sky-950/50 text-[#0277BD] dark:text-sky-400">
                    <Shield className="h-4 w-4" />
                  </span>
                  <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                    Policy Coverage, Waiting Periods &amp; Location
                  </h3>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full border border-[#BFDBFE] bg-[#EAF3FA]/80 px-2.5 py-0.5 text-[10.5px] font-bold text-[#0277BD] dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-300">
                  <MapPin className="h-3 w-3 shrink-0" />
                  {[
                    sessionState.formData.pincode,
                    normalizeBajajZone(sessionState.formData.zone),
                  ]
                    .filter(Boolean)
                    .join(" • ")}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/35 px-3.5 py-2.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] block">
                    Business Type
                  </span>
                  <span className="mt-1 block font-bold text-[var(--text-primary)]">
                    {sessionState.formData.business_type}
                  </span>
                </div>

                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/35 px-3.5 py-2.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] block">
                    Plan &amp; Cover Type
                  </span>
                  <span className="mt-1 block font-bold text-[var(--text-primary)] truncate">
                    {sessionState.subProductName || "Plan 9"} •{" "}
                    {isIndividual ? "Individual" : "Family Floater"}
                  </span>
                </div>

                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/35 px-3.5 py-2.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] block">
                    Policy Period
                  </span>
                  <span className="mt-1 inline-flex items-center gap-1 font-bold text-[var(--text-primary)]">
                    <CalendarClock className="h-3.5 w-3.5 shrink-0 text-[#0277BD] dark:text-sky-400" />
                    <span className="truncate">
                      {sessionState.formData.policy_start_date &&
                      sessionState.formData.policy_end_date
                        ? `${sessionState.formData.policy_start_date} – ${sessionState.formData.policy_end_date}`
                        : `${sessionState.formData.duration} Year(s)`}
                    </span>
                  </span>
                </div>

                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/35 px-3.5 py-2.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] block">
                    Location &amp; City
                  </span>
                  <span className="mt-1 block font-bold text-[var(--text-primary)] truncate">
                    {[
                      sessionState.formData.city,
                      sessionState.formData.state,
                      sessionState.formData.pincode,
                    ]
                      .filter(Boolean)
                      .join(", ") || "—"}
                  </span>
                </div>

                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/35 px-3.5 py-2.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] block">
                    Room Rent Limit
                  </span>
                  <span className="mt-1 block font-bold text-[var(--text-primary)]">
                    {sessionState.formData.roomRent || "Actual"}
                  </span>
                </div>

                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/35 px-3.5 py-2.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] block">
                    Payment Mode
                  </span>
                  <span className="mt-1 block font-bold text-[var(--text-primary)]">
                    {(sessionState.formData.payment_frequency || "FULL") === "FULL"
                      ? "One-Time (Full)"
                      : String(sessionState.formData.payment_frequency).replace(
                          "_",
                          "-"
                        )}
                  </span>
                </div>

                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/35 px-3.5 py-2.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] block">
                    PED Waiting Period
                  </span>
                  <span className="mt-1 block font-bold text-[var(--text-primary)]">
                    {sessionState.formData.ped_waiting_period || "36"} Months
                  </span>
                </div>

                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/35 px-3.5 py-2.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] block">
                    Pre / Post Hospitalization
                  </span>
                  <span className="mt-1 block font-bold text-[var(--text-primary)]">
                    {sessionState.formData.pre_hospitalization_expense || "60"} /{" "}
                    {sessionState.formData.post_hospitalization_expense || "90"} Days
                  </span>
                </div>

                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/35 px-3.5 py-2.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] block">
                    Specific Disease Waiting
                  </span>
                  <span className="mt-1 block font-bold text-[var(--text-primary)]">
                    {sessionState.formData.specific_disease_waiting_period || "12"}{" "}
                    Months
                  </span>
                </div>

                {sessionState.formData.voluntary_co_pay &&
                  sessionState.formData.voluntary_co_pay !== "Not Applicable" && (
                    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/35 px-3.5 py-2.5">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] block">
                        Voluntary Co-Pay
                      </span>
                      <span className="mt-1 block font-bold text-[var(--text-primary)]">
                        {sessionState.formData.voluntary_co_pay}
                      </span>
                    </div>
                  )}

                {sessionState.formData.deductible &&
                  Number(sessionState.formData.deductible) > 0 && (
                    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/35 px-3.5 py-2.5">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] block">
                        Aggregate Deductible
                      </span>
                      <span className="mt-1 block font-bold text-[var(--text-primary)]">
                        {inr(sessionState.formData.deductible)}
                      </span>
                    </div>
                  )}

                {sessionState.formData.cumulative_bonus_options &&
                  sessionState.formData.cumulative_bonus_options !==
                    "Not Applicable" &&
                  sessionState.formData.cumulative_bonus_options !== "NA" && (
                    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/35 px-3.5 py-2.5">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] block">
                        Cumulative Bonus
                      </span>
                      <span className="mt-1 block font-bold text-[var(--text-primary)]">
                        {sessionState.formData.cumulative_bonus_options}
                      </span>
                    </div>
                  )}
              </div>
            </div>

            {/* Card 3: Active Riders & Add-On Covers */}
            {sessionState.selectedRiderLabels.length > 0 && (
              <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 2xl:p-6 space-y-3 shadow-2xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EAF3FA] dark:bg-sky-950/50 text-[#0277BD] dark:text-sky-400">
                      <ShieldCheck className="h-4 w-4" />
                    </span>
                    <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                      Active Riders &amp; Add-On Covers
                    </h3>
                  </div>
                  <span className="rounded-md bg-[#EAF3FA] dark:bg-sky-950/60 px-2 py-0.5 text-[11px] font-bold text-[#0277BD] dark:text-sky-300">
                    {sessionState.selectedRiderLabels.length} Active
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {sessionState.selectedRiderLabels.map((lbl) => (
                    <div
                      key={lbl}
                      className="flex items-center gap-2 rounded-xl border border-[#BFDBFE] dark:border-sky-800/70 bg-[#EAF3FA]/65 dark:bg-sky-950/40 px-3 py-2 text-xs font-semibold text-[#0277BD] dark:text-sky-300"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{lbl}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN (5 cols): Premium Summary on Top + Insured Members Details Underneath */}
          <div className="xl:col-span-5 space-y-4 sm:space-y-5">
            {/* Premium Summary Card (Above the Fold) */}
            <div
              id="bajaj-premium-summary"
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 2xl:p-6 space-y-4 shadow-2xs"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF3FA] dark:bg-sky-950/50 text-[#0277BD] dark:text-sky-400">
                  <IndianRupee className="h-4 w-4 sm:h-5 sm:w-5" />
                </span>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                    Premium Summary
                  </h3>
                  <p className="text-[11px] sm:text-xs text-[var(--text-secondary)]">
                    Detailed tax &amp; fee breakdown
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 text-xs sm:text-sm pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-secondary)]">Base Premium</span>
                  <span className="font-bold text-[var(--text-primary)] tabular-nums">
                    {inr(premiums.basePremium)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-secondary)]">Loading Amount</span>
                  <span className="font-bold text-[var(--text-primary)] tabular-nums">
                    {premiums.loadingAmount > 0
                      ? `+ ${inr(premiums.loadingAmount)}`
                      : "₹0"}
                  </span>
                </div>

                {premiums.discountAmount > 0 && (
                  <div className="flex items-center justify-between text-[#16845B]">
                    <span>Discount Amount</span>
                    <span className="font-bold tabular-nums">
                      - {inr(premiums.discountAmount)}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-secondary)]">Net Premium</span>
                  <span className="font-bold text-[var(--text-primary)] tabular-nums">
                    {inr(premiums.netPremium)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-muted)]">Tax Amount</span>
                  <span className="font-semibold text-[var(--text-muted)] tabular-nums">
                    {inr(premiums.taxAmount)}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-[#BFDBFE] dark:border-sky-900/60 bg-gradient-to-r from-[#EAF3FA] to-[#F5FAFF] dark:from-sky-950/40 dark:to-sky-950/20 px-3.5 py-3 sm:px-4 sm:py-3.5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-[var(--text-primary)]">
                    Final Payable Premium
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Inclusive of all taxes
                  </p>
                </div>
                <span className="text-xl sm:text-2xl font-extrabold text-[#0277BD] dark:text-sky-400 tabular-nums whitespace-nowrap">
                  {inr(premiums.finalPremium)}
                </span>
              </div>
            </div>

            {/* Collapsible Insured Members Details Card */}
            <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xs">
              <button
                type="button"
                onClick={() => setMembersExpanded((v) => !v)}
                className="w-full flex items-center justify-between border-b border-[var(--border-light)] px-4 sm:px-5 py-3.5 text-left hover:bg-[var(--surface-muted)]/40 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EAF3FA] dark:bg-sky-950/50 text-[#0277BD] dark:text-sky-400">
                    <Users className="h-4 w-4" />
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                    Insured Members Details
                  </span>
                  <span className="rounded-md bg-[#EAF3FA] dark:bg-sky-950/60 px-2 py-0.5 text-[11px] font-bold text-[#0277BD] dark:text-sky-300">
                    {sessionState.formData.members.length}
                  </span>
                </div>
                {membersExpanded ? (
                  <ChevronUp className="h-4 w-4 text-[var(--text-secondary)]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[var(--text-secondary)]" />
                )}
              </button>

              {membersExpanded && (
                <div className="p-3 sm:p-4 space-y-2.5 sm:space-y-3">
                  {sessionState.formData.members.map((m, idx) => {
                    const displayRel = relationDisplayName(m.relation);
                    const avatarChar = displayRel.charAt(0).toUpperCase();
                    const memberSi =
                      sessionState.formData.family_type === "FAMILY"
                        ? sessionState.formData.sum_insured
                        : m.sum_insured;
                    const currentMemberSi =
                      sumInsuredOptions.find(
                        (opt) =>
                          opt.value === memberSi ||
                          opt.value.replace(/[₹,\s]/g, "") ===
                            String(memberSi || "").replace(/[₹,\s]/g, "")
                      )?.value || memberSi;

                    const activeMedLabels =
                      m.instaShield === "Y" && m.medical_conditions
                        ? MEDICAL_CONDITION_ITEMS.filter(
                            (item) => m.medical_conditions?.[item.key]
                          ).map((item) => item.label)
                        : [];

                    return (
                      <div
                        key={m.id || idx}
                        className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/45 px-3 py-2.5 sm:px-4 sm:py-3"
                      >
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                            <span className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-[#0277BD] text-xs font-bold text-white">
                              {avatarChar}
                            </span>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <h4 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate">
                                  {m.name?.trim() || displayRel}
                                </h4>
                                {idx === 0 && (
                                  <span className="rounded-md bg-[#0277BD] px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
                                    HEAD
                                  </span>
                                )}
                                <span className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[var(--text-secondary)]">
                                  {m.relation}
                                </span>
                                {m.instaShield === "Y" && (
                                  <span className="rounded-md border border-[#BFDBFE] bg-[#EAF3FA] px-1.5 py-0.5 text-[9.5px] font-bold text-[#0277BD] dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300">
                                    Insta Shield
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 text-[11px] sm:text-xs text-[var(--text-secondary)]">
                                {m.age} Years • {m.dob}
                                {m.bmi ? ` • BMI ${m.bmi}` : ""}
                              </p>
                              {activeMedLabels.length > 0 && (
                                <p className="mt-1 text-[10.5px] font-semibold text-amber-700 dark:text-amber-300">
                                  Declared: {activeMedLabels.join(", ")}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <p className="text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] truncate max-w-[115px] ml-auto">
                              {sessionState.subProductName}
                            </p>
                            <p className="mt-0.5 text-sm sm:text-base font-extrabold text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                              {inr(memberSi)}
                            </p>
                          </div>
                        </div>

                        {isIndividual && sumInsuredOptions.length > 0 && (
                          <div className="mt-2.5 pt-2.5 border-t border-[var(--border-light)] flex items-center justify-between gap-2.5">
                            <span className="text-[10.5px] sm:text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] shrink-0">
                              Sum Insured
                            </span>
                            <div className="w-40 sm:w-48">
                              <AppSelect
                                options={sumInsuredOptions}
                                value={currentMemberSi}
                                size="sm"
                                searchable={false}
                                placeholder="Select Sum Insured"
                                onChange={(val) => {
                                  const nextMembers =
                                    sessionState.formData.members.map(
                                      (mem, i) =>
                                        i === idx
                                          ? { ...mem, sum_insured: val }
                                          : mem
                                    );
                                  void handleRecalculate({
                                    members: nextMembers,
                                  });
                                }}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <AgentDetailsPopup
        open={agentPopupOpen}
        agentDetails={agentDetails}
        onChange={setAgentDetails}
        onClear={() =>
          setAgentDetails({
            name: "",
            phone: "",
            mobile: "",
            email: "",
            rmUuid: "",
            branch: "",
          })
        }
        onClose={() => setAgentPopupOpen(false)}
        onDownload={(finalDetails) => {
          setAgentDetails(finalDetails);
          setAgentPopupOpen(false);
          generateAndDownloadBajajQuotationPdf(sessionState, finalDetails);
        }}
      />
    </div>
  );
}
