"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AppSelect } from "@/components/ui/app-select";
import { BrandLoaderOverlay } from "@/components/ui/dual-ring-loader";
import { EmptyState } from "@/components/ui/empty-state";
import { AgentDetailsPopup } from "@/components/quotation/quick/agent-details-popup";
import { PreviewBenefitsCard } from "@/components/quotation/quick/preview-segmented-controls";
import {
  buildGcQuickPayload,
  GC_ZONE_OPTIONS,
} from "@/components/quotation/quick/gc/gc-quick-validation";
import { handleGcDownloadQuote } from "@/components/quotation/quick/gc/gc-quick-pdf";
import { useQuickQuotePaths } from "@/components/quotation/quick/quick-quote-paths";
import {
  getQuotationSumInsured,
  parseGcQuickQuoteResponse,
  readGcPreviewSession,
  saveGcFormDraft,
  saveGcPreviewSession,
  useCreateQuickQuotationMutation,
} from "@/queries/quotation/quick-quotation.queries";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import type {
  GCPreviewSessionState,
  GCQuickFormValues,
  QuickQuoteAgentDetails,
} from "@/types/quick-quotation";
import {
  ArrowLeft,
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
    SELF: "Self",
    SPOU: "Spouse",
    SON: "Son",
    DAUG: "Daughter",
    FATH: "Father",
    MOTH: "Mother",
    FIL: "Father-in-Law",
    MIL: "Mother-in-Law",
  };
  const upper = (rel || "").toUpperCase();
  return map[upper] || upper || "Member";
}

const TERM_OPTIONS = [
  { label: "1 Year", value: "1" },
  { label: "2 Years", value: "2", badge: "Save 7.5%" },
  { label: "3 Years", value: "3", badge: "Save 10%" },
] as const;

const FREQUENCY_OPTIONS = [
  { label: "One-time", value: "FULL", badge: "Discount" },
  { label: "Monthly", value: "MONTHLY" },
  { label: "Quarterly", value: "QUARTERLY" },
  { label: "Half-Yearly", value: "HALF_YEARLY" },
  { label: "Yearly", value: "YEARLY" },
] as const;

