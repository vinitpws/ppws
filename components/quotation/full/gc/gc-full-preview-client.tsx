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
import { PreviewBenefitsCard } from "@/components/quotation/quick/preview-segmented-controls";
import { GC_ZONE_OPTIONS } from "@/components/quotation/quick/gc/gc-quick-validation";
import { handleGcDownloadQuote } from "@/components/quotation/quick/gc/gc-quick-pdf";
import { buildGcFullQuotationPayload } from "@/components/quotation/full/gc/payloads";
import {
  readGcFullPreviewSession,
  saveGcFullFormDraft,
  saveGcFullPreviewSession,
  useCreateFullQuotationMutation,
  useCreatePolicyMutation,
} from "@/queries/quotation/quotation.queries";
import {
  getQuotationSumInsured,
  parseGcQuickQuoteResponse,
} from "@/queries/quotation/quick-quotation.queries";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import type {
  GcFullFormValues,
  GcFullPreviewSessionState,
} from "@/types/full-quotation";
import type {
  GCPreviewSessionState,
  QuickQuoteAgentDetails,
} from "@/types/quick-quotation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Edit3,
  IndianRupee,
  MapPin,
  Shield,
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
    PROPOSER: "Proposer",
    SELF: "Self",
    SPOU: "Spouse",
    SON: "Son",
    DAUG: "Daughter",
    FATH: "Father",
    MOTH: "Mother",
  };
  const upper = (rel || "").toUpperCase();
  return map[upper] || upper || "Member";
}

const TERM_OPTIONS = [
  { label: "1 Year", value: "1" },
  { label: "2 Years", value: "2", badge: "Save 7.5%" },
  { label: "3 Years", value: "3", badge: "Save 10%" },
] as const;

function toPdfSessionAdapter(
  session: GcFullPreviewSessionState
): GCPreviewSessionState {
  const isFloater = session.formData.family_type === "Floater";
  return {
    formData: {
      company_uuid: session.formData.company_uuid,
      family_type: isFloater ? "FLOATER" : "INDIVIDUAL",
      main_product: session.formData.category_uuid,
      product_type: session.formData.product_uuid,
      cover_type: session.formData.sub_product_uuid,
      pincode: session.formData.pincode,
      duration: session.formData.duration,
      family_sum_insured: session.formData.family_sum_insured,
      is_copay: session.formData.is_copay,
      medical_loading: session.formData.medical_loading,
      include_names: true,
      zone: session.formData.zone,
      payment_frequency: session.formData.payment_frequency,
      members: session.formData.members.map((m, idx) => ({
        id: String(m.id),
        name:
          [m.first_name, m.middle_name, m.last_name]
            .filter(Boolean)
            .join(" ") || `Member ${idx + 1}`,
        age: session.parsedQuote.members[idx]?.age || "",
        sum_insured: isFloater
          ? session.formData.family_sum_insured
          : m.sum_insured,
        relation: m.relation || "SELF",
        gender: (m.gender || "M") as "M" | "F",
      })),
    },
    originalPayload: session.originalPayload,
    quotationData: session.quotationData,
    parsedQuote: session.parsedQuote,
    sumInsuredOptions: session.sumInsuredOptions,
    subProducts: session.subProducts,
    coverType: session.coverType,
    productName: session.productName,
    companyName: session.companyName,
    companyLogo: session.companyLogo,
    updatedAt: session.updatedAt,
  };
}

