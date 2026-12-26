"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BrandLoaderOverlay } from "@/components/ui/dual-ring-loader";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import { Skeleton } from "@/components/ui/skeleton";
import { Step1ProposerDetail } from "@/components/policy/gc/steps/step1-proposer-detail";
import { Step2AddressDetail } from "@/components/policy/gc/steps/step2-address-detail";
import { Step3PlanDetail } from "@/components/policy/gc/steps/step3-plan-detail";
import { Step4FamilyDetail } from "@/components/policy/gc/steps/step4-family-detail";
import { mapProposalApiToRecord } from "@/components/policy/gc/gc-proposal.utils";
import {
  GcRenewStepper,
  getGcRenewStepRank,
} from "@/components/policy/renew/gc/gc-renew-stepper";
import {
  buildManualStep1Payload,
  buildManualStep2Payload,
  buildManualStep3Payload,
  buildManualStep4Payload,
  buildManualStep41Payload,
  buildStep4MembersFromRenewalQuote,
  fixStep4NomineesAndRelations,
  parseGcRenewalQuoteResponse,
  parseGcRenewViewStep,
} from "@/components/policy/renew/gc/gc-renew.utils";
import { parseAnyDateToParts } from "@/components/policy/gc/gc-proposal.utils";
import { GcRenewStep1Search } from "@/components/policy/renew/gc/standard/gc-renew-step1-search";
import { GcRenewStep2Kyc } from "@/components/policy/renew/gc/standard/gc-renew-step2-kyc";
import { GcRenewStep3Payment } from "@/components/policy/renew/gc/standard/gc-renew-step3-payment";
import { GcRenewStep4Summary } from "@/components/policy/renew/gc/standard/gc-renew-step4-summary";
import { GcRenewSearchForm } from "@/components/policy/renew/gc/manual/gc-renew-search-form";
import { GcRenewExistingPolicyForm } from "@/components/policy/renew/gc/manual/gc-renew-existing-policy-form";
import { GcRenewExistingPolicyDetails } from "@/components/policy/renew/gc/manual/gc-renew-existing-policy-details";
import {
  useGcRenewDetailsQuery,
  useRenewGcPolicyMutation,
} from "@/queries/policy/gc-renew.queries";
import { cn } from "@/lib/utils";
import type {
  GcCkycState,
  GcPaymentReceipt,
  GcProposalRecord,
  GcStep1ProposerValues,
  GcStep2AddressValues,
  GcStep3PlanValues,
  GcStep4MemberValues,
} from "@/types/gc-proposal";
import type {
  GcRenewManualStep,
  GcRenewSearchResult,
  GcRenewStandardData,
  GcRenewStep41Values,
  GcRenewViewStep,
  GcRenewZone,
} from "@/types/gc-renew";
import { ArrowLeft, RefreshCw, ShieldCheck } from "lucide-react";
import { sanitizeNonUuidText } from "@/lib/regex";
import { toast } from "sonner";

const EMPTY_STEP41: GcRenewStep41Values = {
  basic_premium: "",
  premium_amount: "",
  payment_type: "PAYU",
  transaction_id: "",
  payment_screenshot: "",
  payment_screenshot_url: "",
  order_id: "",
  emi_amount: "",
  downpayment_amount: "",
  emi_tenure: "",
  loan_id: "",
  policy_number: "",
  start_date: { day: "", month: "", year: "" },
  end_date: { day: "", month: "", year: "" },
  login_date: { day: "", month: "", year: "" },
};

function createInitialRecord(policyUuid: string): GcProposalRecord {
  const base = mapProposalApiToRecord({}, policyUuid);
  return {
    ...base,
    step1: {
      ...base.step1,
      client_status: "EXISTING",
      business_type: "renew",
    },
  };
}

interface GcRenewParentProps {
  routePolicyUuid?: string;
}

/**
 * Shared parent orchestrator for Generali Central Policy Renewal:
 * Supports both Standard (4-step) and Manual (5-step + 4.1) flows driven by URL query state.
 */
