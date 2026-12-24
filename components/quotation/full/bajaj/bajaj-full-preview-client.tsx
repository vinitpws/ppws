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
  isHiddenBajajUiRider,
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

export function BajajFullQuotationPreviewClient() {
  const router = useRouter();
  const { user } = useAuth();
  const updateQuoteMutation = useUpdateBajajFullQuotationMutation();
  const createPolicyMutation = useCreatePolicyMutation();

  const [sessionState, setSessionState] =
    useState<BajajFullPreviewSessionState | null>(null);
  const [mounted, setMounted] = useState(false);
  const [membersExpanded, setMembersExpanded] = useState(true);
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
          if (isHiddenBajajUiRider(r)) return false;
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

  const handleProceedToProposal = async () => {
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
    <div className="flex flex-col w-full">
      <BrandLoaderOverlay
        open={
          updateQuoteMutation.isPending ||
          reloadingSubMeta ||
          createPolicyMutation.isPending
        }
        text={
          createPolicyMutation.isPending
            ? "Creating Bajaj Proposal..."
            : "Recalculating Bajaj Full Quote..."
        }
        subtext={
          createPolicyMutation.isPending
            ? "Initializing policy & preparing proposer Step 1 details"
            : "Updating sum insured, plan variant & policy term premiums"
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
              label: "Bajaj",
              href: "/admin/quotations/full-quotations/create",
            },
            {
              label: "Health",
              href: "/admin/quotation/full-quotations/create/bajaj?edit=1",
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

          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#BFDBFE] dark:border-sky-900/60 bg-[#EAF3FA] dark:bg-sky-950/40 px-2.5 py-1 text-[11px] font-semibold text-[#0277BD] dark:text-sky-300">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#16845B]" />
            <span>{fd.family_type.toUpperCase()} Quote Ready</span>
          </div>
        </div>

        {/* Bajaj Royal/Sky Gradient Hero Banner */}
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0277BD] via-[#0266A4] to-[#01579B] p-4 sm:px-5 sm:py-4 2xl:px-6 2xl:py-5 text-white shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 sm:gap-4">
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base sm:text-lg 2xl:text-xl font-bold tracking-tight">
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

              <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center gap-1.5 w-full text-[11px] sm:text-xs text-white/95">
                <span className="rounded-md bg-white/15 px-2.5 py-1 font-mono font-medium text-center truncate sm:w-auto">
                  Ref: {pq.quotationNumber || pq.transactionId || "FULL QUOTE"}
                </span>
                <span
                  title={sessionState.productName}
                  className="rounded-md bg-white/15 px-2.5 py-1 font-medium text-center truncate sm:w-auto"
                >
                  {sessionState.productName}
                </span>
                {(sessionState.subProductName || fd.sub_plan || fd.plan) && (
                  <span
                    title={sessionState.subProductName || fd.sub_plan || fd.plan}
                    className="col-span-2 sm:col-span-1 rounded-md bg-white/15 px-2.5 py-1 font-medium text-center truncate sm:w-auto"
                  >
                    {sessionState.subProductName || fd.sub_plan || fd.plan}
                  </span>
                )}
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
                className="w-full lg:w-auto h-9 px-2.5 sm:px-3 text-xs gap-1.5 justify-center bg-white dark:bg-slate-900 text-[#0277BD] dark:text-sky-300 hover:bg-[#EAF3FA] dark:hover:bg-slate-800 font-semibold border-0 shadow-2xs whitespace-nowrap"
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
                  onClick={() => void handleProceedToProposal()}
                  className="w-full lg:w-auto h-9 px-2.5 sm:px-3 text-xs gap-1.5 justify-center bg-[#16845B] hover:bg-[#126b49] text-white border border-white/25 font-semibold shadow-2xs whitespace-nowrap"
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
        <div className="xl:hidden rounded-2xl border border-[#BFDBFE] dark:border-sky-900/60 bg-gradient-to-r from-[#EAF3FA] to-white dark:from-sky-950/35 dark:to-[var(--surface)] px-4 py-3 flex items-center justify-between gap-3 shadow-2xs">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#01579B] dark:text-sky-300">
              Final Payable ({fd.duration}{" "}
              {Number(fd.duration) === 1 ? "Yr" : "Yrs"})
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
            href="#bajaj-full-premium-summary"
            className="shrink-0 rounded-xl bg-[#0277BD] px-3 py-1.5 text-[11px] font-bold text-white shadow-2xs hover:bg-[#01579B] transition-colors"
          >
            Breakdown
          </a>
        </div>

        {/* 4-Card KPI Strip (2x2 on mobile, 4-col on 13" MacBook/desktop) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5 2xl:gap-4">
          <div className="flex items-center gap-2.5 sm:gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 sm:px-4 sm:py-3.5 shadow-2xs">
            <span className="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF3FA] dark:bg-sky-950/60 text-[#0277BD] dark:text-sky-400">
              <Hash className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] truncate">
                Quotation No.
              </p>
              <p className="mt-0.5 text-xs sm:text-sm font-bold text-[var(--text-primary)] font-mono truncate">
                {pq.quotationNumber || sessionState.uniqueCode || "—"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 sm:px-4 sm:py-3.5 shadow-2xs">
            <span className="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF3FA] dark:bg-sky-950/60 text-[#0277BD] dark:text-sky-400">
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

          <div className="flex items-center gap-2.5 sm:gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 sm:px-4 sm:py-3.5 shadow-2xs">
            <span className="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF3FA] dark:bg-sky-950/60 text-[#0277BD] dark:text-sky-400">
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

          <div className="flex items-center gap-2.5 sm:gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3 sm:px-4 sm:py-3.5 shadow-2xs">
            <span className="flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF3FA] dark:bg-sky-950/60 text-[#0277BD] dark:text-sky-400">
              <Users className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] truncate">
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
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-5 items-start">
          {/* LEFT: Sum Insured Grid, Plan Variant, Policy Term & Policy Summary */}
          <div className="xl:col-span-7 flex flex-col gap-4 sm:gap-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5 sm:p-5 2xl:p-6 shadow-2xs">
            <div className="space-y-4 sm:space-y-5 shrink-0">
            {fd.family_type === "FAMILY" && sumInsuredOptions.length > 0 && (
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
              <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                Policy Term (Years)
              </h3>
              <div
                className={cn(
                  "grid grid-cols-3 gap-2 sm:gap-2.5",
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
                        "rounded-xl border px-2.5 py-2.5 text-xs sm:text-[13px] font-semibold transition-all cursor-pointer",
                        active
                          ? "border-[#0277BD] bg-[#0277BD] text-white shadow-xs"
                          : "border-[var(--border)] bg-[var(--surface-muted)]/35 text-[var(--text-primary)] hover:border-[#0277BD] hover:bg-[#EAF3FA] dark:hover:bg-sky-950/30"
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
            <div className="flex flex-col rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/35 p-3.5 sm:p-4 gap-3">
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

          {/* RIGHT: Insured Members Details on top + Premium Summary underneath (matching GC Full Preview) */}
          <div className="xl:col-span-5 space-y-4 sm:space-y-5">
            {/* Collapsible Insured Members Details Card */}
            <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xs">
              <button
                type="button"
                onClick={() => setMembersExpanded((v) => !v)}
                className={cn(
                  "w-full flex items-center justify-between px-4 sm:px-5 py-3.5 text-left hover:bg-[var(--surface-muted)]/40 transition-colors cursor-pointer",
                  membersExpanded && "border-b border-[var(--border-light)]"
                )}
              >
                <div className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EAF3FA] dark:bg-sky-950/60 text-[#0277BD] dark:text-sky-400">
                    <Users className="h-4 w-4" />
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                    Insured Members Details
                  </span>
                  <span className="rounded-md bg-[#EAF3FA] dark:bg-sky-950/60 px-2 py-0.5 text-[11px] font-bold text-[#0277BD] dark:text-sky-300">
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
                <div className="p-3 sm:p-4 space-y-2.5 sm:space-y-3">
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

            {/* Premium Summary Card */}
            <div
              id="bajaj-full-premium-summary"
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 2xl:p-6 space-y-4 shadow-2xs"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF3FA] dark:bg-sky-950/60 text-[#0277BD] dark:text-sky-400">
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

              <div className="rounded-xl border border-[#BFDBFE] dark:border-sky-800 bg-gradient-to-r from-[#EAF3FA] to-[#F5FAFF] dark:from-sky-950/40 dark:to-sky-950/20 px-3.5 py-3 sm:px-4 sm:py-3.5 flex items-center justify-between gap-3">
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
              onClick={() => void handleProceedToProposal()}
              className="w-full sm:w-auto h-10 px-5 text-xs sm:text-sm gap-2 justify-center bg-[#0277BD] hover:bg-[#01579B] text-white font-semibold shadow-xs sm:ml-auto"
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
          generateAndDownloadBajajFullQuotationPdf(sessionState, finalDetails);
        }}
      />
    </div>
  );
}
