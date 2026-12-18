"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AppSelect } from "@/components/ui/app-select";
import { BrandLoaderOverlay } from "@/components/ui/dual-ring-loader";
import { EmptyState } from "@/components/ui/empty-state";
import { AgentDetailsPopup } from "@/components/quotation/quick/agent-details-popup";
import {
  DURATION_OPTIONS,
  MEDICAL_CONDITION_ITEMS,
  PLAN_9_DURATION_OPTIONS,
  ZONE_BADGE,
} from "@/components/quotation/full/bajaj/bajaj-full.constants";
import {
  buildFormDataForEdit,
  detectIsPlan1,
  detectIsPlan9,
} from "@/components/quotation/full/bajaj/bajaj-full.initial";
import {
  extractBajajFullPremiums,
  isLockedDefaultBajajFullRider,
} from "@/components/quotation/full/bajaj/bajaj-full.validation";
import { getBmiStateForMember } from "@/components/quotation/full/bajaj/bajaj-full.bmi";
import { buildFullQuotationPayload } from "@/components/quotation/full/bajaj/payloads";
import { generateAndDownloadBajajFullQuotationPdf } from "@/components/quotation/full/bajaj/bajaj-full-pdf";
import {
  parseBajajFullQuoteResponse,
  readBajajFullPreviewSession,
  saveBajajFullFormDraft,
  saveBajajFullPreviewSession,
  useCreatePolicyMutation,
  useUpdateBajajFullQuotationMutation,
} from "@/queries/quotation/quotation.queries";
import {
  getBajajRidersDropdown,
  getQuotationSumInsured,
} from "@/queries/quotation/quick-quotation.queries";
import {
  computeDefaultPolicyDates,
  toNumericValue,
} from "@/helpers/quotation.helper";
import { formatZoneDisplay, getZoneCodeValue } from "@/utils/zone.utils";
import {
  formatExternalMedicalAidDisplay,
  isExternalMedicalAidRider,
} from "@/utils/external-medical-aid";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import type {
  BajajFullFormValues,
  BajajFullMemberForm,
  BajajFullParsedMember,
  BajajFullPreviewSessionState,
} from "@/types/full-quotation";
import type { QuickQuoteAgentDetails } from "@/types/quick-quotation";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Crown,
  Download,
  Edit3,
  Hash,
  HeartPulse,
  IndianRupee,
  MapPin,
  ReceiptText,
  Shield,
  ShieldCheck,
  UserCheck,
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

function PremiumRow({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: string;
  tone?: "default" | "discount" | "loading" | "muted";
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span
        className={cn(
          tone === "discount"
            ? "text-[#16845B] dark:text-emerald-400"
            : tone === "loading"
              ? "text-amber-700 dark:text-amber-400"
              : tone === "muted"
                ? "text-[var(--text-muted)]"
                : "text-[var(--text-body)]"
        )}
      >
        {label}
      </span>
      <span
        className={cn(
          "font-bold tabular-nums",
          tone === "discount"
            ? "text-[#16845B] dark:text-emerald-400"
            : tone === "loading"
              ? "text-amber-700 dark:text-amber-400"
              : tone === "muted"
                ? "font-semibold text-[var(--text-muted)]"
                : "text-[var(--text-primary)]"
        )}
      >
        {value}
      </span>
    </div>
  );
}