export function GcRenewParent({ routePolicyUuid = "" }: GcRenewParentProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const urlStepParam = searchParams.get("step");
  const urlManualParam = searchParams.get("manual") === "true";
  const urlUuidParam = searchParams.get("uuid") || "";

  const resolvedInitialUuid = (routePolicyUuid || urlUuidParam || "").trim();

  const [policyUuid, setPolicyUuid] = useState<string>(resolvedInitialUuid);
  const [isManual, setIsManual] = useState<boolean>(urlManualParam);
  const [currentStep, setCurrentStep] = useState<GcRenewViewStep>(() =>
    parseGcRenewViewStep(urlStepParam || 1, urlManualParam)
  );
  const [maxReachedStep, setMaxReachedStep] = useState<GcRenewViewStep>(() =>
    parseGcRenewViewStep(urlStepParam || 1, urlManualParam)
  );

  // Proposal & Manual shared state
  const [proposal, setProposal] = useState<GcProposalRecord>(() =>
    createInitialRecord(resolvedInitialUuid)
  );
  const [step41, setStep41] = useState<GcRenewStep41Values>(EMPTY_STEP41);
  const [clientUuid, setClientUuid] = useState<string>("");
  const [clientMemberUuid, setClientMemberUuid] = useState<string>("");
  const [policyPDF, setPolicyPDF] = useState<string>("");
  const [rawDetails, setRawDetails] = useState<Record<string, any>>({});

  // Standard & Search shared state
  const [standardData, setStandardData] = useState<GcRenewStandardData>({
    policy_uuid: resolvedInitialUuid,
    old_policy_number: "",
    end_date: "",
    mobile_number: "",
    risk_manager_uuid: "",
    zone: "",
    zone_decision: "",
  });
  const [zoneCheckStale, setZoneCheckStale] = useState<boolean>(false);
  const [paymentReceipt, setPaymentReceipt] = useState<GcPaymentReceipt | null>(
    null
  );
  const [pendingBackTarget, setPendingBackTarget] = useState<
    GcRenewViewStep | "LANDING" | null
  >(null);

  const hydratedUuidRef = useRef<string>("");
  const detailsQuery = useGcRenewDetailsQuery(policyUuid);
  const renewMutation = useRenewGcPolicyMutation();

  const scrollToTop = useCallback(() => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, []);

  // Keep URL query & pathname synchronized when UUID / step / manual changes
  const syncUrlState = useCallback(
    (
      nextUuid: string,
      nextStep: GcRenewViewStep,
      nextManual: boolean,
      replaceMethod: "router" | "history" = "history"
    ) => {
      if (typeof window === "undefined") return;
      const params = new URLSearchParams(window.location.search);
      params.set("step", String(nextStep));
      params.delete("uuid");
      if (nextManual) {
        params.set("manual", "true");
      } else {
        params.delete("manual");
      }

      const validRealUuid =
        Boolean(nextUuid) && !nextUuid.startsWith("MANUAL_");
      const targetPath = validRealUuid
        ? `/admin/policy/renew/gc/${encodeURIComponent(nextUuid)}`
        : "/admin/policy/renew/gc";
      const targetUrl = `${targetPath}?${params.toString()}`;

      if (replaceMethod === "router" && pathname !== targetPath) {
        router.replace(targetUrl);
      } else {
        window.history.replaceState(null, "", targetUrl);
      }
    },
    [pathname, router]
  );

  // If valid UUID exists on mount or state update but is missing from route pathname, replace URL
  useEffect(() => {
    if (
      policyUuid &&
      !policyUuid.startsWith("MANUAL_") &&
      !pathname.includes(policyUuid)
    ) {
      syncUrlState(policyUuid, currentStep, isManual, "router");
    }
  }, [currentStep, isManual, pathname, policyUuid, syncUrlState]);

  // Sync local manual / step when URL searchParams change externally
  useEffect(() => {
    setIsManual(urlManualParam);
    if (urlStepParam) {
      const parsed = parseGcRenewViewStep(urlStepParam, urlManualParam);
      setCurrentStep(parsed);
      setMaxReachedStep((prev) =>
        getGcRenewStepRank(parsed) > getGcRenewStepRank(prev) ? parsed : prev
      );
    }
  }, [urlManualParam, urlStepParam]);

  // Hydrate full policy details on mount / UUID load
  useEffect(() => {
    if (!detailsQuery.data || !policyUuid) return;
    if (hydratedUuidRef.current === policyUuid) return;
    hydratedUuidRef.current = policyUuid;

    const payload = detailsQuery.data;
    const detectedManual =
      urlManualParam ||
      payload.policy_create_by === "MANUAL" ||
      payload.policy_create_by === "NEW" ||
      payload.is_manual;

    const fixedMembers = fixStep4NomineesAndRelations(
      payload.record.members,
      payload.record.step1
    );

    setRawDetails(payload.raw);
    setClientUuid(payload.client_uuid);
    setClientMemberUuid(payload.client_member_uuid);
    setPolicyPDF(payload.policyPDF);
    setStep41(payload.step41);
    setProposal({
      ...payload.record,
      policy_uuid: policyUuid,
      members: fixedMembers,
      step1: {
        ...payload.record.step1,
        business_type: "renew",
      },
    });

    setStandardData((prev) => ({
      ...prev,
      policy_uuid: policyUuid,
      old_policy_number:
        prev.old_policy_number ||
        String(
          payload.raw?.old_policy_number ||
          payload.raw?.policy_number ||
          payload.step41.policy_number ||
          ""
        ).trim(),
      end_date:
        prev.end_date ||
        String(
          payload.raw?.previous_policy_end_date ||
          payload.raw?.old_end_date ||
          payload.raw?.end_date ||
          ""
        ).slice(0, 10),
      mobile_number:
        prev.mobile_number || payload.record.step1.mobile || "",
      risk_manager_uuid:
        prev.risk_manager_uuid || payload.record.step1.rm_uuid || "",
      basic_premium:
        Number(payload.raw?.basic_premium || payload.step41.basic_premium || 0) ||
        prev.basic_premium,
      gst: Number(payload.raw?.gst || 0) || prev.gst,
      total_payable_premium:
        Number(
          payload.raw?.total_payable_premium ||
          payload.step41.premium_amount ||
          0
        ) || prev.total_payable_premium,
      proposal_number:
        payload.record.proposal_number || prev.proposal_number,
      new_policy_number:
        String(
          payload.raw?.new_policy_number || payload.raw?.policy_number || ""
        ).trim() || prev.new_policy_number,
      raw: payload.raw,
    }));

    if (detectedManual !== isManual) {
      setIsManual(detectedManual);
    }

    if (!urlStepParam && payload.raw_step !== undefined && payload.raw_step !== null) {
      const targetStep = parseGcRenewViewStep(payload.raw_step, detectedManual);
      setCurrentStep(targetStep);
      setMaxReachedStep(targetStep);
      syncUrlState(policyUuid, targetStep, detectedManual, "router");
    } else if (detectedManual && !urlManualParam) {
      syncUrlState(policyUuid, currentStep, true, "router");
    }
  }, [
    currentStep,
    detailsQuery.data,
    isManual,
    policyUuid,
    syncUrlState,
    urlManualParam,
    urlStepParam,
  ]);

  const goToStep = useCallback(
    (step: GcRenewViewStep, overrideManual?: boolean, overrideUuid?: string) => {
      const nextManual = overrideManual ?? isManual;
      const nextUuid = overrideUuid ?? policyUuid;
      setCurrentStep(step);
      setMaxReachedStep((prev) =>
        getGcRenewStepRank(step) > getGcRenewStepRank(prev) ? step : prev
      );
      syncUrlState(nextUuid, step, nextManual, overrideUuid ? "router" : "history");
      scrollToTop();
    },
    [isManual, policyUuid, scrollToTop, syncUrlState]
  );

  const handleToggleMode = (nextManual: boolean) => {
    if (nextManual === isManual) return;
    setIsManual(nextManual);
    setCurrentStep(1);
    setMaxReachedStep(1);
    syncUrlState(policyUuid, 1, nextManual, "history");
    scrollToTop();
    toast.info(
      nextManual
        ? "Switched to Manual Renewal workflow."
        : "Switched to Standard Digital Renewal workflow."
    );
  };

  /* ------------------------------------------------------------------------ */
  /* Standard Flow Handlers                                                   */
  /* ------------------------------------------------------------------------ */

  const handleStandardSearchHydrate = (searchRes: GcRenewSearchResult) => {
    if (searchRes.policy_uuid) {
      setPolicyUuid(searchRes.policy_uuid);
    }
    if (searchRes.client_uuid) setClientUuid(searchRes.client_uuid);
    if (searchRes.client_member_uuid) {
      setClientMemberUuid(searchRes.client_member_uuid);
    }
    if (searchRes.policyPDF) setPolicyPDF(searchRes.policyPDF);

    const fixedMembers = fixStep4NomineesAndRelations(
      searchRes.record.members,
      searchRes.record.step1
    );

    setProposal((prev) => ({
      ...searchRes.record,
      policy_uuid: searchRes.policy_uuid || prev.policy_uuid,
      members: fixedMembers.length > 0 ? fixedMembers : prev.members,
    }));
    setStep41(searchRes.step41);
    setStandardData((prev) => ({
      ...prev,
      policy_uuid: searchRes.policy_uuid || prev.policy_uuid,
      old_policy_number: searchRes.policy_number || prev.old_policy_number,
      end_date: searchRes.end_date || prev.end_date,
      mobile_number: searchRes.mobile_number || prev.mobile_number,
      risk_manager_uuid: searchRes.risk_manager_uuid || prev.risk_manager_uuid,
      zone: searchRes.zone || prev.zone,
    }));
  };

  const handleStandardRenewSuccess = (result: {
    policyUuid: string;
    standardData: GcRenewStandardData;
    members: GcStep4MemberValues[];
    rmUuid: string;
  }) => {
    setPolicyUuid(result.policyUuid);
    setStandardData(result.standardData);
    setZoneCheckStale(false);
    setProposal((prev) => ({
      ...prev,
      policy_uuid: result.policyUuid,
      proposal_number:
        result.standardData.proposal_number || prev.proposal_number,
      members: fixStep4NomineesAndRelations(result.members, prev.step1),
      step1: {
        ...prev.step1,
        rm_uuid: result.rmUuid,
        mobile: result.standardData.mobile_number,
      },
    }));
    goToStep(2, false, result.policyUuid);
  };

  const handleUpdateCkyc = (nextCkyc: GcCkycState) => {
    setProposal((prev) => ({
      ...prev,
      ckyc_verified: nextCkyc.verified,
      ckyc: nextCkyc,
    }));
  };

  const handleStandardPaymentConfirmed = (receipt: GcPaymentReceipt) => {
    setPaymentReceipt(receipt);
    setProposal((prev) => ({
      ...prev,
      payment_status: "SUCCESS",
      payment_receipt: receipt,
    }));
  };

  const handleStandardProceedToSummary = (result: {
    newPolicyNumber?: string;
    rawResponse: Record<string, any>;
  }) => {
    setStandardData((prev) => ({
      ...prev,
      new_policy_number: result.newPolicyNumber || prev.new_policy_number,
      raw: result.rawResponse,
    }));
    setRawDetails((prev) => ({ ...prev, ...result.rawResponse }));
    goToStep(4);
  };

  /* ------------------------------------------------------------------------ */
  /* Manual Flow Handlers                                                     */
  /* ------------------------------------------------------------------------ */

  const handleManualSearchHydrate = (searchRes: GcRenewSearchResult) => {
    if (searchRes.policy_uuid) {
      hydratedUuidRef.current = searchRes.policy_uuid;
      setPolicyUuid(searchRes.policy_uuid);
    }
    if (searchRes.client_uuid) setClientUuid(searchRes.client_uuid);
    if (searchRes.client_member_uuid) {
      setClientMemberUuid(searchRes.client_member_uuid);
    }
    if (searchRes.policyPDF) setPolicyPDF(searchRes.policyPDF);

    const fixedMembers = fixStep4NomineesAndRelations(
      searchRes.record.members,
      searchRes.record.step1
    );

    setProposal({
      ...searchRes.record,
      policy_uuid: searchRes.policy_uuid,
      members: fixedMembers,
      step1: {
        ...searchRes.record.step1,
        business_type: "renew",
      },
    });
    setStep41(searchRes.step41);
    setStandardData((prev) => ({
      ...prev,
      policy_uuid: searchRes.policy_uuid || prev.policy_uuid,
      old_policy_number: searchRes.policy_number || prev.old_policy_number,
      end_date: searchRes.end_date || prev.end_date,
      mobile_number: searchRes.mobile_number || prev.mobile_number,
      risk_manager_uuid: searchRes.risk_manager_uuid || prev.risk_manager_uuid,
      zone: searchRes.zone || "",
      zone_decision: "",
    }));
    setZoneCheckStale(false);
  };

  const handleManualStep1Save = async (nextStep1: GcStep1ProposerValues) => {
    if (zoneCheckStale) {
      toast.error(
        "Policy number or end date changed. Please click Fetch Renewal before proceeding."
      );
      return;
    }
    if (standardData.zone === "Zone2" && !standardData.zone_decision) {
      toast.error("Please select Upgrade to Zone 1 or Keep Zone 2 first.");
      return;
    }

    const updatedStep1: GcStep1ProposerValues = {
      ...nextStep1,
      business_type: "renew",
    };

    try {
      const payload = buildManualStep1Payload({
        values: updatedStep1,
        policyNumber: standardData.old_policy_number,
        endDate: standardData.end_date,
        policyUuid,
        clientMemberUuid,
      });

      const res = await renewMutation.mutateAsync(payload);
      const inner = res?.data ?? res ?? {};
      const nextUuid = String(
        inner?.policy_uuid || inner?.uuid || policyUuid || ""
      ).trim();
      const nextClientUuid = String(
        inner?.client_uuid || clientUuid || ""
      ).trim();
      const nextClientMemberUuid = String(
        inner?.client_member_uuid || clientMemberUuid || ""
      ).trim();

      if (typeof window !== "undefined" && nextUuid) {
        try {
          window.sessionStorage.setItem(
            "gc_renew_manual_ctx",
            JSON.stringify({
              policy_uuid: nextUuid,
              client_uuid: nextClientUuid,
              client_member_uuid: nextClientMemberUuid,
            })
          );
        } catch {
          // Ignore storage restrictions
        }
      }

      hydratedUuidRef.current = nextUuid;
      setPolicyUuid(nextUuid);
      setClientUuid(nextClientUuid);
      setClientMemberUuid(nextClientMemberUuid);

      setProposal((prev) => {
        const syncedMembers = prev.members.map((m, idx) =>
          idx === 0
            ? {
              ...m,
              first_name: updatedStep1.first_name || m.first_name,
              middle_name: updatedStep1.middle_name || m.middle_name,
              last_name: updatedStep1.last_name || m.last_name,
              gender: updatedStep1.gender || m.gender,
              marital_status:
                updatedStep1.marital_status || m.marital_status,
              dob: updatedStep1.dob.day ? { ...updatedStep1.dob } : m.dob,
            }
            : m
        );
        return {
          ...prev,
          policy_uuid: nextUuid,
          step1: updatedStep1,
          members: fixStep4NomineesAndRelations(syncedMembers, updatedStep1),
        };
      });

      toast.success("Manual Renewal Step 1 saved.");
      goToStep(2, true, nextUuid);
    } catch (err: any) {
      toast.error(err?.message || "Failed to save Basic Info.");
    }
  };

  const handleManualStep2Save = async (nextStep2: GcStep2AddressValues) => {
    try {
      const payload = buildManualStep2Payload({
        values: nextStep2,
        policyUuid,
      });
      await renewMutation.mutateAsync(payload);
      setProposal((prev) => ({
        ...prev,
        step2: nextStep2,
      }));
      toast.success("Address Details saved.");
      goToStep(3);
    } catch (err: any) {
      toast.error(err?.message || "Failed to save Address Details.");
    }
  };

  const handleManualStep3Save = async (nextStep3: GcStep3PlanValues) => {
    try {
      const payload = buildManualStep3Payload({
        values: nextStep3,
        policyUuid,
      });
      await renewMutation.mutateAsync(payload);
      setProposal((prev) => ({
        ...prev,
        step3: nextStep3,
      }));
      toast.success("Plan & Agency Details saved.");
      goToStep(4);
    } catch (err: any) {
      toast.error(err?.message || "Failed to save Plan Details.");
    }
  };

  const handleManualStep4Save = async (nextMembers: GcStep4MemberValues[]) => {
    try {
      const fixedMembers = fixStep4NomineesAndRelations(
        nextMembers,
        proposal.step1
      );
      const payload = buildManualStep4Payload({
        members: fixedMembers,
        policyUuid,
        clientUuid,
        riskManagerUuid: proposal.step1.rm_uuid,
        planType: proposal.step1.plan_type,
      });

      const res = await renewMutation.mutateAsync(payload);
      const inner = res?.data ?? res ?? {};
      const returnedMembers = Array.isArray(inner?.members)
        ? inner.members
        : [];

      const syncedWithUuids = fixedMembers.map((m, idx) => {
        const ret = returnedMembers[idx];
        const returnedUuid = String(
          ret?.client_member_uuid || ret?.uuid || ""
        ).trim();
        return returnedUuid ? { ...m, uuid: returnedUuid } : m;
      });

      setProposal((prev) => ({
        ...prev,
        members: fixStep4NomineesAndRelations(syncedWithUuids, prev.step1),
      }));

      setStep41((prev) => ({
        ...prev,
        policy_number:
          prev.policy_number || standardData.old_policy_number || "",
      }));

      toast.success("Members & KYC saved.");
      goToStep("4.1");
    } catch (err: any) {
      toast.error(err?.message || "Failed to save Members & KYC.");
    }
  };

  const handleManualStep41Submit = async (nextStep41: GcRenewStep41Values) => {
    try {
      const payload = buildManualStep41Payload({
        values: nextStep41,
        policyUuid,
      });
      await renewMutation.mutateAsync(payload);
      setStep41(nextStep41);

      hydratedUuidRef.current = "";
      const refetched = await detailsQuery.refetch();
      if (refetched.data) {
        setRawDetails(refetched.data.raw);
        setPolicyPDF(refetched.data.policyPDF);
      }

      toast.success("Manual Renewal Policy saved successfully!");
      goToStep(5);
    } catch (err: any) {
      toast.error(err?.message || "Failed to save Existing Policy details.");
    }
  };

  const requestBack = (target: GcRenewViewStep | "LANDING") => {
    setPendingBackTarget(target);
  };

  const isLoadingInitial =
    Boolean(policyUuid) &&
    !policyUuid.startsWith("MANUAL_") &&
    detailsQuery.isLoading &&
    !detailsQuery.data;

  const isOverlayOpen =
    renewMutation.isPending ||
    (Boolean(policyUuid) && detailsQuery.isFetching && !detailsQuery.isLoading);

  const displayName = `${proposal.step1.first_name} ${proposal.step1.last_name}`.trim();

  return (
    <div className="flex flex-col min-h-full">
      <BrandLoaderOverlay
        open={isOverlayOpen}
        text={
          renewMutation.isPending
            ? "Processing Generali Central Renewal..."
            : "Refreshing Renewal Policy Details..."
        }
        subtext="Please wait while we sync your Generali Central renewal data"
      />

      <PageHeader
        title={
          isManual
            ? "Generali Central Manual Renewal"
            : "Generali Central Policy Renewal"
        }
        description={
          displayName
            ? `${displayName}${standardData.old_policy_number
              ? ` • Old Policy: ${standardData.old_policy_number}`
              : ""
            }`
            : isManual
              ? "5-Step Manual Renewal Issuance Workflow"
              : "4-Step Digital Policy Renewal Workflow"
        }
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Policy", href: "/admin/policy" },
          { label: "Renew Policy", href: "/admin/policy/renew" },
          { label: "Generali Central" },
        ]}
        backButton={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => router.push("/admin/policy/renew")}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Renew
          </Button>
        }
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
            {sanitizeNonUuidText(proposal.proposal_number) && (
              <TagBadge tone="error" mono>
                {sanitizeNonUuidText(proposal.proposal_number)}
              </TagBadge>
            )}

            {/* Mode Switcher: Standard vs Manual */}
            <div className="inline-flex items-center rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/70 p-0.5">
              <button
                type="button"
                onClick={() => handleToggleMode(false)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                  !isManual
                    ? "bg-[#C83E4D] text-white shadow-2xs"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                )}
              >
                <span className="inline-flex items-center gap-1.5">
                  <RefreshCw className="h-3.5 w-3.5" />
                  Standard
                </span>
              </button>
              <button
                type="button"
                onClick={() => handleToggleMode(true)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                  isManual
                    ? "bg-[#C83E4D] text-white shadow-2xs"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                )}
              >
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Manual
                </span>
              </button>
            </div>
          </div>
        }
      />

      <div className="p-4 sm:p-5 lg:p-6 2xl:p-8 space-y-4 sm:space-y-5 flex-1">
        {/* Sticky Stepper */}
        <GcRenewStepper
          isManual={isManual}
          currentStep={currentStep}
          maxReachedStep={maxReachedStep}
          onSelectStep={(step) => goToStep(step)}
        />

        {/* Step Body */}
        <div className="space-y-4 sm:space-y-5">
          {isLoadingInitial ? (
            <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
              <CardContent className="p-6 space-y-4">
                <Skeleton className="h-6 w-52" />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                  <Skeleton className="h-10 w-full" />
                </div>
                <Skeleton className="h-32 w-full" />
              </CardContent>
            </Card>
          ) : !isManual ? (
            <>
              {currentStep === 1 && (
                <GcRenewStep1Search
                  policyUuid={policyUuid}
                  standardData={standardData}
                  members={proposal.members}
                  onHydrateSearch={handleStandardSearchHydrate}
                  onChangeMembers={(nextMembers) =>
                    setProposal((prev) => ({
                      ...prev,
                      members: fixStep4NomineesAndRelations(
                        nextMembers,
                        prev.step1
                      ),
                    }))
                  }
                  onRenewSuccess={handleStandardRenewSuccess}
                  onBack={() => requestBack("LANDING")}
                />
              )}

              {currentStep === 2 && (
                <GcRenewStep2Kyc
                  policyUuid={policyUuid}
                  proposalNumber={proposal.proposal_number}
                  ckycState={proposal.ckyc}
                  onUpdateCkyc={handleUpdateCkyc}
                  onBack={() => requestBack(1)}
                  onNext={() => goToStep(3)}
                />
              )}

              {currentStep === 3 && (
                <GcRenewStep3Payment
                  policyUuid={policyUuid}
                  proposal={proposal}
                  standardData={standardData}
                  paymentReceipt={paymentReceipt}
                  onPaymentConfirmed={handleStandardPaymentConfirmed}
                  onProceedToSummary={handleStandardProceedToSummary}
                  onBack={() => requestBack(2)}
                />
              )}

              {currentStep === 4 && (
                <GcRenewStep4Summary
                  policyUuid={policyUuid}
                  proposal={proposal}
                  standardData={standardData}
                  policyPDF={policyPDF}
                  onMergedDetails={(mergedRecord, mergedPdf) => {
                    setRawDetails(mergedRecord.raw || {});
                    setPolicyPDF(mergedPdf);
                    setProposal(mergedRecord);
                    setStep41((prev) => ({
                      ...prev,
                      ...mergedRecord.step41,
                      basic_premium: String(
                        mergedRecord.raw?.basic_premium || prev.basic_premium || ""
                      ).trim(),
                    }));
                  }}
                />
              )}
            </>
          ) : (
            <>
              {currentStep === 1 && (
                <div className="space-y-4 sm:space-y-5">
                  <GcRenewSearchForm
                    policyUuid={policyUuid}
                    policyNumber={standardData.old_policy_number}
                    endDate={standardData.end_date}
                    riskManagerUuid={proposal.step1.rm_uuid}
                    detectedZone={standardData.zone}
                    zoneDecision={standardData.zone_decision}
                    zoneCheckStale={zoneCheckStale}
                    fetchedRawQuote={standardData.raw}
                    onChangeSearchFields={({ policyNumber, endDate }) => {
                      setStandardData((prev) => ({
                        ...prev,
                        ...(policyNumber !== undefined
                          ? { old_policy_number: policyNumber }
                          : {}),
                        ...(endDate !== undefined ? { end_date: endDate } : {}),
                      }));
                      setZoneCheckStale(true);
                    }}
                    onSearchHydrate={handleManualSearchHydrate}
                    onRenewalFetched={({
                      zone,
                      zoneDecision,
                      rawResponse,
                      policyUuid: nextUuid,
                    }) => {
                      setZoneCheckStale(false);
                      if (nextUuid) setPolicyUuid(nextUuid);

                      const parsedQuote =
                        parseGcRenewalQuoteResponse(rawResponse);

                      setStandardData((prev) => ({
                        ...prev,
                        ...(nextUuid ? { policy_uuid: nextUuid } : {}),
                        zone,
                        zone_decision: zoneDecision,
                        basic_premium:
                          parsedQuote.netPremium || prev.basic_premium,
                        gst: parsedQuote.serviceTax ?? prev.gst,
                        total_payable_premium:
                          parsedQuote.grossPremium ||
                          parsedQuote.netPremium ||
                          prev.total_payable_premium,
                        proposal_number:
                          parsedQuote.applicationNo || prev.proposal_number,
                        raw: rawResponse,
                      }));

                      if (parsedQuote.hasQuoteData) {
                        setProposal((prev) => {
                          const syncedMembers =
                            buildStep4MembersFromRenewalQuote(
                              parsedQuote,
                              prev.members
                            );
                          const lead = syncedMembers[0];
                          const s1 = prev.step1;
                          const nextPlanType =
                            s1.plan_type ||
                            (parsedQuote.memberCount > 1
                              ? "FLOATER"
                              : "INDIVIDUAL");

                          return {
                            ...prev,
                            proposal_number:
                              parsedQuote.applicationNo || prev.proposal_number,
                            step1: {
                              ...s1,
                              plan_type: nextPlanType,
                              first_name: s1.first_name || lead?.first_name || "",
                              middle_name:
                                s1.middle_name || lead?.middle_name || "",
                              last_name: s1.last_name || lead?.last_name || "",
                              gender: s1.gender || lead?.gender || "",
                              dob: s1.dob?.day
                                ? s1.dob
                                : lead?.dob?.day
                                  ? lead.dob
                                  : s1.dob,
                            },
                            step3: {
                              ...prev.step3,
                              policy_term:
                                parsedQuote.duration || prev.step3.policy_term,
                            },
                            members: fixStep4NomineesAndRelations(
                              syncedMembers,
                              s1
                            ),
                          };
                        });

                        setStep41((prev) => ({
                          ...prev,
                          basic_premium:
                            prev.basic_premium ||
                            (parsedQuote.netPremium > 0
                              ? String(parsedQuote.netPremium)
                              : ""),
                          premium_amount:
                            prev.premium_amount ||
                            (parsedQuote.grossPremium > 0
                              ? String(parsedQuote.grossPremium)
                              : parsedQuote.netPremium > 0
                                ? String(parsedQuote.netPremium)
                                : ""),
                          start_date: prev.start_date.day
                            ? prev.start_date
                            : parseAnyDateToParts(parsedQuote.policyStartDate),
                          end_date: prev.end_date.day
                            ? prev.end_date
                            : parseAnyDateToParts(parsedQuote.policyEndDate),
                        }));
                      }
                    }}
                    onUpdateZoneDecision={(zone: GcRenewZone, decision: GcRenewZone) => {
                      setZoneCheckStale(false);
                      setStandardData((prev) => ({
                        ...prev,
                        zone,
                        zone_decision: decision,
                      }));
                    }}
                  />

                  <Step1ProposerDetail
                    values={proposal.step1}
                    onChange={(nextStep1) =>
                      setProposal((prev) => ({
                        ...prev,
                        step1: { ...nextStep1, business_type: "renew" },
                      }))
                    }
                    onSaveAndNext={handleManualStep1Save}
                    isSaving={renewMutation.isPending}
                  />
                </div>
              )}

              {currentStep === 2 && (
                <Step2AddressDetail
                  values={proposal.step2}
                  onChange={(nextStep2) =>
                    setProposal((prev) => ({ ...prev, step2: nextStep2 }))
                  }
                  onBack={() => requestBack(1)}
                  onSaveAndNext={handleManualStep2Save}
                  isSaving={renewMutation.isPending}
                />
              )}

              {currentStep === 3 && (
                <Step3PlanDetail
                  values={proposal.step3}
                  onChange={(nextStep3) =>
                    setProposal((prev) => ({ ...prev, step3: nextStep3 }))
                  }
                  onBack={() => requestBack(2)}
                  onSaveAndNext={handleManualStep3Save}
                  isSaving={renewMutation.isPending}
                />
              )}

              {currentStep === 4 && (
                <Step4FamilyDetail
                  members={proposal.members}
                  subProductUuid={proposal.step3.sub_product_uuid}
                  productName={proposal.step3.product_name}
                  isExistingPolicy={false}
                  onChangeMembers={(nextMembers) =>
                    setProposal((prev) => ({
                      ...prev,
                      members: fixStep4NomineesAndRelations(
                        nextMembers,
                        prev.step1
                      ),
                    }))
                  }
                  onToggleExistingPolicy={() => {
                    // Auto-confirmed as existing manual renewal
                  }}
                  onBack={() => requestBack(3)}
                  onSaveAndNext={handleManualStep4Save}
                  onSendUnderwriterEmail={handleManualStep4Save}
                  onSaveExistingPolicy={handleManualStep4Save}
                  isSaving={renewMutation.isPending}
                />
              )}

              {currentStep === "4.1" && (
                <GcRenewExistingPolicyForm
                  values={step41}
                  proposal={proposal}
                  isSaving={renewMutation.isPending}
                  onChange={setStep41}
                  onBack={() => requestBack(4)}
                  onSubmit={handleManualStep41Submit}
                />
              )}

              {currentStep === 5 && (
                <GcRenewExistingPolicyDetails
                  policyUuid={policyUuid}
                  quotationData={rawDetails}
                  proposal={proposal}
                  step41={step41}
                  policyPDF={policyPDF}
                  onJumpToStep={(step: GcRenewManualStep) => goToStep(step)}
                />
              )}
            </>
          )}
        </div>
      </div>

      {/* Back Navigation Confirmation Dialog */}
      <ConfirmDialog
        open={pendingBackTarget !== null}
        onOpenChange={(open) => !open && setPendingBackTarget(null)}
        title={
          pendingBackTarget === "LANDING"
            ? "Leave Renewal Workflow?"
            : "Move to Previous Step?"
        }
        description={
          pendingBackTarget === "LANDING"
            ? "Are you sure you want to return to the Renew Policy company selection page? Any unsaved changes on this screen will be discarded."
            : "Are you sure you want to go back to the previous step? Any unsaved changes on the current step will not be saved until you submit."
        }
        confirmText="Yes, Go Back"
        cancelText="No, Stay Here"
        variant="warning"
        brandTheme="gc"
        companyLabel="Generali Central Insurance"
        onConfirm={() => {
          if (pendingBackTarget === "LANDING") {
            setPendingBackTarget(null);
            router.push("/admin/policy/renew");
            return;
          }
          if (pendingBackTarget !== null) {
            goToStep(pendingBackTarget);
            setPendingBackTarget(null);
          }
        }}
      />
    </div>
  );
}