export function GCQuickQuotationPreviewClient({
  isPublicMode = false,
}: {
  isPublicMode?: boolean;
}) {
  const router = useRouter();
  const paths = useQuickQuotePaths(isPublicMode);
  const { user } = useAuth();
  const reQuoteMutation = useCreateQuickQuotationMutation();

  const [sessionState, setSessionState] =
    useState<GCPreviewSessionState | null>(null);
  const [mounted, setMounted] = useState(false);
  const [membersExpanded, setMembersExpanded] = useState(true);
  const [agentPopupOpen, setAgentPopupOpen] = useState(false);
  const [agentDetails, setAgentDetails] = useState<QuickQuoteAgentDetails>({
    name: "",
    phone: "",
    mobile: "",
    email: "",
    rmUuid: "",
    branch: "",
  });
  const [reloadingSubSi, setReloadingSubSi] = useState(false);

  useEffect(() => {
    setMounted(true);
    setMembersExpanded(true);
    const saved = readGcPreviewSession();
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
    patch: Partial<GCQuickFormValues>,
    nextCoverType?: string
  ) => {
    if (!sessionState) return;
    const prevForm = sessionState.formData;
    const updatedForm: GCQuickFormValues = {
      ...prevForm,
      ...patch,
      members: patch.members ?? prevForm.members,
    };

    let updatedSiOptions = sessionState.sumInsuredOptions;
    if (nextCoverType && nextCoverType !== sessionState.coverType) {
      setReloadingSubSi(true);
      try {
        const fetchedSi = await getQuotationSumInsured(nextCoverType);
        if (fetchedSi.length > 0) {
          updatedSiOptions = fetchedSi;
          if (updatedForm.family_type === "INDIVIDUAL") {
            updatedForm.members = updatedForm.members.map((m) => {
              const memberSiExists = fetchedSi.some(
                (s) => s.value === m.sum_insured
              );
              return memberSiExists
                ? m
                : { ...m, sum_insured: fetchedSi[0].value };
            });
          } else {
            const stillExists = fetchedSi.some(
              (s) => s.value === updatedForm.family_sum_insured
            );
            if (!stillExists) {
              updatedForm.family_sum_insured = fetchedSi[0].value;
              updatedForm.members = updatedForm.members.map((m) => ({
                ...m,
                sum_insured: fetchedSi[0].value,
              }));
            }
          }
        }
      } catch {
        // Keep existing options on fallback
      } finally {
        setReloadingSubSi(false);
      }
    }

    const resolvedCoverName =
      sessionState.subProducts.find((s) => s.uuid === updatedForm.cover_type)
        ?.sub_product_name || "";

    const updatedPayload = buildGcQuickPayload(
      updatedForm,
      resolvedCoverName,
      sessionState.originalPayload,
      { includeZone: Boolean(patch.zone) }
    );

    try {
      const rawResponse = await reQuoteMutation.mutateAsync(updatedPayload);
      const parsedQuote = parseGcQuickQuoteResponse(rawResponse);

      if (parsedQuote.errorMsg) {
        toast.error(parsedQuote.errorMsg);
        return;
      }

      const nextSession: GCPreviewSessionState = {
        ...sessionState,
        formData: updatedForm,
        originalPayload: updatedPayload,
        quotationData: rawResponse,
        parsedQuote,
        sumInsuredOptions: updatedSiOptions,
        coverType: updatedForm.cover_type,
        updatedAt: new Date().toISOString(),
      };

      setSessionState(nextSession);
      saveGcPreviewSession(nextSession);
      saveGcFormDraft({
        formData: updatedForm,
        originalPayload: updatedPayload,
      });
      toast.success("Quote updated.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to recalculate quote.");
    }
  };

  const handleEditQuote = () => {
    if (!sessionState) return;
    saveGcFormDraft({
      formData: sessionState.formData,
      originalPayload: sessionState.originalPayload,
    });
    router.push(`${paths.gcForm}?edit=1`);
  };

  if (!mounted) {
    return null;
  }

  if (!sessionState) {
    return (
      <div className="p-6 w-full">
        <Card className="border-[var(--border)] bg-white p-10 shadow-xs">
          <EmptyState
            title="No Generali Central Quick Quote Found"
            description="Quick quotations are stored live in your session. Start a new quick quotation to calculate rates and preview PDF breakdowns."
            action={
              <Button
                type="button"
                variant="teal"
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
  const sumInsuredOptions = sessionState.sumInsuredOptions;
  const subProducts = sessionState.subProducts;

  const selectedPlanName =
    subProducts.find((s) => s.uuid === sessionState.coverType)
      ?.sub_product_name || "PLAN";

  const isIndividual = sessionState.formData.family_type === "INDIVIDUAL";
  const activeSumInsured = isIndividual
    ? sessionState.formData.members[0]?.sum_insured || ""
    : sessionState.formData.family_sum_insured;
  const individualSiNums = isIndividual
    ? Array.from(
        new Set(
          sessionState.formData.members
            .map((m) => Number(String(m.sum_insured || "").replace(/[₹,\s]/g, "")))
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
        open={reQuoteMutation.isPending || reloadingSubSi}
        text="Recalculating Generali Central Quote..."
        subtext="Updating plan cover, zone multipliers & installment schedule"
      />

      <div className="p-6 w-full space-y-5">
        {/* Solid Crimson Generali Central Header Banner */}
        <section className="rounded-2xl bg-[#C83E4D] px-5 py-4 sm:px-6 sm:py-5 text-white shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <button
                type="button"
                onClick={() => router.push(paths.companySelect)}
                aria-label="Back to providers"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25 cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-lg sm:text-xl font-bold tracking-tight">
                    Generali Central Quick Quotation
                  </h1>
                  <span className="rounded-full bg-[#FACC15] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#173F5F]">
                    QUICK QUOTE
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-white/85 truncate">
                  {sessionState.productName} • {selectedPlanName} • Pincode{" "}
                  {sessionState.formData.pincode}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button
                type="button"
                size="sm"
                onClick={handleEditQuote}
                className="gap-1.5 bg-white text-[#C83E4D] hover:bg-[#FDF2F4] font-semibold border-0 shadow-2xs"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Edit Quotation
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => setAgentPopupOpen(true)}
                className="gap-1.5 bg-[#176B64] hover:bg-[#10534E] text-white border border-white/25 font-semibold shadow-2xs"
              >
                <Download className="h-3.5 w-3.5" />
                Download Quote
              </Button>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#9F2432] border border-white/25 px-3 py-1.5 text-xs font-semibold text-white">
                <Users className="h-3.5 w-3.5" />
                {sessionState.formData.family_type}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#16845B] border border-white/25 px-3 py-1.5 text-xs font-semibold text-white shadow-2xs">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Success
              </span>
            </div>
          </div>
        </section>

        {/* 4-Card KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="flex items-center gap-3.5 rounded-2xl border border-[#E2E8F0] bg-white px-4 py-4 shadow-2xs">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FDF2F4] text-[#C83E4D]">
              <IndianRupee className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                Sum Insured
              </p>
              <p className="mt-0.5 text-xs sm:text-sm font-bold text-[#173F5F] tabular-nums truncate">
                {kpiSumInsuredLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 rounded-2xl border border-[#E2E8F0] bg-white px-4 py-4 shadow-2xs">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FDF2F4] text-[#C83E4D]">
              <MapPin className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                Plan &amp; Zone
              </p>
              <p className="mt-0.5 text-xs sm:text-sm font-bold text-[#173F5F] truncate">
                {selectedPlanName} • {zoneLabel}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 rounded-2xl border border-[#E2E8F0] bg-white px-4 py-4 shadow-2xs">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FDF2F4] text-[#C83E4D]">
              <Shield className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                Company
              </p>
              <p className="mt-0.5 text-xs sm:text-sm font-bold text-[#173F5F] truncate">
                GENERALI CENTRAL
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 rounded-2xl border border-[#E2E8F0] bg-white px-4 py-4 shadow-2xs">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FDF2F4] text-[#C83E4D]">
              <Users className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                Members
              </p>
              <p className="mt-0.5 text-xs sm:text-sm font-bold text-[#173F5F] truncate">
                {pq.members.length} Insured{" "}
                {pq.members.length === 1 ? "Member" : "Members"}
              </p>
            </div>
          </div>
        </div>

        {/* Middle Row: Left Controls Card + Right Premium Summary Card */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* LEFT: Sum Insured, Plan Variant, Policy Term, Frequency & Zone */}
          <div className="xl:col-span-7 rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 space-y-6 shadow-2xs">
            {sessionState.formData.family_type === "FLOATER" &&
              sumInsuredOptions.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-[#173F5F]">
                    Select Sum Insured
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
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
                              members: sessionState.formData.members.map(
                                (m) => ({
                                  ...m,
                                  sum_insured: si.value,
                                })
                              ),
                            })
                          }
                          className={cn(
                            "rounded-xl border px-4 py-2.5 text-xs sm:text-[13px] font-semibold transition-colors cursor-pointer tabular-nums",
                            active
                              ? "border-[#C83E4D] bg-[#C83E4D] text-white shadow-2xs"
                              : "border-[#CBD5E1] bg-white text-[#173F5F] hover:border-[#C83E4D] hover:bg-[#FDF2F4]"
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
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-[#173F5F]">
                  Select Plan
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {subProducts.map((sp) => {
                    const active =
                      sp.uuid === sessionState.formData.cover_type;
                    return (
                      <button
                        key={sp.uuid}
                        type="button"
                        onClick={() =>
                          void handleRecalculate(
                            { cover_type: sp.uuid },
                            sp.uuid
                          )
                        }
                        className={cn(
                          "rounded-xl border px-4 py-2.5 text-xs sm:text-[13px] font-semibold transition-colors cursor-pointer",
                          active
                            ? "border-[#C83E4D] bg-[#C83E4D] text-white shadow-2xs"
                            : "border-[#CBD5E1] bg-white text-[#173F5F] hover:border-[#C83E4D] hover:bg-[#FDF2F4]"
                        )}
                      >
                        {sp.sub_product_name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="space-y-3">
              <h3 className="text-sm font-bold text-[#173F5F]">
                Policy Term (Years)
              </h3>
              <div className="grid grid-cols-3 gap-2.5">
                {TERM_OPTIONS.map((opt) => {
                  const active = opt.value === sessionState.formData.duration;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        void handleRecalculate({
                          duration: opt.value as "1" | "2" | "3",
                        })
                      }
                      className={cn(
                        "relative rounded-xl border px-3 py-2.5 text-xs sm:text-[13px] font-semibold transition-colors cursor-pointer",
                        active
                          ? "border-[#C83E4D] bg-[#C83E4D] text-white shadow-2xs"
                          : "border-[#CBD5E1] bg-white text-[#173F5F] hover:border-[#C83E4D] hover:bg-[#FDF2F4]"
                      )}
                    >
                      {"badge" in opt && opt.badge && (
                        <span className="absolute -top-2 right-2 rounded-full bg-[#EA580C] px-2 py-0.5 text-[9px] font-bold text-white shadow-2xs">
                          {opt.badge}
                        </span>
                      )}
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-bold text-[#173F5F]">
                Payment Frequency
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {FREQUENCY_OPTIONS.map((opt) => {
                  const active =
                    opt.value === sessionState.formData.payment_frequency;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        void handleRecalculate({
                          payment_frequency:
                            opt.value as GCQuickFormValues["payment_frequency"],
                        })
                      }
                      className={cn(
                        "relative rounded-xl border px-3 py-2.5 text-xs sm:text-[13px] font-semibold transition-colors cursor-pointer",
                        active
                          ? "border-[#C83E4D] bg-[#C83E4D] text-white shadow-2xs"
                          : "border-[#CBD5E1] bg-white text-[#173F5F] hover:border-[#C83E4D] hover:bg-[#FDF2F4]"
                      )}
                    >
                      {"badge" in opt && opt.badge && (
                        <span className="absolute -top-2 right-2 rounded-full bg-[#16845B] px-2 py-0.5 text-[9px] font-bold text-white shadow-2xs">
                          {opt.badge}
                        </span>
                      )}
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 pt-1">
              <label className="block text-xs font-bold text-[#173F5F]">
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

          {/* RIGHT: Insured Members Card on top + Premium Summary Card underneath */}
          <div className="xl:col-span-5 space-y-5">
            {/* Collapsible Insured Members Details Card */}
            <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-2xs">
              <button
                type="button"
                onClick={() => setMembersExpanded((v) => !v)}
                className="w-full flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4 text-left hover:bg-slate-50/60 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#FDF2F4] text-[#C83E4D]">
                    <Users className="h-4 w-4" />
                  </span>
                  <span className="text-sm font-bold text-[#173F5F]">
                    Insured Members Details
                  </span>
                  <span className="rounded-md bg-[#FDF2F4] px-2 py-0.5 text-xs font-bold text-[#C83E4D]">
                    {pq.members.length}
                  </span>
                </div>
                {membersExpanded ? (
                  <ChevronUp className="h-4 w-4 text-[#64748B]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[#64748B]" />
                )}
              </button>

              {membersExpanded && (
                <div className="p-4 space-y-3">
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
                    const bandFallback =
                      sessionState.formData.members[idx]?.age;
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
                        className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/60 px-4 py-3"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#C83E4D] text-xs font-bold text-white">
                              {avatarChar}
                            </span>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <h4 className="text-sm font-bold text-[#173F5F] truncate">
                                  {m.insuredName || displayRel}
                                </h4>
                                {idx === 0 && (
                                  <span className="rounded-md bg-[#C83E4D] px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
                                    HEAD
                                  </span>
                                )}
                                <span className="rounded-md border border-[#E2E8F0] bg-white px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#475569]">
                                  {m.relation}
                                </span>
                              </div>
                              <p className="mt-0.5 text-xs text-[#64748B]">
                                {m.age
                                  ? `${m.age} Years`
                                  : bandFallback
                                    ? `${bandFallback} Years`
                                    : "Covered"}
                                {m.dob ? ` • ${m.dob}` : ""}
                              </p>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                              {selectedPlanName}
                            </p>
                            <div className="mt-0.5 flex items-center justify-end gap-1.5">
                              {hasDiscount && (
                                <span className="text-[11px] text-[#94A3B8] line-through tabular-nums">
                                  {inr(originalBeforeDiscount)}
                                </span>
                              )}
                              <span className="text-sm sm:text-base font-extrabold text-[#173F5F] tabular-nums">
                                {inr(m.perPersonPremium)}
                              </span>
                            </div>
                            {discountPct > 0 && (
                              <span className="mt-0.5 inline-flex items-center rounded-md border border-orange-200 bg-orange-50 px-1.5 py-0.5 text-[10px] font-bold text-orange-600">
                                • {discountPct}% OFF
                              </span>
                            )}
                          </div>
                        </div>

                        {isIndividual && sumInsuredOptions.length > 0 && (
                          <div className="mt-3 pt-2.5 border-t border-[#E2E8F0] flex items-center justify-between gap-3">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] shrink-0">
                              Sum Insured
                            </span>
                            <div className="w-44 sm:w-48">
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

            {/* Proper Premium Amount Summary Card Directly Under Members */}
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 space-y-5 shadow-2xs">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FDF2F4] text-[#C83E4D]">
                  <IndianRupee className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-[#173F5F]">
                    Premium Summary
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    Detailed tax &amp; discount breakdown
                  </p>
                </div>
              </div>

              <div className="space-y-3 text-sm pt-1">
                <div className="flex items-center justify-between">
                  <span className="text-[#475569]">Base Premium</span>
                  <span className="font-bold text-[#173F5F] tabular-nums">
                    {inr(pq.basePremium)}
                  </span>
                </div>

                {totalFloaterDiscount > 0 && (
                  <div className="flex items-center justify-between text-[#16845B]">
                    <span>Floater Discount</span>
                    <span className="font-bold tabular-nums">
                      - {inr(totalFloaterDiscount)}
                    </span>
                  </div>
                )}

                {pq.longTermDiscount > 0 && (
                  <div className="flex items-center justify-between text-[#16845B]">
                    <span>
                      Long Term Discount ({pq.longTermDiscountRate || 0}%)
                    </span>
                    <span className="font-bold tabular-nums">
                      - {inr(pq.longTermDiscount)}
                    </span>
                  </div>
                )}

                {(pq.smokingLoading > 0 || pq.gutkhaLoading > 0) && (
                  <div className="flex items-center justify-between text-amber-700">
                    <span>Lifestyle Loading</span>
                    <span className="font-bold tabular-nums">
                      + {inr(pq.smokingLoading + pq.gutkhaLoading)}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <span className="text-[#475569]">Net Premium</span>
                  <span className="font-bold text-[#173F5F] tabular-nums">
                    {inr(pq.premWithoutServiceTax)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[#94A3B8]">
                    <span>Tax Amount (GST {pq.serviceTaxRate || 18}%)</span>
                    {pq.serviceTax === 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#16845B] px-2 py-0.5 text-[10px] font-bold text-white">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                        FREE
                      </span>
                    )}
                  </span>
                  <span className="font-semibold text-[#94A3B8] tabular-nums">
                    {inr(pq.serviceTax)}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-[#FECDD3] bg-[#FDF2F4] px-4 py-3.5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#173F5F]">
                    Final Payable Premium
                  </p>
                  <p className="text-[11px] text-[#64748B]">
                    {annualEquivalent
                      ? `Approx. ${inr(annualEquivalent)} / year • Incl. taxes`
                      : "Inclusive of all taxes"}
                  </p>
                </div>
                <span className="text-2xl sm:text-[26px] font-extrabold text-[#C83E4D] tabular-nums">
                  {inr(pq.finalPremium)}
                </span>
              </div>
            </div>

            <PreviewBenefitsCard
              durationYears={pq.duration}
              totalSaved={totalSaved}
            />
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
          handleGcDownloadQuote(sessionState, finalDetails);
        }}
      />
    </div>
  );
}