function MemberCard({
  member,
  parsedMember,
  index,
  formData,
  session,
  occupationMap,
  onChangeIndividualSi,
}: {
  member: BajajFullMemberForm;
  parsedMember?: BajajFullParsedMember;
  index: number;
  formData: BajajFullFormValues;
  session: BajajFullPreviewSessionState;
  occupationMap: Map<string, string>;
  onChangeIndividualSi: (index: number, nextSi: string) => void;
}) {
  const isProposerOnly = member.relation.toUpperCase() === "PROPOSER";
  const isIndividual = formData.family_type === "INDIVIDUAL";
  const displayRel = relationDisplayName(member.relation);
  const fullName =
    [member.first_name, member.middle_name, member.last_name]
      .map((s) => s.trim())
      .filter(Boolean)
      .join(" ") ||
    parsedMember?.name ||
    displayRel;
  const avatarChar = (fullName || displayRel).charAt(0).toUpperCase();

  const memberSiRaw = isProposerOnly
    ? "0"
    : formData.family_type === "FAMILY"
      ? formData.sum_insured
      : member.sum_insured;

  const currentSi =
    session.sumInsuredOptions.find(
      (opt) =>
        opt.value === memberSiRaw ||
        opt.value.replace(/[₹,\s]/g, "") ===
          String(memberSiRaw || "").replace(/[₹,\s]/g, "")
    )?.value || memberSiRaw;

  const bmiState = !isProposerOnly
    ? getBmiStateForMember({
        height: member.height,
        weight: member.weight,
        dob: member.dob,
      })
    : null;

  const occLabel =
    occupationMap.get(member.occupation_code) ||
    member.occupation_code ||
    parsedMember?.occupation ||
    "—";

  const isPlan9 = detectIsPlan9(session.subProductName || formData.sub_plan);

  // Resolve riders for THIS member card
  const memberRiders: Array<{ key: string; label: string; valueText?: string }> =
    [];
  if (!isProposerOnly) {
    if (parsedMember?.activeRiders && parsedMember.activeRiders.length > 0) {
      parsedMember.activeRiders.forEach((ar) => {
        if (!isPlan9 && ar.key === "externalMedicalAid") return;
        if (ar.key === "externalMedicalAid") {
          memberRiders.push({
            ...ar,
            valueText: formatExternalMedicalAidDisplay(memberSiRaw, ar.valueText),
          });
        } else {
          memberRiders.push(ar);
        }
      });
    } else {
      const sourceSelected = isIndividual
        ? member.selected_riders || []
        : formData.selected_riders || [];
      (session.ridersList || []).forEach((r) => {
        const isExtAid = isExternalMedicalAidRider(r);
        if (!isPlan9 && isExtAid) return;
        const isLocked = isLockedDefaultBajajFullRider(r, isPlan9);
        if (isLocked || sourceSelected.includes(r.uuid)) {
          const amt = formData.rider_amounts?.[r.flagKey] || r.sum_insured;
          memberRiders.push({
            key: r.uuid,
            label: r.name,
            valueText: isExtAid
              ? formatExternalMedicalAidDisplay(memberSiRaw)
              : amt
                ? inr(amt)
                : undefined,
          });
        }
      });
    }
  }

  const isMemberInstaActive = isIndividual
    ? member.rider_flags?.instaShield === "Y" ||
      memberRiders.some((r) => r.label.toLowerCase().includes("insta"))
    : formData.rider_flags?.instaShield === "Y" ||
      memberRiders.some((r) => r.label.toLowerCase().includes("insta"));

  const medSource = isIndividual
    ? member.medical_conditions
    : formData.medical_conditions;
  const activeMedLabels = MEDICAL_CONDITION_ITEMS.filter(
    (item) => medSource?.[item.key]
  ).map((item) => item.label);

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/50 px-4 py-3 space-y-2.5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0277BD] text-xs font-bold text-white">
            {avatarChar}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h4 className="text-sm font-bold text-[var(--text-primary)] truncate">
                {fullName}
              </h4>
              {member.is_head && (
                <span className="inline-flex items-center gap-0.5 rounded-md bg-[#0277BD] px-1.5 py-0.5 text-[9px] font-bold uppercase text-white">
                  <Crown className="h-2.5 w-2.5" />
                  HEAD
                </span>
              )}
              {isProposerOnly && (
                <span className="rounded-md border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/60 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-800 dark:text-amber-300">
                  PROPOSER ONLY
                </span>
              )}
              <span className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[var(--text-body)]">
                {member.relation}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {member.age ? `${member.age} Years` : "Covered"} • {member.dob}
              {bmiState ? ` • BMI ${bmiState.bmi}` : ""}
            </p>
          </div>
        </div>

        <div className="text-right shrink-0">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            {isProposerOnly ? "Role" : session.subProductName}
          </p>
          <p className="mt-0.5 text-sm sm:text-base font-extrabold text-[var(--text-primary)] tabular-nums">
            {isProposerOnly ? "Proposer" : inr(memberSiRaw)}
          </p>
          {parsedMember && parsedMember.premium > 0 && (
            <p className="text-[11px] font-semibold text-[#0277BD] dark:text-sky-400 tabular-nums">
              {inr(parsedMember.premium)}
            </p>
          )}
        </div>
      </div>

      {/* Occupation, Income & Live BMI Pill */}
      {!isProposerOnly && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border)]/70 text-[11px]">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[var(--text-secondary)]">
            <span>
              <strong className="text-[var(--text-primary)]">Occ:</strong>{" "}
              {occLabel}
            </span>
            {toNumericValue(member.monthly_income) > 0 && (
              <span>
                <strong className="text-[var(--text-primary)]">Income:</strong>{" "}
                {inr(member.monthly_income)}/mo
              </span>
            )}
            {member.height && member.weight && (
              <span>
                {member.height}cm • {member.weight}kg
              </span>
            )}
          </div>

          {bmiState && (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold",
                bmiState.colorClass
              )}
            >
              <Activity className="h-2.5 w-2.5" />
              {bmiState.bmi} • {bmiState.category}
            </span>
          )}
        </div>
      )}

      {/* Individual Inline Sum Insured Selector */}
      {isIndividual && !isProposerOnly && session.sumInsuredOptions.length > 0 && (
        <div className="pt-2.5 border-t border-[var(--border)] flex items-center justify-between gap-3">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)] shrink-0">
            Sum Insured
          </span>
          <div className="w-44 sm:w-48">
            <AppSelect
              options={session.sumInsuredOptions}
              value={currentSi}
              size="sm"
              searchable={false}
              placeholder="Select Sum Insured"
              onChange={(val) => onChangeIndividualSi(index, val)}
            />
          </div>
        </div>
      )}

      {/* Member-Level Riders & Medical Declarations */}
      {!isProposerOnly &&
        (memberRiders.length > 0 ||
          isMemberInstaActive ||
          activeMedLabels.length > 0) && (
          <div className="pt-2.5 border-t border-[var(--border)]/70 space-y-2">
            {memberRiders.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[var(--text-primary)] mr-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#0277BD]" />
                  Riders:
                </span>
                {memberRiders.map((r) => (
                  <span
                    key={`${member.id}_${r.key}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#BFDBFE] dark:border-sky-800 bg-[#EAF3FA] dark:bg-sky-950/50 px-2 py-0.5 text-[10px] font-medium text-[#0277BD] dark:text-sky-300"
                  >
                    <CheckCircle2 className="h-3 w-3 shrink-0" />
                    {r.label}
                    {r.valueText ? ` — ${r.valueText}` : ""}
                  </span>
                ))}
              </div>
            )}

            {(isMemberInstaActive || activeMedLabels.length > 0) && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mr-1">
                  <HeartPulse className="h-3 w-3 text-[#16845B]" />
                  Insta Shield Health:
                </span>
                {activeMedLabels.length === 0 ? (
                  <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="h-3 w-3" />
                    None of the Above
                  </span>
                ) : (
                  activeMedLabels.map((cond) => (
                    <span
                      key={cond}
                      className="inline-flex items-center rounded-md border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:text-amber-300"
                    >
                      {cond}
                    </span>
                  ))
                )}
              </div>
            )}
          </div>
        )}
    </div>
  );
}

function MemberBottomSheet({
  finalPremium,
  basePremium,
  netPremium,
  taxAmount,
  open,
  onToggle,
  onDownload,
  onProceedProposal,
  creatingPolicy,
  canProceedProposal,
}: {
  finalPremium: number;
  basePremium: number;
  netPremium: number;
  taxAmount: number;
  open: boolean;
  onToggle: () => void;
  onDownload: () => void;
  onProceedProposal: () => void;
  creatingPolicy: boolean;
  canProceedProposal: boolean;
}) {
  return (
    <div className="xl:hidden fixed inset-x-0 bottom-0 z-30 border-t border-[var(--input-border)] bg-[var(--surface)] px-4 py-3 shadow-lg">
      {open && (
        <div className="mb-3 space-y-2 border-b border-[var(--border)] pb-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-[var(--text-secondary)]">Base Premium</span>
            <span className="font-bold text-[var(--text-primary)] tabular-nums">
              {inr(basePremium)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[var(--text-secondary)]">Net Premium</span>
            <span className="font-bold text-[var(--text-primary)] tabular-nums">
              {inr(netPremium)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[var(--text-secondary)]">Tax Amount</span>
            <span className="font-semibold text-[var(--text-secondary)] tabular-nums">
              {inr(taxAmount)}
            </span>
          </div>
        </div>
      )}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onToggle}
          className="flex items-center gap-2 text-left cursor-pointer"
        >
          <div>
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Final Payable
            </span>
            <span className="text-lg font-extrabold text-[#0277BD] dark:text-sky-400 tabular-nums">
              {inr(finalPremium)}
            </span>
          </div>
          {open ? (
            <ChevronDown className="h-4 w-4 text-[var(--text-secondary)]" />
          ) : (
            <ChevronUp className="h-4 w-4 text-[var(--text-secondary)]" />
          )}
        </button>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            onClick={onDownload}
            className="gap-1.5 bg-[#176B64] hover:bg-[#10534E] text-white font-semibold"
          >
            <Download className="h-3.5 w-3.5" />
            Download PDF
          </Button>
          {canProceedProposal && (
            <Button
              type="button"
              size="sm"
              isLoading={creatingPolicy}
              onClick={onProceedProposal}
              className="gap-1 bg-[#0277BD] hover:bg-[#01579B] text-white font-semibold"
            >
              Proposal
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

export function BajajFullQuotationPreviewClient() {
  const router = useRouter();
  const { user } = useAuth();
  const updateQuoteMutation = useUpdateBajajFullQuotationMutation();
  const createPolicyMutation = useCreatePolicyMutation();

  const [sessionState, setSessionState] =
    useState<BajajFullPreviewSessionState | null>(null);
  const [mounted, setMounted] = useState(false);
  const [membersExpanded, setMembersExpanded] = useState(true);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [agentPopupOpen, setAgentPopupOpen] = useState(false);
  const [reloadingSubMeta, setReloadingSubMeta] = useState(false);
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
    const saved = readBajajFullPreviewSession();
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
    patch: Partial<BajajFullFormValues>,
    nextSubProductUuid?: string
  ) => {
    if (!sessionState) return;
    const prevForm = sessionState.formData;
    const updatedForm: BajajFullFormValues = {
      ...prevForm,
      ...patch,
      members: patch.members ?? prevForm.members,
    };

    let updatedSiOptions = sessionState.sumInsuredOptions;
    let updatedRidersList = sessionState.ridersList;
    let nextSubProductName = sessionState.subProductName;

    if (
      nextSubProductUuid &&
      nextSubProductUuid !== prevForm.sub_product_uuid
    ) {
      const targetSub = sessionState.subProducts.find(
        (s) => s.uuid === nextSubProductUuid
      );
      nextSubProductName =
        targetSub?.sub_product_name || sessionState.subProductName;

      const isP1 = detectIsPlan1(nextSubProductName, targetSub?.raw);
      updatedForm.plan = isP1 ? "Plan 1" : "Plan 9";
      updatedForm.sub_plan = isP1 ? "MHCP Plan 1" : "MHCP Plan 9";
      if (isP1 && Number(updatedForm.duration) > 3) {
        updatedForm.duration = "3";
        updatedForm.policy_period = "3600";
        const dates = computeDefaultPolicyDates(3);
        updatedForm.policy_start_date = dates.policy_start_date;
        updatedForm.policy_end_date = dates.policy_end_date;
      }

      setReloadingSubMeta(true);
      try {
        const [fetchedSi, fetchedRiders] = await Promise.all([
          getQuotationSumInsured(nextSubProductUuid),
          getBajajRidersDropdown(nextSubProductUuid),
        ]);
        if (fetchedSi.length > 0) {
          updatedSiOptions = fetchedSi;
          if (updatedForm.family_type === "INDIVIDUAL") {
            updatedForm.members = updatedForm.members.map((m) => {
              if (m.relation.toUpperCase() === "PROPOSER") return m;
              const exists = fetchedSi.some(
                (si) => si.value === m.sum_insured
              );
              return exists ? m : { ...m, sum_insured: fetchedSi[0].value };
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
        if (fetchedRiders.length > 0) {
          updatedRidersList = fetchedRiders;
        }
      } catch {
        // Fallback to existing SI / riders if transient error
      } finally {
        setReloadingSubMeta(false);
      }
    }

    const targetSubProduct =
      sessionState.subProducts.find(
        (s) => s.uuid === (nextSubProductUuid || updatedForm.sub_product_uuid)
      ) || null;

    const updatedPayload = buildFullQuotationPayload(updatedForm, {
      subProductName: nextSubProductName,
      productCode: sessionState.productCode,
      subProductRaw: targetSubProduct?.raw,
      ridersList: updatedRidersList,
      occupationsList: sessionState.occupationsList,
      sumInsuredOptions: updatedSiOptions,
      previousPayload: sessionState.originalPayload,
    });

    try {
      const result = await updateQuoteMutation.mutateAsync({
        quotationUuid: sessionState.quotationUuid,
        payload: updatedPayload,
      });
      const parsedQuote = parseBajajFullQuoteResponse(result.raw, updatedForm);

      if (parsedQuote.errorMessage) {
        toast.error(parsedQuote.errorMessage);
        return;
      }

      const nextIsPlan9 = detectIsPlan9(nextSubProductName, targetSubProduct?.raw);
      const effectivePolicySi =
        updatedForm.family_type === "FAMILY"
          ? updatedForm.sum_insured
          : updatedForm.members[0]?.sum_insured;
      const updatedRiderLabels = (updatedRidersList || [])
        .filter((r) => {
          if (!nextIsPlan9 && isExternalMedicalAidRider(r)) return false;
          return (
            isLockedDefaultBajajFullRider(r, nextIsPlan9) ||
            updatedForm.selected_riders.includes(r.uuid)
          );
        })
        .map((r) =>
          isExternalMedicalAidRider(r)
            ? `${r.name} (${formatExternalMedicalAidDisplay(effectivePolicySi)})`
            : r.name
        );

      const nextSession: BajajFullPreviewSessionState = {
        ...sessionState,
        formData: updatedForm,
        originalPayload: updatedPayload,
        quotationData: result.raw,
        parsedQuote,
        quotationUuid: result.uuid || sessionState.quotationUuid,
        uniqueCode: result.unique_code || sessionState.uniqueCode,
        quotationFile: result.quotationFile || sessionState.quotationFile,
        sumInsuredOptions: updatedSiOptions,
        ridersList: updatedRidersList,
        selectedRiderLabels:
          updatedRiderLabels.length > 0
            ? updatedRiderLabels
            : sessionState.selectedRiderLabels,
        subProductName: nextSubProductName,
        updatedAt: new Date().toISOString(),
      };

      setSessionState(nextSession);
      saveBajajFullPreviewSession(nextSession);
      saveBajajFullFormDraft({
        formData: updatedForm,
        originalPayload: updatedPayload,
      });
      toast.success("Bajaj Full Quotation updated successfully.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to update Bajaj quotation.");
    }
  };

  const handleEditQuote = () => {
    if (!sessionState) return;
    const editFormData = buildFormDataForEdit(sessionState);
    saveBajajFullFormDraft({
      formData: editFormData,
      originalPayload: sessionState.originalPayload,
    });
    router.push("/admin/quotation/full-quotations/create/bajaj?edit=1");
  };

  const handleProceedToProposal = async () => {
    if (!sessionState?.quotationUuid) {
      toast.error("Quotation UUID missing. Please re-submit quotation first.");
      return;
    }
    try {
      const res = await createPolicyMutation.mutateAsync({
        quotation_uuid: sessionState.quotationUuid,
        company_type: "BAJAJ",
      });
      toast.success("Proposal initialized! Redirecting to Bajaj Proposal...");
      router.push(`/admin/bajaj-proposal/${res.policy_uuid}`);
    } catch (err: any) {
      toast.error(err?.message || "Failed to proceed to proposal.");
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
            title="No Bajaj Full Quotation Found"
            description="Create a Bajaj Full Quotation to inspect live member underwriting, riders, BMI & downloadable PDF."
            action={
              <Button
                type="button"
                variant="teal"
                size="sm"
                onClick={() =>
                  router.push("/admin/quotation/full-quotations/create/bajaj")
                }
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
  const premiums = extractBajajFullPremiums(pq);
  const fd = sessionState.formData;
  const sumInsuredOptions = sessionState.sumInsuredOptions;
  const isIndividual = fd.family_type === "INDIVIDUAL";
  const isPlan9 = detectIsPlan9(sessionState.subProductName || fd.sub_plan);
  const durationOpts = isPlan9 ? PLAN_9_DURATION_OPTIONS : DURATION_OPTIONS;
  const zoneCode = getZoneCodeValue(fd.zone);
  const zoneMeta =
    zoneCode === "1" || zoneCode === "2" || zoneCode === "3"
      ? ZONE_BADGE[zoneCode]
      : null;

  const occupationMap = new Map(
    (sessionState.occupationsList || []).map((o) => [o.value, o.label])
  );

  return (
    <div className="flex flex-col w-full pb-24 xl:pb-0">
      <BrandLoaderOverlay
        open={updateQuoteMutation.isPending || reloadingSubMeta}
        text="Recalculating Bajaj Full Quote..."
        subtext="Updating sum insured, plan variant & policy term premiums"
      />

      <div className="p-6 w-full space-y-5">
        {/* Solid Royal/Sky Bajaj Header Banner — Matching Quick Quotation Preview */}
        <section className="rounded-2xl bg-[#0277BD] px-5 py-4 sm:px-6 sm:py-5 text-white shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <button
                type="button"
                onClick={() =>
                  router.push("/admin/quotations/full-quotations/create")
                }
                aria-label="Back to providers"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25 cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-lg sm:text-xl font-bold tracking-tight">
                    Bajaj Full Quotation
                  </h1>
                  <span className="rounded-full bg-[#FACC15] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#173F5F]">
                    FULL QUOTE
                  </span>
                  {!fd.selfcoveredflag && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold text-white">
                      <UserCheck className="h-3 w-3" />
                      Proposer Only (Not Insured)
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-white/85 truncate">
                  Reference ID:{" "}
                  {pq.quotationNumber || pq.transactionId || "FULL QUOTE"} •{" "}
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
              {sessionState.quotationUuid && (
                <Button
                  type="button"
                  size="sm"
                  isLoading={createPolicyMutation.isPending}
                  onClick={() => void handleProceedToProposal()}
                  className="gap-1.5 bg-[#16845B] hover:bg-[#126b49] text-white border border-white/25 font-semibold shadow-2xs"
                >
                  Proceed to Proposal
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              )}
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#01579B] border border-white/25 px-3 py-1.5 text-xs font-semibold text-white">
                <Users className="h-3.5 w-3.5" />
                {fd.family_type}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#16845B] border border-white/25 px-3 py-1.5 text-xs font-semibold text-white shadow-2xs">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Success
              </span>
            </div>
          </div>
        </section>

        {/* 4-Card KPI Strip — Matching Quick Quotation Preview */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="flex items-center gap-3.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-4 shadow-2xs">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF3FA] dark:bg-sky-950/60 text-[#0277BD] dark:text-sky-400">
              <Hash className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Quotation No.
              </p>
              <p className="mt-0.5 text-xs sm:text-sm font-bold text-[var(--text-primary)] font-mono truncate">
                {pq.quotationNumber || sessionState.uniqueCode || "—"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-4 shadow-2xs">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF3FA] dark:bg-sky-950/60 text-[#0277BD] dark:text-sky-400">
              <ReceiptText className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Transaction ID
              </p>
              <p className="mt-0.5 text-xs sm:text-sm font-bold text-[var(--text-primary)] font-mono truncate">
                {pq.transactionId || pq.quotationNumber || "—"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-4 shadow-2xs">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF3FA] dark:bg-sky-950/60 text-[#0277BD] dark:text-sky-400">
              <Shield className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Company
              </p>
              <p className="mt-0.5 text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate">
                BAJAJ GENERAL INSURANCE
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-4 shadow-2xs">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF3FA] dark:bg-sky-950/60 text-[#0277BD] dark:text-sky-400">
              <Users className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Members
              </p>
              <p className="mt-0.5 text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate">
                {fd.members.length} Insured{" "}
                {fd.members.length === 1 ? "Member" : "Members"}
              </p>
            </div>
          </div>
        </div>

        {/* Middle Row: Left Controls Card (7 cols) + Right Members & Premium Summary (5 cols) */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
          {/* LEFT: Sum Insured Grid, Plan Variant, Policy Term & Policy Summary */}
          <div className="xl:col-span-7 flex h-full flex-col gap-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 shadow-2xs">
            <div className="space-y-6 shrink-0">
            {fd.family_type === "FAMILY" && sumInsuredOptions.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  Select Sum Insured
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {sumInsuredOptions.map((si) => {
                    const active = si.value === fd.sum_insured;
                    return (
                      <button
                        key={si.uuid}
                        type="button"
                        onClick={() =>
                          void handleRecalculate({
                            sum_insured: si.value,
                            members: fd.members.map((m) => ({
                              ...m,
                              sum_insured:
                                m.relation.toUpperCase() === "PROPOSER"
                                  ? ""
                                  : si.value,
                            })),
                          })
                        }
                        className={cn(
                          "rounded-xl border px-4 py-2.5 text-xs sm:text-[13px] font-semibold transition-colors cursor-pointer tabular-nums",
                          active
                            ? "border-[#0277BD] bg-[#0277BD] text-white shadow-2xs"
                            : "border-[var(--input-border)] bg-[var(--surface)] text-[var(--text-primary)] hover:border-[#0277BD] hover:bg-[#EAF3FA] dark:hover:bg-sky-950/30"
                        )}
                      >
                        {si.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="space-y-3">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Policy Term (Years)
              </h3>
              <div
                className={cn(
                  "grid grid-cols-2 gap-2.5",
                  durationOpts.length === 5
                    ? "sm:grid-cols-5"
                    : "sm:grid-cols-3"
                )}
              >
                {durationOpts.map((opt) => {
                  const active = opt.value === fd.duration;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        const durNum = Number(opt.value) || 1;
                        const dates = computeDefaultPolicyDates(durNum);
                        void handleRecalculate({
                          duration: opt.value,
                          policy_period: String(durNum * 1200),
                          policy_start_date: dates.policy_start_date,
                          policy_end_date: dates.policy_end_date,
                        });
                      }}
                      className={cn(
                        "rounded-xl border px-3 py-2.5 text-xs sm:text-[13px] font-semibold transition-colors cursor-pointer",
                        active
                          ? "border-[#0277BD] bg-[#0277BD] text-white shadow-2xs"
                          : "border-[var(--input-border)] bg-[var(--surface)] text-[var(--text-primary)] hover:border-[#0277BD] hover:bg-[#EAF3FA] dark:hover:bg-sky-950/30"
                      )}
                    >
                      {opt.label.replace(/\s*\(\d+\)/, "")}
                    </button>
                  );
                })}
              </div>
            </div>
            </div>

            {/* Policy Details & Location Summary */}
            <div className="flex flex-1 flex-col rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/50 p-4 gap-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                  Policy Coverage &amp; Location Summary
                </h4>
                {zoneMeta && (
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold",
                      zoneMeta.badgeClass
                    )}
                  >
                    <MapPin className="h-3 w-3" />
                    {zoneMeta.label}
                  </span>
                )}
              </div>

              <div className="grid flex-1 auto-rows-fr grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                <div className="flex flex-col justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 shadow-2xs">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] block">
                    Business Type
                  </span>
                  <span className="mt-1 block font-bold text-[var(--text-primary)]">
                    {fd.business_type}
                  </span>
                </div>
                <div className="flex flex-col justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 shadow-2xs">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] block">
                    Plan / Variant
                  </span>
                  <span className="mt-1 block font-bold text-[var(--text-primary)] truncate">
                    {sessionState.subProductName || fd.sub_plan || fd.plan}
                  </span>
                </div>
                <div className="flex flex-col justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 shadow-2xs">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] block">
                    Payment Mode
                  </span>
                  <span className="mt-1 block font-bold text-[var(--text-primary)]">
                    {fd.payment_frequency === "FULL"
                      ? "One-Time (Full)"
                      : fd.payment_frequency.replace("_", "-")}
                  </span>
                </div>
                <div className="flex flex-col justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 shadow-2xs">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] block">
                    Location / Zone
                  </span>
                  <span className="mt-1 inline-flex items-center gap-1 font-bold text-[var(--text-primary)]">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#0277BD]" />
                    <span className="truncate">
                      {[fd.city, fd.pin_code, formatZoneDisplay(fd.zone)]
                        .filter(Boolean)
                        .join(" • ")}
                    </span>
                  </span>
                </div>
                <div className="flex flex-col justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 shadow-2xs">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] block">
                    Policy Period
                  </span>
                  <span className="mt-1 inline-flex items-center gap-1 font-bold text-[var(--text-primary)]">
                    <CalendarClock className="h-3.5 w-3.5 shrink-0 text-[#0277BD]" />
                    <span>
                      {fd.policy_start_date && fd.policy_end_date
                        ? `${fd.policy_start_date} – ${fd.policy_end_date}`
                        : `${fd.duration} Year(s)`}
                    </span>
                  </span>
                </div>
                <div className="flex flex-col justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 shadow-2xs">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] block">
                    Coverage Sum Insured
                  </span>
                  <span className="mt-1 block font-bold text-[var(--text-primary)] tabular-nums">
                    {fd.family_type === "FAMILY" && fd.sum_insured
                      ? inr(fd.sum_insured)
                      : "Individual SI"}
                  </span>
                </div>
                <div className="flex flex-col justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 shadow-2xs">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] block">
                    PED / Disease Wait
                  </span>
                  <span className="mt-1 block font-bold text-[var(--text-primary)]">
                    {fd.ped_waiting_period}m / {fd.specific_disease_waiting}m
                  </span>
                </div>
                <div className="flex flex-col justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 shadow-2xs">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] block">
                    Pre / Post Hosp.
                  </span>
                  <span className="mt-1 block font-bold text-[var(--text-primary)]">
                    {fd.pre_hospitalization}d / {fd.post_hospitalization}d
                  </span>
                </div>
                {isPlan9 ? (
                  <>
                    <div className="flex flex-col justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 shadow-2xs">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] block">
                        Voluntary Co-Pay
                      </span>
                      <span className="mt-1 block font-bold text-[var(--text-primary)]">
                        {fd.voluntary_co_pay || "0% (Nil)"}
                      </span>
                    </div>
                    <div className="flex flex-col justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 shadow-2xs">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] block">
                        Deductible
                      </span>
                      <span className="mt-1 block font-bold text-[var(--text-primary)]">
                        {Number(fd.voluntary_aggregate_deductible) > 0
                          ? inr(fd.voluntary_aggregate_deductible)
                          : "₹0 (Nil)"}
                      </span>
                    </div>
                    <div className="flex flex-col justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 shadow-2xs">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] block">
                        Consumables
                      </span>
                      <span className="mt-1 block font-bold text-[var(--text-primary)]">
                        {fd.consumable || "No"}
                      </span>
                    </div>
                    <div className="flex flex-col justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 shadow-2xs">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] block">
                        Cumulative Bonus
                      </span>
                      <span className="mt-1 block font-bold text-[var(--text-primary)]">
                        {fd.cumulative_bonus_options || "Not Applicable"}
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="flex flex-col justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5 shadow-2xs">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] block">
                      Family Type
                    </span>
                    <span className="mt-1 block font-bold text-[var(--text-primary)]">
                      {fd.family_type}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT: Premium Summary on top + Collapsible Insured Members Details underneath */}
          <div className="xl:col-span-5 flex h-full flex-col gap-5">
            {/* Premium Summary Card */}
            <div className="shrink-0 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-5 shadow-2xs">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF3FA] dark:bg-sky-950/60 text-[#0277BD] dark:text-sky-400">
                  <IndianRupee className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-[var(--text-primary)]">
                    Premium Summary
                  </h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Detailed tax &amp; discount breakdown
                  </p>
                </div>
              </div>

              <div className="space-y-3 text-sm pt-1">
                <PremiumRow
                  label="Base Premium"
                  value={inr(premiums.basePremium)}
                />

                <PremiumRow
                  label="Loading Amount"
                  value={
                    premiums.loadingAmount > 0
                      ? `+ ${inr(premiums.loadingAmount)}`
                      : "₹0"
                  }
                  tone={premiums.loadingAmount > 0 ? "loading" : "default"}
                />

                {premiums.discountAmount > 0 && (
                  <PremiumRow
                    label="Discount Amount"
                    value={`- ${inr(premiums.discountAmount)}`}
                    tone="discount"
                  />
                )}

                <PremiumRow
                  label="Net Premium"
                  value={inr(premiums.netPremium)}
                />

                <PremiumRow
                  label="Tax Amount (GST)"
                  value={inr(premiums.taxAmount)}
                  tone="muted"
                />
              </div>

              <div className="rounded-xl border border-[#BFDBFE] dark:border-sky-800 bg-[#EAF3FA]/80 dark:bg-sky-950/40 px-4 py-3.5 flex items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-primary)]">
                    Final Payable Premium
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Inclusive of all taxes
                  </p>
                </div>
                <span className="text-2xl sm:text-[26px] font-extrabold text-[#0277BD] dark:text-sky-400 tabular-nums">
                  {inr(premiums.finalPremium)}
                </span>
              </div>
            </div>

            {/* Collapsible Insured Members Details Card */}
            <div className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xs">
              <button
                type="button"
                onClick={() => setMembersExpanded((v) => !v)}
                className={cn(
                  "w-full flex items-center justify-between px-5 py-4 text-left hover:bg-[var(--surface-hover)]/40 transition-colors cursor-pointer",
                  membersExpanded && "border-b border-[var(--border)]"
                )}
              >
                <div className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EAF3FA] dark:bg-sky-950/60 text-[#0277BD] dark:text-sky-400">
                    <Users className="h-4 w-4" />
                  </span>
                  <span className="text-sm font-bold text-[var(--text-primary)]">
                    Insured Members Details
                  </span>
                  <span className="rounded-md bg-[#EAF3FA] dark:bg-sky-950/60 px-2 py-0.5 text-xs font-bold text-[#0277BD] dark:text-sky-300">
                    {fd.members.length}
                  </span>
                </div>
                {membersExpanded ? (
                  <ChevronUp className="h-4 w-4 text-[var(--text-secondary)]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[var(--text-secondary)]" />
                )}
              </button>

              {membersExpanded && (
                <div className="p-4 space-y-3">
                  {fd.members.map((m, idx) => (
                    <MemberCard
                      key={m.id || idx}
                      member={m}
                      parsedMember={pq.members[idx]}
                      index={idx}
                      formData={fd}
                      session={sessionState}
                      occupationMap={occupationMap}
                      onChangeIndividualSi={(targetIdx, nextSi) => {
                        const nextMembers = fd.members.map((mem, i) =>
                          i === targetIdx
                            ? { ...mem, sum_insured: nextSi }
                            : mem
                        );
                        void handleRecalculate({ members: nextMembers });
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Responsive Mobile Sticky Bottom Sheet */}
      <MemberBottomSheet
        finalPremium={premiums.finalPremium}
        basePremium={premiums.basePremium}
        netPremium={premiums.netPremium}
        taxAmount={premiums.taxAmount}
        open={mobileSheetOpen}
        onToggle={() => setMobileSheetOpen((v) => !v)}
        onDownload={() => setAgentPopupOpen(true)}
        onProceedProposal={() => void handleProceedToProposal()}
        creatingPolicy={createPolicyMutation.isPending}
        canProceedProposal={Boolean(sessionState.quotationUuid)}
      />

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
          generateAndDownloadBajajFullQuotationPdf(sessionState, finalDetails);
        }}
      />
    </div>
  );
}
