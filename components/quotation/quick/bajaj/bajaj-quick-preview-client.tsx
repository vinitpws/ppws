"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BrandLoaderOverlay } from "@/components/ui/dual-ring-loader";
import { EmptyState } from "@/components/ui/empty-state";
import { AgentDetailsPopup } from "@/components/quotation/quick/agent-details-popup";
import {
  BAJAJ_DURATION_OPTIONS,
  buildQuickQuotationPayload,
} from "@/components/quotation/quick/bajaj/bajaj-quick-validation";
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
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Edit3,
  Hash,
  IndianRupee,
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
    SON: "Son",
    DAUG: "Daughter",
    FATH: "Father",
    MOTH: "Mother",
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
      } catch {
        // Ignore SI fetch error fallback
      } finally {
        setReloadingSi(false);
      }
    }

    const updatedPayload = buildQuickQuotationPayload(
      updatedForm,
      sessionState.originalPayload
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
    saveBajajFormDraft({
      formData: sessionState.formData,
      originalPayload: sessionState.originalPayload,
    });
    router.push(`${paths.bajajForm}?edit=1`);
  };

  if (!mounted) {
    return null;
  }

  if (!sessionState) {
    return (
      <div className="p-6 w-full">
        <Card className="border-[var(--border)] bg-white p-10 shadow-xs">
          <EmptyState
            title="No Bajaj Quick Quote Found"
            description="Your Bajaj quick quote is preserved per session. Create a new quote to inspect live premiums, riders & downloadable PDF."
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

  return (
    <div className="flex flex-col w-full">
      <BrandLoaderOverlay
        open={reQuoteMutation.isPending || reloadingSi}
        text="Recalculating Bajaj Quote..."
        subtext="Updating sum insured, plan variant & policy term premiums"
      />

      <div className="p-6 w-full space-y-5">
        {/* Solid Royal/Sky Bajaj Header Banner */}
        <section className="rounded-2xl bg-[#0277BD] px-5 py-4 sm:px-6 sm:py-5 text-white shadow-sm">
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
                    Bajaj Quick Quotation
                  </h1>
                  <span className="rounded-full bg-[#FACC15] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#173F5F]">
                    QUICK QUOTE
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-white/85 truncate">
                  Reference ID: {pq.quotationNumber || pq.transactionId || "LIVE QUOTE"} •{" "}
                  {sessionState.productName}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button
                type="button"
                size="sm"
                onClick={handleEditQuote}
                className="gap-1.5 bg-white text-[#0277BD] hover:bg-[#EAF3FA] font-semibold border-0 shadow-2xs"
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
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#01579B] border border-white/25 px-3 py-1.5 text-xs font-semibold text-white">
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
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF3FA] text-[#0277BD]">
              <Hash className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                Quotation No.
              </p>
              <p className="mt-0.5 text-xs sm:text-sm font-bold text-[#173F5F] font-mono truncate">
                {pq.quotationNumber || "—"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 rounded-2xl border border-[#E2E8F0] bg-white px-4 py-4 shadow-2xs">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF3FA] text-[#0277BD]">
              <ReceiptText className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                Transaction ID
              </p>
              <p className="mt-0.5 text-xs sm:text-sm font-bold text-[#173F5F] font-mono truncate">
                {pq.transactionId || pq.quotationNumber || "—"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 rounded-2xl border border-[#E2E8F0] bg-white px-4 py-4 shadow-2xs">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF3FA] text-[#0277BD]">
              <Shield className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                Company
              </p>
              <p className="mt-0.5 text-xs sm:text-sm font-bold text-[#173F5F] truncate">
                BAJAJ GENERAL INSURANCE
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 rounded-2xl border border-[#E2E8F0] bg-white px-4 py-4 shadow-2xs">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF3FA] text-[#0277BD]">
              <Users className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                Members
              </p>
              <p className="mt-0.5 text-xs sm:text-sm font-bold text-[#173F5F] truncate">
                {sessionState.formData.members.length} Insured{" "}
                {sessionState.formData.members.length === 1
                  ? "Member"
                  : "Members"}
              </p>
            </div>
          </div>
        </div>

        {/* Middle Row: Left Controls Card + Right Premium Summary Card */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* LEFT: Sum Insured Grid & Policy Term */}
          <div className="xl:col-span-7 rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 space-y-6 shadow-2xs">
            {sessionState.formData.family_type === "FAMILY" &&
              sumInsuredOptions.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-[#173F5F]">
                    Select Sum Insured
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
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
                            "rounded-xl border px-4 py-2.5 text-xs sm:text-[13px] font-semibold transition-colors cursor-pointer tabular-nums",
                            active
                              ? "border-[#0277BD] bg-[#0277BD] text-white shadow-2xs"
                              : "border-[#CBD5E1] bg-white text-[#173F5F] hover:border-[#0277BD] hover:bg-[#EAF3FA]"
                          )}
                        >
                          {si.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

            {subProducts.length > 1 && (
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-[#173F5F]">
                  Select Plan Variant
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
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
                          "rounded-xl border px-4 py-2.5 text-xs sm:text-[13px] font-semibold transition-colors cursor-pointer",
                          active
                            ? "border-[#0277BD] bg-[#0277BD] text-white shadow-2xs"
                            : "border-[#CBD5E1] bg-white text-[#173F5F] hover:border-[#0277BD] hover:bg-[#EAF3FA]"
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
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {BAJAJ_DURATION_OPTIONS.map((opt) => {
                  const active = opt.value === sessionState.formData.duration;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        void handleRecalculate({
                          duration:
                            opt.value as BajajQuickFormValues["duration"],
                        })
                      }
                      className={cn(
                        "rounded-xl border px-3 py-2.5 text-xs sm:text-[13px] font-semibold transition-colors cursor-pointer",
                        active
                          ? "border-[#0277BD] bg-[#0277BD] text-white shadow-2xs"
                          : "border-[#CBD5E1] bg-white text-[#173F5F] hover:border-[#0277BD] hover:bg-[#EAF3FA]"
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT: Insured Members Details on top + Premium Summary underneath */}
          <div className="xl:col-span-5 space-y-5">
            {/* Collapsible Insured Members Details Card */}
            <div className="overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-2xs">
              <button
                type="button"
                onClick={() => setMembersExpanded((v) => !v)}
                className="w-full flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4 text-left hover:bg-slate-50/60 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EAF3FA] text-[#0277BD]">
                    <Users className="h-4 w-4" />
                  </span>
                  <span className="text-sm font-bold text-[#173F5F]">
                    Insured Members Details
                  </span>
                  <span className="rounded-md bg-[#EAF3FA] px-2 py-0.5 text-xs font-bold text-[#0277BD]">
                    {sessionState.formData.members.length}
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
                  {sessionState.formData.members.map((m, idx) => {
                    const displayRel = relationDisplayName(m.relation);
                    const avatarChar = displayRel.charAt(0).toUpperCase();
                    const memberSi =
                      sessionState.formData.family_type === "FAMILY"
                        ? sessionState.formData.sum_insured
                        : m.sum_insured;

                    return (
                      <div
                        key={m.id || idx}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/60 px-4 py-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0277BD] text-xs font-bold text-white">
                            {avatarChar}
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <h4 className="text-sm font-bold text-[#173F5F] truncate">
                                {displayRel}
                              </h4>
                              {idx === 0 && (
                                <span className="rounded-md bg-[#0277BD] px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
                                  HEAD
                                </span>
                              )}
                              <span className="rounded-md border border-[#E2E8F0] bg-white px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[#475569]">
                                {m.relation}
                              </span>
                            </div>
                            <p className="mt-0.5 text-xs text-[#64748B]">
                              {m.age} Years • {m.dob}
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                            {sessionState.subProductName}
                          </p>
                          <p className="mt-0.5 text-sm sm:text-base font-extrabold text-[#173F5F] tabular-nums">
                            {inr(memberSi)}
                          </p>
                        </div>
                      </div>
                    );
                  })}

                  {sessionState.selectedRiderLabels.length > 0 && (
                    <div className="pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#173F5F] mr-1">
                        <ShieldCheck className="h-3.5 w-3.5 text-[#0277BD]" />
                        Riders:
                      </span>
                      {sessionState.selectedRiderLabels.map((lbl) => (
                        <span
                          key={lbl}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#BFDBFE] bg-[#EAF3FA] px-2 py-0.5 text-[11px] font-medium text-[#0277BD]"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          {lbl}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Proper Premium Amount Summary Card Directly Under Members */}
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-6 space-y-5 shadow-2xs">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF3FA] text-[#0277BD]">
                  <IndianRupee className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-[#173F5F]">
                    Premium Summary
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    Detailed tax &amp; fee breakdown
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

                <div className="flex items-center justify-between">
                  <span className="text-[#475569]">Loading Amount</span>
                  <span className="font-bold text-[#173F5F] tabular-nums">
                    {pq.loadingAmount > 0 ? `+ ${inr(pq.loadingAmount)}` : "₹0"}
                  </span>
                </div>

                {pq.discountAmount > 0 && (
                  <div className="flex items-center justify-between text-[#16845B]">
                    <span>Discount Amount</span>
                    <span className="font-bold tabular-nums">
                      - {inr(pq.discountAmount)}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <span className="text-[#475569]">Net Premium</span>
                  <span className="font-bold text-[#173F5F] tabular-nums">
                    {inr(pq.netPremium)}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[#94A3B8]">Tax Amount</span>
                  <span className="font-semibold text-[#94A3B8] tabular-nums">
                    {inr(pq.taxAmount)}
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-[#BFDBFE] bg-[#EAF3FA]/80 px-4 py-3.5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#173F5F]">
                    Final Payable Premium
                  </p>
                  <p className="text-[11px] text-[#64748B]">
                    Inclusive of all taxes
                  </p>
                </div>
                <span className="text-2xl sm:text-[26px] font-extrabold text-[#0277BD] tabular-nums">
                  {inr(pq.finalPremium)}
                </span>
              </div>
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