export function GCFullQuotationPreviewClient() {
  const router = useRouter();
  const { user } = useAuth();
  const reQuoteMutation = useCreateFullQuotationMutation();
  const createPolicyMutation = useCreatePolicyMutation();

  const [sessionState, setSessionState] =
    useState<GcFullPreviewSessionState | null>(null);
  const [mounted, setMounted] = useState(false);
  const [membersExpanded, setMembersExpanded] = useState(true);
  const [agentPopupOpen, setAgentPopupOpen] = useState(false);
  const [reloadingSubSi, setReloadingSubSi] = useState(false);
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
    const saved = readGcFullPreviewSession();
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
    patch: Partial<GcFullFormValues>,
    nextSubProductUuid?: string
  ) => {
    if (!sessionState) return;
    const prevForm = sessionState.formData;
    const updatedForm: GcFullFormValues = {
      ...prevForm,
      ...patch,
      members: patch.members ?? prevForm.members,
    };

    let updatedSiOptions = sessionState.sumInsuredOptions;
    if (
      nextSubProductUuid &&
      nextSubProductUuid !== sessionState.formData.sub_product_uuid
    ) {
      setReloadingSubSi(true);
      try {
        const fetchedSi = await getQuotationSumInsured(nextSubProductUuid);
        if (fetchedSi.length > 0) {
          updatedSiOptions = fetchedSi;
          if (updatedForm.family_type === "Individual") {
            updatedForm.members = updatedForm.members.map((m) => {
              const exists = fetchedSi.some((s) => s.value === m.sum_insured);
              return exists ? m : { ...m, sum_insured: fetchedSi[0].value };
            });
          } else {
            const exists = fetchedSi.some(
              (s) => s.value === updatedForm.family_sum_insured
            );
            if (!exists) {
              updatedForm.family_sum_insured = fetchedSi[0].value;
              updatedForm.members = updatedForm.members.map((m) => ({
                ...m,
                sum_insured: fetchedSi[0].value,
              }));
            }
          }
        }
      } catch {
        // Keep existing SI options on fallback
      } finally {
        setReloadingSubSi(false);
      }
    }

    const resolvedCoverName =
      sessionState.subProducts.find(
        (s) => s.uuid === updatedForm.sub_product_uuid
      )?.sub_product_name || sessionState.coverType;

    const updatedPayload = buildGcFullQuotationPayload(updatedForm, {
      coverTypeName: resolvedCoverName,
      isVarishthaBima: sessionState.isVarishthaBima,
      includeZone: Boolean(patch.zone),
      sumInsuredOptions: updatedSiOptions,
    });

    try {
      const result = await reQuoteMutation.mutateAsync(updatedPayload);
      const parsedQuote = parseGcQuickQuoteResponse(result.raw);

      if (parsedQuote.errorMsg) {
        toast.error(parsedQuote.errorMsg);
        return;
      }

      const nextSession: GcFullPreviewSessionState = {
        ...sessionState,
        formData: updatedForm,
        originalPayload: updatedPayload,
        quotationData: result.raw,
        parsedQuote,
        quotationUuid: result.uuid || sessionState.quotationUuid,
        quotationFile: result.quotationFile || sessionState.quotationFile,
        sumInsuredOptions: updatedSiOptions,
        coverType: resolvedCoverName || sessionState.coverType,
        updatedAt: new Date().toISOString(),
      };

      setSessionState(nextSession);
      saveGcFullPreviewSession(nextSession);
      saveGcFullFormDraft({
        formData: updatedForm,
        originalPayload: updatedPayload,
      });
      toast.success("Full quotation updated.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to recalculate full quotation.");
    }
  };

  const handleEditQuote = () => {
    if (!sessionState) return;
    saveGcFullFormDraft({
      formData: sessionState.formData,
      originalPayload: sessionState.originalPayload,
    });
    router.push("/admin/quotation/full-quotations/create/generali_central?edit=1");
  };

  const resolvedQuotationUuid = (() => {
    if (sessionState?.quotationUuid) return sessionState.quotationUuid;
    const raw = sessionState?.quotationData?.data ?? sessionState?.quotationData ?? {};
    const entry = Array.isArray(raw) ? raw[0] || {} : raw;
    const details = entry?.Quotation_details || entry?.quotation_details || entry;
    return String(
      entry?.quotation_uuid ||
        details?.quotation_uuid ||
        details?.uuid ||
        entry?.uuid ||
        ""
    ).trim();
  })();

  const handleCreateProposal = async () => {
    if (!resolvedQuotationUuid) {
      toast.error("Quotation UUID missing. Please re-submit quotation first.");
      return;
    }
    try {
      const res = await createPolicyMutation.mutateAsync({
        quotation_uuid: resolvedQuotationUuid,
        company_type: "GENERALI_CENTRAL",
      });
      toast.success("Proposal initialized! Redirecting to GC Proposal...");
      router.push(`/admin/generali-central-proposal/${res.policy_uuid}?step=1`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to create proposal.");
    }
  };

  if (!mounted) {
    return null;
  }

  if (!sessionState) {
    return (
      <div className="p-6 w-full">
        <Card className="border-[var(--border)] bg-[var(--surface)] p-10 shadow-xs">
          <EmptyState
            title="No Generali Central Full Quotation Found"
            description="Submit a Generali Central Full Quotation to view live member premiums, discounts, loadings, and downloadable quote PDFs."
            action={
              <Button
                type="button"
                size="sm"
                onClick={() =>
                  router.push(
                    "/admin/quotation/full-quotations/create/generali_central"
                  )
                }
                className="bg-[#C83E4D] text-white hover:bg-[#A32937]"
              >
                Create Full Quotation
              </Button>
            }
          />
        </Card>
      </div>
    );
  }

  const pq = sessionState.parsedQuote;
  const sumInsuredOptions = sessionState.sumInsuredOptions;
  const subProducts = sessionState.subProducts;

  const selectedPlanName =
    subProducts.find((s) => s.uuid === sessionState.formData.sub_product_uuid)
      ?.sub_product_name ||
    sessionState.coverType ||
    "PLAN";

  const isIndividual = sessionState.formData.family_type === "Individual";
  const activeSumInsured = isIndividual
    ? sessionState.formData.members[0]?.sum_insured || ""
    : sessionState.formData.family_sum_insured;
  const individualSiNums = isIndividual
    ? Array.from(
      new Set(
        sessionState.formData.members
          .map((m) =>
            Number(String(m.sum_insured || "").replace(/[₹,\s]/g, ""))
          )
          .filter((n) => Number.isFinite(n) && n > 0)
      )
    )
    : [];
  const kpiSumInsuredLabel =
    isIndividual && individualSiNums.length > 1
      ? `${inr(Math.min(...individualSiNums))} – ${inr(Math.max(...individualSiNums))}`
      : inr(activeSumInsured);

  const totalFloaterDiscount = pq.members.reduce(
    (acc, m) => acc + (m.floaterDiscount || 0),
    0
  );
  const totalSaved = totalFloaterDiscount + (pq.longTermDiscount || 0);
  const zoneLabel =
    sessionState.formData.zone === "Zone2" ? "Zone 2" : "Zone 1";
  const annualEquivalent =
    Number(pq.duration) > 1
      ? Math.round(pq.finalPremium / Number(pq.duration))
      : null;

  return (
    <div className="flex flex-col w-full">
      <BrandLoaderOverlay
        open={
          reQuoteMutation.isPending ||
          reloadingSubSi ||
          createPolicyMutation.isPending
        }
        text={
          createPolicyMutation.isPending
            ? "Creating Generali Central Proposal..."
            : "Recalculating Generali Central Full Quote..."
        }
        subtext={
          createPolicyMutation.isPending
            ? "Initializing policy & preparing proposer Step 1 details"
            : "Updating plan cover, zone multipliers & installment schedule"
        }
      />

      <div className="p-3 sm:p-4 2xl:p-6 w-full space-y-3.5 sm:space-y-4 2xl:space-y-5">
        <Breadcrumb
          items={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Quote", href: "/admin/quotations" },
            {
              label: "Full Quotation",
              href: "/admin/quotations/full-quotations/create",
            },
            {
              label: "Generali Central",
              href: "/admin/quotation/full-quotations/create/generali_central?edit=1",
            },
            { label: "Preview" },
          ]}
        />

        {/* Top Mobile/Desktop Back Strip (Outside Hero Banner) */}
        <div className="flex items-center justify-between gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() =>
              router.push("/admin/quotations/full-quotations/create")
            }
            className="h-8 sm:h-9 px-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold text-[var(--text-primary)] shadow-2xs hover:bg-[var(--surface-muted)] gap-1.5"
          >
            <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span>Back to Insurers</span>
          </Button>

          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#FECDD3] dark:border-rose-900/60 bg-[#FDF2F4] dark:bg-rose-950/40 px-2.5 py-1 text-[11px] font-semibold text-[#C83E4D] dark:text-rose-300">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#16845B]" />
            <span>
              {sessionState.formData.family_type.toUpperCase()} Quote Ready
            </span>
          </div>
        </div>

        {/* Crimson Generali Central Hero Banner */}
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#C83E4D] via-[#BA3241] to-[#9F2432] p-4 sm:px-5 sm:py-4 2xl:px-6 2xl:py-5 text-white shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-4">
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center justify-between lg:justify-start gap-2">
                <h1 className="text-base sm:text-lg 2xl:text-xl font-bold tracking-tight">
                  Generali Central Full Quotation
                </h1>
                <span className="rounded-full bg-[#FACC15] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#173F5F] shrink-0">
                  FULL QUOTE
                </span>
              </div>
              <div className="grid grid-cols-3 sm:flex sm:flex-wrap sm:items-center gap-1.5 w-full text-[11px] sm:text-xs text-white/95">
                <span
                  title={sessionState.productName}
                  className="rounded-md bg-white/15 px-2.5 py-1 font-medium text-center truncate sm:w-auto"
                >
                  {sessionState.productName}
                </span>
                <span
                  title={selectedPlanName}
                  className="rounded-md bg-white/15 px-2.5 py-1 font-medium text-center truncate sm:w-auto"
                >
                  {selectedPlanName}
                </span>
                <span className="rounded-md bg-white/15 px-2.5 py-1 font-medium text-center tabular-nums truncate sm:w-auto">
                  PIN {sessionState.formData.pincode}
                </span>
              </div>
            </div>

            <div
              className={
                resolvedQuotationUuid
                  ? "grid grid-cols-3 lg:flex lg:flex-nowrap items-center gap-2 w-full lg:w-auto shrink-0"
                  : "grid grid-cols-2 lg:flex lg:flex-nowrap items-center gap-2 w-full lg:w-auto shrink-0"
              }
            >
              <Button
                type="button"
                size="sm"
                onClick={handleEditQuote}
                className="w-full lg:w-auto h-9 px-2.5 sm:px-3 text-xs gap-1.5 justify-center bg-white dark:bg-slate-900 text-[#C83E4D] dark:text-rose-300 hover:bg-[#FDF2F4] dark:hover:bg-slate-800 font-semibold border-0 shadow-2xs whitespace-nowrap"
              >
                <Edit3 className="h-3.5 w-3.5 shrink-0" />
                <span className="sm:hidden">Edit</span>
                <span className="hidden sm:inline">Edit Quotation</span>
              </Button>

              <Button
                type="button"
                size="sm"
                onClick={() => setAgentPopupOpen(true)}
                className="w-full lg:w-auto h-9 px-2.5 sm:px-3 text-xs gap-1.5 justify-center bg-[#176B64] hover:bg-[#10534E] text-white border border-white/25 font-semibold shadow-2xs whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5 shrink-0" />
                <span className="sm:hidden">Download</span>
                <span className="hidden sm:inline">Download Quote</span>
              </Button>

              {resolvedQuotationUuid && (
                <Button
                  type="button"
                  size="sm"
                  isLoading={createPolicyMutation.isPending}
                  onClick={() => void handleCreateProposal()}
                  className="w-full lg:w-auto h-9 px-2.5 sm:px-3 text-xs gap-1.5 justify-center bg-[#16845B] hover:bg-[#126B4A] text-white border border-white/25 font-semibold shadow-2xs whitespace-nowrap"
                >
                  <span className="sm:hidden">Proposal</span>
                  <span className="hidden sm:inline">Process To Proposal</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                </Button>
              )}
            </div>
          </div>
        </section>

        {/* Mobile Quick Payable Highlight (Immediate Visibility on Phones) */}
        <div className="xl:hidden rounded-2xl border border-[#FECDD3] dark:border-rose-900/60 bg-gradient-to-r from-[#FDF2F4] to-white dark:from-rose-950/35 dark:to-[var(--surface)] px-4 py-3 flex items-center justify-between gap-3 shadow-2xs">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#9F2432] dark:text-rose-300">
              Final Payable ({pq.duration}{" "}
              {Number(pq.duration) === 1 ? "Yr" : "Yrs"})
            </p>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-extrabold text-[#C83E4D] dark:text-rose-400 tabular-nums">
                {inr(pq.finalPremium)}
              </span>
              {totalSaved > 0 && (
                <span className="text-[11px] font-semibold text-[#16845B]">
                  Saved {inr(totalSaved)}
                </span>
              )}
            </div>
          </div>
          <a
            href="#gc-full-premium-summary"
            className="shrink-0 rounded-xl bg-[#C83E4D] px-3 py-1.5 text-[11px] font-bold text-white shadow-2xs hover:bg-[#A32937] transition-colors"
          >
            Breakdown
          </a>
        </div>

        {/* 4-Card KPI Strip (2x2 on mobile, 4-col on 13" MacBook/desktop) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5 2xl:gap-4">
          <div className="flex items-center gap-2.5 sm:gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 sm:px-4 sm:py-3.5 shadow-2xs">
            <span className="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-[#FDF2F4] dark:bg-rose-950/40 text-[#C83E4D] dark:text-rose-400">
              <IndianRupee className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] truncate">
                Sum Insured
              </p>
              <p className="mt-0.5 text-xs sm:text-sm font-bold text-[var(--text-primary)] tabular-nums truncate">
                {kpiSumInsuredLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 sm:px-4 sm:py-3.5 shadow-2xs">
            <span className="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-[#FDF2F4] dark:bg-rose-950/40 text-[#C83E4D] dark:text-rose-400">
              <MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] truncate">
                Plan &amp; Zone
              </p>
              <p className="mt-0.5 text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate">
                {selectedPlanName} • {zoneLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 sm:px-4 sm:py-3.5 shadow-2xs">
            <span className="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-[#FDF2F4] dark:bg-rose-950/40 text-[#C83E4D] dark:text-rose-400">
              <Shield className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] truncate">
                Company
              </p>
              <p className="mt-0.5 text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate">
                GENERALI CENTRAL
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 sm:px-4 sm:py-3.5 shadow-2xs">
            <span className="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-[#FDF2F4] dark:bg-rose-950/40 text-[#C83E4D] dark:text-rose-400">
              <Users className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] truncate">
                Members
              </p>
              <p className="mt-0.5 text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate">
                {pq.members.length} Insured{" "}
                {pq.members.length === 1 ? "Member" : "Members"}
              </p>
            </div>
          </div>
        </div>

        {/* Middle Row: Left Controls + Key Benefits | Right Members & Premium Summary */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-5 items-start">
          {/* LEFT: Sum Insured, Plan Variant, Policy Term, Zone & Benefits */}
          <div className="xl:col-span-7 space-y-4 sm:space-y-5">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5 sm:p-5 2xl:p-6 space-y-4 sm:space-y-5 shadow-2xs">
              {!isIndividual && sumInsuredOptions.length > 0 && (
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
                        si.value === sessionState.formData.family_sum_insured;
                      return (
                        <button
                          key={si.uuid}
                          type="button"
                          onClick={() =>
                            void handleRecalculate({
                              family_sum_insured: si.value,
                              members: sessionState.formData.members.map((m) => ({
                                ...m,
                                sum_insured: si.value,
                              })),
                            })
                          }
                          className={cn(
                            "rounded-xl border px-3 py-2.5 text-xs sm:text-[13px] font-semibold transition-all cursor-pointer tabular-nums",
                            active
                              ? "border-[#C83E4D] bg-[#C83E4D] text-white shadow-xs"
                              : "border-[var(--border)] bg-[var(--surface-muted)]/35 text-[var(--text-primary)] hover:border-[#C83E4D] hover:bg-[#FDF2F4] dark:hover:bg-rose-950/30"
                          )}
                        >
                          {si.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {subProducts.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                    Select Plan
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-2.5">
                    {subProducts.map((sp) => {
                      const active =
                        sp.uuid === sessionState.formData.sub_product_uuid;
                      return (
                        <button
                          key={sp.uuid}
                          type="button"
                          onClick={() =>
                            void handleRecalculate(
                              { sub_product_uuid: sp.uuid },
                              sp.uuid
                            )
                          }
                          className={cn(
                            "rounded-xl border px-3 py-2.5 text-xs sm:text-[13px] font-semibold transition-all cursor-pointer truncate",
                            active
                              ? "border-[#C83E4D] bg-[#C83E4D] text-white shadow-xs"
                              : "border-[var(--border)] bg-[var(--surface-muted)]/35 text-[var(--text-primary)] hover:border-[#C83E4D] hover:bg-[#FDF2F4] dark:hover:bg-rose-950/30"
                          )}
                        >
                          {sp.sub_product_name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="space-y-2.5">
                <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                  Policy Term (Years)
                </h3>
                <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
                  {TERM_OPTIONS.map((opt) => {
                    const active = opt.value === sessionState.formData.duration;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() =>
                          void handleRecalculate({
                            duration: opt.value,
                          })
                        }
                        className={cn(
                          "flex flex-col items-center justify-center gap-0.5 rounded-xl border px-2 py-2.5 text-xs sm:text-[13px] font-semibold transition-all cursor-pointer",
                          active
                            ? "border-[#C83E4D] bg-[#C83E4D] text-white shadow-xs"
                            : "border-[var(--border)] bg-[var(--surface-muted)]/35 text-[var(--text-primary)] hover:border-[#C83E4D] hover:bg-[#FDF2F4] dark:hover:bg-rose-950/30"
                        )}
                      >
                        <span>{opt.label}</span>
                        {"badge" in opt && opt.badge && (
                          <span
                            className={cn(
                              "rounded-full px-1.5 py-0.5 text-[9px] font-bold leading-none",
                              active
                                ? "bg-white/20 text-white"
                                : "bg-[#EA580C]/12 text-[#EA580C]"
                            )}
                          >
                            {opt.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2 pt-1 border-t border-[var(--border-light)]">
                <label className="block text-xs font-bold text-[var(--text-primary)]">
                  Is the proposer from Zone 2 willing to opt for Zone 1 coverage?
                </label>
                <AppSelect
                  options={GC_ZONE_OPTIONS}
                  value={sessionState.formData.zone}
                  onChange={(val) =>
                    void handleRecalculate({
                      zone: val as "Zone1" | "Zone2",
                    })
                  }
                  searchable={false}
                  size="default"
                />
              </div>
            </div>

            <PreviewBenefitsCard
              durationYears={pq.duration}
              totalSaved={totalSaved}
            />
          </div>

          {/* RIGHT: Insured Members Card on top + Premium Summary Card underneath */}
          <div className="xl:col-span-5 space-y-4 sm:space-y-5">
            <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xs">
              <button
                type="button"
                onClick={() => setMembersExpanded((v) => !v)}
                className="w-full flex items-center justify-between border-b border-[var(--border-light)] px-4 sm:px-5 py-3.5 text-left hover:bg-[var(--surface-muted)]/40 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FDF2F4] dark:bg-rose-950/40 text-[#C83E4D] dark:text-rose-400">
                    <Users className="h-4 w-4" />
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                    Insured Members Details
                  </span>
                  <span className="rounded-md bg-[#FDF2F4] dark:bg-rose-950/40 px-2 py-0.5 text-[11px] font-bold text-[#C83E4D] dark:text-rose-400">
                    {pq.members.length}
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
                  {pq.members.map((m, idx) => {
                    const displayRel = relationDisplayName(m.relation);
                    const avatarChar = displayRel.charAt(0).toUpperCase();
                    const hasDiscount = m.floaterDiscount > 0;
                    const originalBeforeDiscount = hasDiscount
                      ? m.perPersonPremium + m.floaterDiscount
                      : m.beneBasePremium;
                    const discountPct =
                      m.floaterDiscountRate > 0
                        ? m.floaterDiscountRate
                        : hasDiscount && originalBeforeDiscount > 0
                          ? Math.round(
                            (m.floaterDiscount / originalBeforeDiscount) * 100
                          )
                          : 0;
                    const rawMemberSi =
                      sessionState.formData.members[idx]?.sum_insured ||
                      m.sumInsured ||
                      activeSumInsured;
                    const currentMemberSi =
                      sumInsuredOptions.find(
                        (opt) =>
                          opt.value === rawMemberSi ||
                          opt.value.replace(/[₹,\s]/g, "") ===
                          rawMemberSi.replace(/[₹,\s]/g, "")
                      )?.value || rawMemberSi;

                    return (
                      <div
                        key={`${m.memberId}_${idx}`}
                        className="rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/45 px-3 py-2.5 sm:px-4 sm:py-3"
                      >
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                            <span className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-xl bg-[#C83E4D] text-xs font-bold text-white">
                              {avatarChar}
                            </span>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <h4 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate">
                                  {m.insuredName || displayRel}
                                </h4>
                                {idx === 0 && (
                                  <span className="rounded-md bg-[#C83E4D] px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
                                    HEAD
                                  </span>
                                )}
                                <span className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[var(--text-secondary)]">
                                  {m.relation}
                                </span>
                              </div>
                              <p className="mt-0.5 text-[11px] sm:text-xs text-[var(--text-secondary)]">
                                {m.age ? `${m.age} Years` : "Covered"}
                                {m.dob ? ` • ${m.dob}` : ""}
                                {m.bmi ? ` • BMI ${m.bmi}` : ""}
                              </p>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <p className="text-[9.5px] sm:text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] truncate max-w-[110px] ml-auto">
                              {selectedPlanName}
                            </p>
                            <div className="mt-0.5 flex items-center justify-end gap-1.5">
                              {hasDiscount && (
                                <span className="text-[11px] text-[var(--text-muted)] line-through tabular-nums">
                                  {inr(originalBeforeDiscount)}
                                </span>
                              )}
                              <span className="text-sm sm:text-base font-extrabold text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                                {inr(m.perPersonPremium)}
                              </span>
                            </div>
                            {discountPct > 0 && (
                              <span className="mt-0.5 inline-flex items-center rounded-md border border-orange-200 dark:border-orange-900/50 bg-orange-50 dark:bg-orange-950/40 px-1.5 py-0.5 text-[10px] font-bold text-orange-600 dark:text-orange-400">
                                • {discountPct}% OFF
                              </span>
                            )}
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

            {/* Premium Summary Card */}
            <div
              id="gc-full-premium-summary"
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 2xl:p-6 space-y-4 shadow-2xs"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-[#FDF2F4] dark:bg-rose-950/40 text-[#C83E4D] dark:text-rose-400">
                  <IndianRupee className="h-4 w-4 sm:h-5 sm:w-5" />
                </span>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                    Premium Summary
                  </h3>
                  <p className="text-[11px] sm:text-xs text-[var(--text-secondary)]">
                    Detailed tax &amp; discount breakdown
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 text-xs sm:text-sm pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-secondary)]">Base Premium</span>
                  <span className="font-bold text-[var(--text-primary)] tabular-nums">
                    {inr(pq.basePremium)}
                  </span>
                </div>

                {totalFloaterDiscount > 0 && (
                  <div className="flex items-center justify-between text-[var(--success)]">
                    <span>Floater Discount</span>
                    <span className="font-bold tabular-nums">
                      - {inr(totalFloaterDiscount)}
                    </span>
                  </div>
                )}

                {pq.longTermDiscount > 0 && (
                  <div className="flex items-center justify-between text-[var(--success)]">
                    <span>
                      Long Term Discount ({pq.longTermDiscountRate || 0}%)
                    </span>
                    <span className="font-bold tabular-nums">
                      - {inr(pq.longTermDiscount)}
                    </span>
                  </div>
                )}

                {(pq.smokingLoading > 0 || pq.gutkhaLoading > 0) && (
                  <div className="flex items-center justify-between text-amber-700 dark:text-amber-400">
                    <span>Lifestyle Loading</span>
                    <span className="font-bold tabular-nums">
                      + {inr(pq.smokingLoading + pq.gutkhaLoading)}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <span className="text-[var(--text-secondary)]">Net Premium</span>
                  <span className="font-bold text-[var(--text-primary)] tabular-nums">
                    {inr(pq.premWithoutServiceTax)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[var(--text-muted)]">
                    <span>Tax Amount (GST {pq.serviceTaxRate || 18}%)</span>
                    {pq.serviceTax === 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#16845B] px-2 py-0.5 text-[10px] font-bold text-white">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                        FREE
                      </span>
                    )}
                  </span>
                  <span className="font-semibold text-[var(--text-muted)] tabular-nums">
                    {inr(pq.serviceTax)}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-[#FECDD3] dark:border-rose-900/50 bg-gradient-to-r from-[#FDF2F4] to-[#FFF7F8] dark:from-rose-950/35 dark:to-rose-950/20 px-3.5 py-3 sm:px-4 sm:py-3.5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-[var(--text-primary)]">
                    Final Payable Premium
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    {annualEquivalent
                      ? `Approx. ${inr(annualEquivalent)} / year • Incl. taxes`
                      : "Inclusive of all taxes"}
                  </p>
                </div>
                <span className="text-xl sm:text-2xl font-extrabold text-[#C83E4D] dark:text-rose-400 tabular-nums whitespace-nowrap">
                  {inr(pq.finalPremium)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom-Right Action Footer */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 sm:px-5 shadow-2xs">
          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleEditQuote}
              className="w-full sm:w-auto h-9 px-3.5 text-xs gap-1.5 justify-center"
            >
              <Edit3 className="h-3.5 w-3.5 shrink-0" />
              Edit Quotation
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setAgentPopupOpen(true)}
              className="w-full sm:w-auto h-9 px-3.5 text-xs gap-1.5 justify-center"
            >
              <Download className="h-3.5 w-3.5 shrink-0" />
              Download Quote
            </Button>
          </div>

          {resolvedQuotationUuid && (
            <Button
              type="button"
              size="default"
              isLoading={createPolicyMutation.isPending}
              onClick={() => void handleCreateProposal()}
              className="w-full sm:w-auto h-10 px-5 text-xs sm:text-sm gap-2 justify-center bg-[#C83E4D] hover:bg-[#A32937] text-white font-semibold shadow-xs sm:ml-auto"
            >
              <span>Process To Proposal</span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </Button>
          )}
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
          handleGcDownloadQuote(
            toPdfSessionAdapter(sessionState),
            finalDetails
          );
        }}
      />
    </div>
  );
}
