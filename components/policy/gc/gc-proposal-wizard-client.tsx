"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { BrandLoaderOverlay } from "@/components/ui/dual-ring-loader";
import { Skeleton } from "@/components/ui/skeleton";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import {
  GcProposalStepper,
  getViewStepRank,
} from "@/components/policy/gc/gc-proposal-stepper";
import { calculateGcProposalProgress } from "@/components/policy/proposal-progress.utils";
import { Step1ProposerDetail } from "@/components/policy/gc/steps/step1-proposer-detail";
import { Step2AddressDetail } from "@/components/policy/gc/steps/step2-address-detail";
import { Step3PlanDetail } from "@/components/policy/gc/steps/step3-plan-detail";
import { Step4FamilyDetail } from "@/components/policy/gc/steps/step4-family-detail";
import { Step41NonStpPayment } from "@/components/policy/gc/steps/step4-1-non-stp-payment";
import { Step5PremiumCalc } from "@/components/policy/gc/steps/step5-premium-calc";
import { Step6CkycDetail } from "@/components/policy/gc/steps/step6-ckyc-detail";
import { Step7Preview } from "@/components/policy/gc/steps/step7-preview";
import { Step8Payment } from "@/components/policy/gc/steps/step8-payment";
import { Step9PolicyIssuance } from "@/components/policy/gc/steps/step9-policy-issuance";
import {
  buildGcMemberPedPayload,
  formatDatePartsToIso,
  sanitizeAddress,
} from "@/components/policy/gc/gc-proposal.utils";
import { autoFillGcNominees } from "@/components/policy/gc/gc-nominee.utils";
import { isValidUuid } from "@/lib/regex";
import {
  GcApiError,
  useGcCalculatePremiumMutation,
  useGcProposalQuery,
  useGcSendUnderwriterEmailMutation,
  useSaveGcProposalStepMutation,
} from "@/queries/policy/gc-proposal.queries";
import type {
  GcCkycState,
  GcExistingPolicyValues,
  GcPaymentReceipt,
  GcPolicyIssuanceResult,
  GcProposalRecord,
  GcProposalStepNumber,
  GcProposalViewStep,
  GcStep1ProposerValues,
  GcStep2AddressValues,
  GcStep3PlanValues,
  GcStep41Values,
  GcStep4MemberValues,
} from "@/types/gc-proposal";
import { AlertCircle, ArrowLeft, ShieldCheck } from "lucide-react";
import { sanitizeNonUuidText } from "@/lib/regex";
import { toast } from "sonner";

interface GcProposalWizardClientProps {
  policyUuid: string;
  mode?: "proposal" | "manual";
  initialStep?: GcProposalViewStep;
}

export function GcProposalWizardClient({
  policyUuid,
  mode = "proposal",
  initialStep,
}: GcProposalWizardClientProps) {
  const router = useRouter();
  const proposalQuery = useGcProposalQuery(policyUuid);
  const saveStepMutation = useSaveGcProposalStepMutation(policyUuid);
  const sendUnderwriterMutation = useGcSendUnderwriterEmailMutation();
  const calcPremiumMutation = useGcCalculatePremiumMutation(policyUuid);

  const [proposal, setProposal] = useState<GcProposalRecord | null>(null);
  const [currentStep, setCurrentStep] = useState<GcProposalViewStep>(
    initialStep ?? 1
  );
  const [maxReachedStep, setMaxReachedStep] = useState<GcProposalViewStep>(
    initialStep ?? 1
  );
  const [pendingBackStep, setPendingBackStep] =
    useState<GcProposalViewStep | null>(null);
  const [step9AttemptKey, setStep9AttemptKey] = useState(0);
  const hydratedRef = React.useRef(false);

  const syncStepQueryParam = React.useCallback((step: GcProposalViewStep) => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    url.searchParams.set("step", String(step));
    window.history.replaceState(null, "", url.toString());
  }, []);

  useEffect(() => {
    if (proposalQuery.data && !hydratedRef.current) {
      hydratedRef.current = true;
      setProposal(proposalQuery.data);
      const hasHydratedPolicyNo = Boolean(
        proposalQuery.data.issuance?.policy_number?.trim() ||
          String(
            proposalQuery.data.raw?.policy_number ||
              proposalQuery.data.step41?.policy_number ||
              ""
          ).trim()
      );
      const isHydratedIssued = Boolean(
        (proposalQuery.data.is_issued && hasHydratedPolicyNo) ||
          proposalQuery.data.is_existing_policy
      );
      const apiStep: GcProposalViewStep = isHydratedIssued
        ? 9
        : proposalQuery.data.current_step;
      const apiRank = getViewStepRank(apiStep);
      const initRank = initialStep ? getViewStepRank(initialStep) : 1;
      const resolvedMax: GcProposalViewStep =
        initRank > apiRank ? (initialStep as GcProposalViewStep) : apiStep;
      const startStep: GcProposalViewStep = isHydratedIssued
        ? 9
        : initialStep === "4.1" && proposalQuery.data.is_non_stp
          ? "4.1"
          : initialStep && initRank <= getViewStepRank(resolvedMax)
            ? initialStep
            : apiStep;
      setCurrentStep(startStep);
      setMaxReachedStep(resolvedMax);
      syncStepQueryParam(startStep);
      return;
    }

    // Sync newly auto-generated group fields once backend assigns group_uuid
    const fetchedStep1 = proposalQuery.data?.step1;
    if (fetchedStep1?.group_uuid) {
      setProposal((prev) => {
        if (!prev || prev.step1.group_uuid === fetchedStep1.group_uuid) {
          return prev;
        }
        return {
          ...prev,
          step1: {
            ...prev.step1,
            group_type: "existing",
            group_uuid: fetchedStep1.group_uuid,
            group_name: fetchedStep1.group_name || prev.step1.group_name,
            group_code: fetchedStep1.group_code || prev.step1.group_code,
            disable_group: true,
          },
        };
      });
    }
  }, [proposalQuery.data, initialStep, syncStepQueryParam]);

  const scrollToTop = React.useCallback(() => {
    if (typeof window === "undefined") return;
    requestAnimationFrame(() => {
      const mainEl = document.getElementById("main-content");
      if (mainEl) {
        mainEl.scrollTo({ top: 0, behavior: "smooth" });
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }, []);

  const goToStep = (next: GcProposalViewStep) => {
    setCurrentStep(next);
    setMaxReachedStep((prev) =>
      getViewStepRank(next) > getViewStepRank(prev) ? next : prev
    );
    syncStepQueryParam(next);
    scrollToTop();
  };

  const requestBackToStep = (target: GcProposalViewStep) => {
    setPendingBackStep(target);
  };

  if (proposalQuery.isLoading && !proposal) {
    return (
      <div className="p-3 sm:p-4 lg:p-5 2xl:p-6 space-y-4">
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    );
  }

  if (proposalQuery.isError || !proposal) {
    return (
      <div className="p-3.5 sm:p-5 2xl:p-6 max-w-2xl mx-auto">
        <Card className="border-[var(--border)] bg-[var(--surface)]">
          <CardContent className="p-6 sm:p-10 text-center space-y-4">
            <AlertCircle className="mx-auto h-10 w-10 text-[#C83E4D]" />
            <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
              Unable to Load Generali Central Proposal
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {(proposalQuery.error as Error)?.message ||
                "Proposal record not found or unavailable."}
            </p>
            <div className="flex flex-col-reverse sm:flex-row justify-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/admin/policy")}
                className="w-full sm:w-auto gap-1.5"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Policy Dashboard
              </Button>
              <Button
                type="button"
                onClick={() => void proposalQuery.refetch()}
                className="w-full sm:w-auto bg-[#C83E4D] text-white hover:bg-[#A32937]"
              >
                Retry
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const showGcErrorToast = (err: unknown, fallback: string) => {
    const message =
      err instanceof Error && err.message ? err.message : fallback;
    const details =
      err instanceof GcApiError && err.details.length > 0
        ? err.details.join(" • ")
        : undefined;
    toast.error(message, details ? { description: details } : undefined);
  };

  /* --------------------------- Step Save Handlers -------------------------- */

  const handleSaveStep1 = async (values: GcStep1ProposerValues) => {
    try {
      const firstName = values.first_name.trim().toUpperCase();
      const middleName = values.middle_name.trim().toUpperCase();
      const lastName = values.last_name.trim().toUpperCase();
      const fullName = [firstName, middleName, lastName]
        .filter(Boolean)
        .join(" ");

      const payload: Record<string, any> = {
        step: "1",
        company_type: "GENERALI_CENTRAL",
        client_member_uuid:
          values.client_member_uuid || proposal.raw?.client_uuid || "",
        policy_uuid: policyUuid,
        client_status: values.client_status,
        business_type: values.business_type,
        plan_type: values.plan_type,
        first_name: firstName,
        middle_name: middleName,
        last_name: lastName,
        mobile_number: values.mobile.trim(),
        office_email: values.email.trim(),
        gender: values.gender,
        marital_status: values.marital_status,
        pincode: values.pincode.trim(),
      };

      if (values.rm_uuid) {
        payload.risk_manager_uuid = values.rm_uuid;
      }
      if (values.group_uuid) {
        payload.group_uuid = values.group_uuid;
      }
      if (values.group_name.trim()) {
        payload.group_name = values.group_name.trim().toUpperCase();
      }
      if (
        values.group_type === "existing" &&
        !values.group_uuid &&
        values.group_code.trim()
      ) {
        payload.group_code = values.group_code.trim().toUpperCase();
      }
      if (
        values.anniversary_date.day &&
        values.anniversary_date.month &&
        values.anniversary_date.year
      ) {
        payload.anniversary_date = formatDatePartsToIso(values.anniversary_date);
      }
      if (values.dob.day && values.dob.month && values.dob.year) {
        payload.dob = formatDatePartsToIso(values.dob);
      }

      const saveRes = await saveStepMutation.mutateAsync(payload);
      const saveRoot = saveRes?.data ?? saveRes ?? {};
      const saveRecord = Array.isArray(saveRoot) ? saveRoot[0] || {} : saveRoot;
      const savedGroupUuid = String(
        saveRecord?.group_uuid || saveRecord?.proposer?.group_uuid || ""
      ).trim();
      const savedGroupName = String(
        saveRecord?.group_name || saveRecord?.proposer?.group_name || ""
      )
        .trim()
        .toUpperCase();
      const savedGroupCode = String(
        saveRecord?.group_code || saveRecord?.proposer?.group_code || ""
      )
        .trim()
        .toUpperCase();

      const nextStep1: GcStep1ProposerValues = savedGroupUuid
        ? {
            ...values,
            group_type: "existing",
            group_uuid: savedGroupUuid,
            group_name: savedGroupName || values.group_name,
            group_code: savedGroupCode || values.group_code,
            disable_group: true,
          }
        : values;

      // Update any member with relation === "SELF" and keep paired nominees synced
      const updatedSelfMembers = proposal.members.map((m) =>
        m.relation === "SELF"
          ? {
              ...m,
              first_name: firstName,
              middle_name: middleName,
              last_name: lastName,
              full_name: fullName,
              gender: values.gender,
            }
          : m
      );
      const syncedMembers = autoFillGcNominees(updatedSelfMembers, {
        step1: nextStep1,
      }).members;

      setProposal((prev) =>
        prev ? { ...prev, step1: nextStep1, members: syncedMembers } : prev
      );

      if (
        values.group_type === "new" &&
        !values.group_uuid &&
        !savedGroupUuid
      ) {
        void proposalQuery.refetch();
      }

      toast.success("Proposer details saved.");
      goToStep(2);
    } catch (err) {
      showGcErrorToast(err, "Failed to save proposer details.");
    }
  };

  const handleSaveStep2 = async (values: GcStep2AddressValues) => {
    try {
      const work = values.same_as_home ? values.home : values.work;
      const sanitizedHomeFlat = sanitizeAddress(values.home.flat_house_no);
      const sanitizedHomeArea = sanitizeAddress(values.home.area);
      const sanitizedHomeLandmark = sanitizeAddress(values.home.landmark);
      const sanitizedWorkFlat = sanitizeAddress(work.flat_house_no);
      const sanitizedWorkArea = sanitizeAddress(work.area);
      const sanitizedWorkLandmark = sanitizeAddress(work.landmark);

      const payload: Record<string, any> = {
        step: "2",
        company_type: "GENERALI_CENTRAL",
        home_flat_no: sanitizedHomeFlat,
        home_area: sanitizedHomeArea,
        home_pincode: values.home.pincode.trim(),
        home_city: values.home.city.trim().toUpperCase(),
        home_state: values.home.state.trim().toUpperCase(),
        same_as_home: values.same_as_home,
        work_area: sanitizedWorkArea,
        work_pincode: work.pincode.trim(),
        work_city: work.city.trim().toUpperCase(),
        work_state: work.state.trim().toUpperCase(),
      };

      if (sanitizedHomeLandmark) {
        payload.home_landmark = sanitizedHomeLandmark;
        payload.home_nearby_landmark = sanitizedHomeLandmark;
      }
      if (sanitizedWorkFlat) {
        payload.work_flat_no = sanitizedWorkFlat;
      }
      if (sanitizedWorkLandmark) {
        payload.work_landmark = sanitizedWorkLandmark;
        payload.work_nearby_landmark = sanitizedWorkLandmark;
      }
      if (values.reference_name.trim()) {
        payload.reference_name = values.reference_name.trim();
      }
      if (values.reference_mobile.trim()) {
        payload.reference_mobile = values.reference_mobile.trim();
        payload.reference_number = values.reference_mobile.trim();
      }

      await saveStepMutation.mutateAsync(payload);

      setProposal((prev) => (prev ? { ...prev, step2: values } : prev));
      toast.success("Address details saved.");
      goToStep(3);
    } catch (err) {
      showGcErrorToast(err, "Failed to save address details.");
    }
  };

  const handleSaveStep3 = async (values: GcStep3PlanValues) => {
    try {
      const companyUuid =
        values.company_uuid ||
        proposal.raw?.insurance_company_uuid ||
        proposal.raw?.company_uuid ||
        "";

      await saveStepMutation.mutateAsync({
        step: "3",
        company_type: "GENERALI_CENTRAL",
        company_uuid: companyUuid,
        insurance_company_uuid: companyUuid,
        product_uuid: values.product_uuid,
        agency_uuid: values.agency_uuid,
        sub_product_uuid: values.sub_product_uuid,
        pre_installment: values.policy_term,
        policy_term: values.policy_term,
        copay: values.copay,
      });

      setProposal((prev) =>
        prev
          ? { ...prev, step3: { ...values, company_uuid: companyUuid } }
          : prev
      );
      toast.success("Plan details saved.");
      goToStep(4);
    } catch (err) {
      showGcErrorToast(err, "Failed to save plan details.");
    }
  };

  const buildStep4Payload = (
    members: GcStep4MemberValues[],
    extra?: Record<string, any>
  ) => {
    const hasProposerOnly = members.some(
      (m) => m.is_proposer_only || m.relation === "PROPOSER"
    );
    const planUpper = proposal.step1.plan_type.trim().toUpperCase();
    const isFloaterPlan =
      planUpper.includes("FLOATER") || planUpper.includes("FAMILY");
    const syncedFloaterSI = members[0]?.sum_insured || "";

    return {
      step: "4",
      company_type: "GENERALI_CENTRAL",
      policy_uuid: policyUuid,
      isselfcover: hasProposerOnly ? "N" : "Y",
      is_proposer: hasProposerOnly ? "Y" : "N",
      ...extra,
      members: members.map((m) => {
        const firstName = m.first_name.trim().toUpperCase();
        const middleName = m.middle_name.trim().toUpperCase();
        const lastName = m.last_name.trim().toUpperCase();
        const fullName = [firstName, middleName, lastName]
          .filter(Boolean)
          .join(" ");
        const isPropOnly = Boolean(
          m.is_proposer_only || m.relation === "PROPOSER"
        );
        const primaryNominee = m.nominees[0];
        const grossIncomeNum = m.gross_income.trim()
          ? Number(m.gross_income.trim())
          : null;

        return {
          ...(m.uuid ? { client_member_uuid: m.uuid } : {}),
          full_name: fullName,
          first_name: firstName,
          middle_name: middleName,
          last_name: lastName,
          dob: formatDatePartsToIso(m.dob),
          gender: m.gender,
          relation: m.relation,
          marital_status:
            m.marital_status ||
            (m.relation === "SELF" || isPropOnly
              ? proposal.step1.marital_status
              : "") ||
            "",
          is_smoke: m.is_smoking === "YES",
          is_tobacco: m.is_tobacco === "YES",
          is_proposer: isPropOnly,
          isselfcover: isPropOnly ? "N" : "Y",
          height: m.height,
          weight: m.weight,
          occupation: m.occupation || null,
          sum_insured: isFloaterPlan
            ? syncedFloaterSI || m.sum_insured
            : m.sum_insured,
          gross_income:
            grossIncomeNum !== null && Number.isFinite(grossIncomeNum)
              ? grossIncomeNum
              : null,
          ped: buildGcMemberPedPayload(m),
          ...(m.medical_loading_enabled && m.ped_details
            ? {
                rating_sheet_option: m.ped_details.ratingSheetOption,
                ...(m.ped_details.ratingSheetOption === "upload" &&
                isValidUuid(m.ped_details.ratingSheetFile_uuid || "")
                  ? {
                      rating_sheet:
                        m.ped_details.ratingSheetFile_uuid!.trim(),
                    }
                  : {}),
                ...(m.ped_details.ratingSheetOption === "upload" &&
                m.ped_details.exclusionReason
                  ? { exclusion_reason: m.ped_details.exclusionReason }
                  : {}),
                ...(m.ped_details.ratingSheetOption === "upload" &&
                m.ped_details.exclusionTenure
                  ? { exclusion_tenure: m.ped_details.exclusionTenure }
                  : {}),
                ...(m.ped_details.ratingSheetOption === "upload" &&
                m.ped_details.premium_loading
                  ? { premium_loading: m.ped_details.premium_loading }
                  : {}),
              }
            : {}),
          premium_loading_enabled: Boolean(m.medical_loading_enabled),
          nominee_name:
            primaryNominee?.nominee_name?.trim().toUpperCase() || "",
          nominee_dob: primaryNominee
            ? formatDatePartsToIso(primaryNominee.nominee_dob)
            : "",
          nominee_relation: primaryNominee?.nominee_relation || "",
          nominees: m.nominees.map((n) => ({
            ...n,
            nominee_name: n.nominee_name.trim().toUpperCase(),
            nominee_dob: formatDatePartsToIso(n.nominee_dob),
          })),
          documents: {
            document_uuid: m.document_uuid || null,
            aadhar_number: m.aadhaar_number.trim() || null,
            pan_number: m.pan_number.trim().toUpperCase() || null,
            aadhar_front: m.aadhaar_front_uuid || null,
            aadhar_back: m.aadhaar_back_uuid || null,
            pan_card: m.pan_uuid || null,
            policy_cancel_cheque: m.policy_cancel_cheque_uuid || null,
            prescription_file: m.prescription_file_uuid || null,
          },
        };
      }),
    };
  };

  const syncMembersAfterStep4Save = async (
    members: GcStep4MemberValues[],
    hasMemberLoading: boolean,
    saveRes?: any
  ) => {
    const resRoot = saveRes?.data ?? saveRes ?? {};
    const resRecord = Array.isArray(resRoot) ? resRoot[0] || {} : resRoot;
    const directMembers: any[] = Array.isArray(resRecord?.members)
      ? resRecord.members
      : [];

    const membersWithDirectPremium = members.map((m, i) => ({
      ...m,
      uuid: directMembers[i]?.uuid || directMembers[i]?.client_member_uuid || m.uuid,
      premium:
        directMembers[i]?.premium !== undefined &&
        directMembers[i]?.premium !== null
          ? String(directMembers[i].premium)
          : m.premium,
    }));

    setProposal((prev) =>
      prev
        ? {
            ...prev,
            members: membersWithDirectPremium,
            is_non_stp: hasMemberLoading,
            premium_breakdown: null,
          }
        : prev
    );

    // Only refetch for Non-STP Step 4.1 when saveRes omitted member UUIDs or premiums
    const needsStep41Refresh =
      hasMemberLoading &&
      membersWithDirectPremium.some((m) => !m.uuid || !m.premium);

    if (needsStep41Refresh) {
      try {
        const refreshed = await proposalQuery.refetch();
        if (refreshed.data?.members?.length) {
          setProposal((prev) => {
            if (!prev) return prev;
            const refreshedByIndex = refreshed.data.members;
            const merged = prev.members.map((m, i) => ({
              ...m,
              uuid: refreshedByIndex[i]?.uuid || m.uuid,
              premium: refreshedByIndex[i]?.premium || m.premium,
            }));
            return { ...prev, members: merged };
          });
        }
      } catch {
        // Proceed cleanly even if background refresh fails
      }
    }

    if (hasMemberLoading) {
      toast.success("Non-STP member details saved.");
      goToStep("4.1");
      return;
    }

    toast.success("Member details saved.");
    goToStep(5);
  };

  const handleSaveStep4 = async (members: GcStep4MemberValues[]) => {
    try {
      const hasMemberLoading = members.some((m) => m.medical_loading_enabled);
      const saveRes = await saveStepMutation.mutateAsync(
        buildStep4Payload(members)
      );
      await syncMembersAfterStep4Save(members, hasMemberLoading, saveRes);
    } catch (err) {
      showGcErrorToast(err, "Failed to save member details.");
    }
  };

  const handleSendUnderwriterEmail = async (
    members: GcStep4MemberValues[]
  ) => {
    try {
      const basePayload = buildStep4Payload(members);
      await sendUnderwriterMutation.mutateAsync({
        policy_uuid: policyUuid,
        members: basePayload.members.map((m: Record<string, any>) => ({
          ...m,
          address: proposal.step2.home,
        })),
      });
      toast.success("Email sent to underwriter successfully!");

      const saveRes = await saveStepMutation.mutateAsync(
        buildStep4Payload(members, { isUnderwriterEmail: true })
      );
      await syncMembersAfterStep4Save(members, true, saveRes);
    } catch (err) {
      showGcErrorToast(err, "Failed to send email or save member details.");
    }
  };

  const handleSaveStep41 = async (values: GcStep41Values) => {
    try {
      const payload: Record<string, any> = {
        step: "4.1",
        company_type: "GENERALI_CENTRAL",
        policy_uuid: policyUuid,
        premium_amount: values.premium_amount.trim(),
        payment_type: values.payment_type,
        transaction_id: values.transaction_id.trim(),
        payment_transaction_id: values.transaction_id.trim(),
        payment_screenshot:
          values.payment_screenshot || values.payment_screenshot_url,
        policy_number: values.policy_number.trim(),
        start_date: formatDatePartsToIso(values.start_date),
        end_date: formatDatePartsToIso(values.end_date),
        login_date: formatDatePartsToIso(values.login_date),
      };

      if (values.payment_uuid) {
        payload.payment_uuid = values.payment_uuid;
      }
      if (values.policy_payment_uuid) {
        payload.policy_payment_uuid = values.policy_payment_uuid;
      }
      if (values.payment_type === "FIBE") {
        payload.order_id = values.order_id.trim();
        payload.emi_amount = values.emi_amount.trim();
        payload.downpayment_amount = values.downpayment_amount.trim();
        payload.emi_tenure = values.emi_tenure.trim();
        payload.loan_id = values.loan_id.trim();
      }

      const res = await saveStepMutation.mutateAsync(payload);
      const d = res?.data ?? res ?? {};
      const pdfUrl = String(
        d?.policy_pdf || d?.pdf_url || d?.aws_path || ""
      ).trim();

      setProposal((prev) =>
        prev
          ? {
              ...prev,
              step41: values,
              is_non_stp: true,
              is_issued: true,
              issuance: {
                policy_number: values.policy_number.trim(),
                policy_pdf_url: pdfUrl || undefined,
                issued_at: payload.login_date,
                start_date: payload.start_date,
                end_date: payload.end_date,
                client_name:
                  `${prev.step1.first_name} ${prev.step1.last_name}`.trim(),
                premium: Number(values.premium_amount) || undefined,
              },
            }
          : prev
      );

      toast.success("Non-STP policy details saved! Moving to Policy summary.");
      goToStep(9);
    } catch (err) {
      showGcErrorToast(err, "Failed to save Non-STP policy details.");
    }
  };

  const handleSaveExistingPolicy = async (
    members: GcStep4MemberValues[],
    existing: GcExistingPolicyValues
  ) => {
    try {
      await saveStepMutation.mutateAsync(
        buildStep4Payload(members, {
          is_existing_policy: true,
          existing_policy: existing,
        })
      );

      setProposal((prev) =>
        prev
          ? {
              ...prev,
              members,
              is_existing_policy: true,
              is_issued: true,
              issuance: {
                policy_number: existing.policy_number,
                start_date: existing.policy_start_date,
                end_date: existing.policy_end_date,
                client_name: `${prev.step1.first_name} ${prev.step1.last_name}`.trim(),
                premium: Number(existing.paid_amount) || undefined,
              },
            }
          : prev
      );
      toast.success("Existing policy recorded!");
      goToStep(9);
    } catch (err) {
      showGcErrorToast(err, "Failed to save existing policy details.");
    }
  };

  const handleCalculatePremium = async () => {
    try {
      const breakdown = await calcPremiumMutation.mutateAsync();
      setProposal((prev) =>
        prev ? { ...prev, premium_breakdown: breakdown } : prev
      );
    } catch (err: any) {
      toast.error(
        err?.message || "Premium calculation failed. Please review member details."
      );
      goToStep(4);
    }
  };

  const handleStep5Next = () => {
    if (proposal.ckyc_verified || proposal.ckyc.verified) {
      goToStep(7);
      return;
    }
    goToStep(6);
  };

  const handleUpdateCkyc = (nextCkyc: GcCkycState) => {
    setProposal((prev) =>
      prev
        ? {
            ...prev,
            ckyc_verified: nextCkyc.verified,
            ckyc: nextCkyc,
          }
        : prev
    );
  };

  const handlePaymentSuccess = (receipt: GcPaymentReceipt) => {
    setProposal((prev) =>
      prev
        ? {
            ...prev,
            payment_status: "SUCCESS",
            payment_receipt: receipt,
          }
        : prev
    );
  };

  const handleIssued = (result: GcPolicyIssuanceResult) => {
    const validPolicyNumber = Boolean(String(result.policy_number || "").trim());
    setProposal((prev) =>
      prev
        ? {
            ...prev,
            is_issued: validPolicyNumber,
            issuance: validPolicyNumber ? result : prev.issuance,
          }
        : prev
    );
  };

  const isNonStpFlow = Boolean(
    proposal.is_non_stp ||
      proposal.members.some((m) => m.medical_loading_enabled) ||
      currentStep === "4.1"
  );

  const hasPolicyNumber = Boolean(
    proposal.issuance?.policy_number?.trim() ||
      String(
        proposal.raw?.policy_number || proposal.step41?.policy_number || ""
      ).trim()
  );

  const isGcPolicyCompleted = Boolean(
    (proposal.is_issued && hasPolicyNumber) ||
      hasPolicyNumber ||
      proposal.is_existing_policy
  );

  const progressMetrics = calculateGcProposalProgress({
    proposal,
    maxReachedStep,
    isNonStp: isNonStpFlow,
    isPolicyCompleted: isGcPolicyCompleted,
  });

  const savingLoaderMessages: Record<string, string> = {
    "1": "Saving Proposer Details...",
    "2": "Saving Address Details...",
    "3": "Saving Plan Details...",
    "4": sendUnderwriterMutation.isPending
      ? "Sending Email to Underwriter..."
      : "Saving Family & KYC Details...",
    "4.1": "Saving Non-STP Policy & Payment...",
  };

  return (
    <div className="flex flex-col min-h-full">
      <BrandLoaderOverlay
        open={saveStepMutation.isPending || sendUnderwriterMutation.isPending}
        text={
          savingLoaderMessages[String(currentStep)] ||
          "Saving Proposal Step..."
        }
        subtext="Please wait while we save your details and move to the next step"
      />

      <PageHeader
        title={
          mode === "manual"
            ? "Generali Central Manual Policy"
            : "Generali Central Proposal"
        }
        description={
          `${proposal.step1.first_name} ${proposal.step1.last_name}`.trim() ||
          (isNonStpFlow
            ? "Non-STP Policy Issuance Workflow"
            : "9-Step Policy Issuance Workflow")
        }
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Policy", href: "/admin/policy" },
          { label: mode === "manual" ? "GC Manual" : "GC Proposal" },
        ]}
        backButton={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => router.push("/admin/policy")}
            className="gap-1.5 whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span className="hidden min-[400px]:inline">Policy Dashboard</span>
            <span className="min-[400px]:hidden">Policies</span>
          </Button>
        }
        actions={
          <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FECDD3] bg-[#FDF2F4] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#C83E4D] dark:border-rose-800/60 dark:bg-rose-950/50 dark:text-rose-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Generali Central
            </span>
            {sanitizeNonUuidText(proposal.proposal_number) && (
              <TagBadge tone="error" mono>
                {sanitizeNonUuidText(proposal.proposal_number)}
              </TagBadge>
            )}
          </div>
        }
      />

      <div className="p-3 sm:p-4 lg:p-5 2xl:p-6 space-y-3.5 sm:space-y-4 2xl:space-y-5">
        <GcProposalStepper
          currentStep={currentStep}
          maxReachedStep={maxReachedStep}
          isNonStp={isNonStpFlow}
          isPolicyCompleted={isGcPolicyCompleted}
          progress={progressMetrics}
        />

        {currentStep === 1 && (
          <Step1ProposerDetail
            values={proposal.step1}
            onChange={(step1) =>
              setProposal((prev) => (prev ? { ...prev, step1 } : prev))
            }
            onSaveAndNext={handleSaveStep1}
            isSaving={saveStepMutation.isPending}
          />
        )}

        {currentStep === 2 && (
          <Step2AddressDetail
            values={proposal.step2}
            onChange={(step2) =>
              setProposal((prev) => (prev ? { ...prev, step2 } : prev))
            }
            onBack={() => requestBackToStep(1)}
            onSaveAndNext={handleSaveStep2}
            isSaving={saveStepMutation.isPending}
          />
        )}

        {currentStep === 3 && (
          <Step3PlanDetail
            values={proposal.step3}
            onChange={(step3) =>
              setProposal((prev) => (prev ? { ...prev, step3 } : prev))
            }
            onBack={() => requestBackToStep(2)}
            onSaveAndNext={handleSaveStep3}
            isSaving={saveStepMutation.isPending}
          />
        )}

        {currentStep === 4 && (
          <Step4FamilyDetail
            members={proposal.members}
            subProductUuid={proposal.step3.sub_product_uuid}
            productName={proposal.step3.product_name}
            planType={proposal.step1.plan_type}
            requirePrimaryPanUploadAndIncome
            isExistingPolicy={proposal.is_existing_policy}
            onChangeMembers={(members) =>
              setProposal((prev) => (prev ? { ...prev, members } : prev))
            }
            onToggleExistingPolicy={(is_existing_policy) =>
              setProposal((prev) =>
                prev ? { ...prev, is_existing_policy } : prev
              )
            }
            onBack={() => requestBackToStep(3)}
            onSaveAndNext={handleSaveStep4}
            onSendUnderwriterEmail={handleSendUnderwriterEmail}
            onSaveExistingPolicy={handleSaveExistingPolicy}
            isSaving={
              saveStepMutation.isPending || sendUnderwriterMutation.isPending
            }
          />
        )}

        {currentStep === "4.1" && (
          <Step41NonStpPayment
            proposal={proposal}
            values={proposal.step41}
            onChange={(step41) =>
              setProposal((prev) => (prev ? { ...prev, step41 } : prev))
            }
            onBack={() => requestBackToStep(4)}
            onSubmitStep41={handleSaveStep41}
            isSaving={saveStepMutation.isPending}
          />
        )}

        {currentStep === 5 && (
          <Step5PremiumCalc
            breakdown={proposal.premium_breakdown}
            isCalculating={calcPremiumMutation.isPending}
            ckycVerified={proposal.ckyc_verified || proposal.ckyc.verified}
            onCalculate={handleCalculatePremium}
            onBackToStep4={() => requestBackToStep(4)}
            onNext={handleStep5Next}
          />
        )}

        {currentStep === 6 && (
          <Step6CkycDetail
            policyUuid={proposal.policy_uuid}
            proposalNumber={proposal.proposal_number}
            isPolicyCompleted={Boolean(
              proposal.is_issued || proposal.is_existing_policy
            )}
            ckycState={proposal.ckyc}
            onUpdateCkyc={handleUpdateCkyc}
            onBack={() => requestBackToStep(5)}
            onNext={() => goToStep(7)}
          />
        )}

        {currentStep === 7 && (
          <Step7Preview
            proposal={proposal}
            onJumpToStep={(step) => {
              setCurrentStep(step);
              syncStepQueryParam(step);
              scrollToTop();
            }}
            onBack={() =>
              requestBackToStep(
                proposal.ckyc_verified || proposal.ckyc.verified ? 5 : 6
              )
            }
            onSuccessNext={() => goToStep(8)}
          />
        )}

        {currentStep === 8 && (
          <Step8Payment
            proposal={proposal}
            onPaymentSuccess={handlePaymentSuccess}
            onBack={() => requestBackToStep(7)}
            onGoToStep4={() => goToStep(4)}
            onNext={() => {
              setStep9AttemptKey((k) => k + 1);
              goToStep(9);
            }}
          />
        )}

        {currentStep === 9 && (
          <Step9PolicyIssuance
            proposal={proposal}
            isProposalLoading={proposalQuery.isFetching}
            step9ResetKey={step9AttemptKey}
            onIssued={handleIssued}
          />
        )}
      </div>

      {/* Previous Step Confirmation Dialog */}
      <ConfirmDialog
        open={pendingBackStep !== null}
        onOpenChange={(open) => !open && setPendingBackStep(null)}
        title="Move to Previous Step?"
        description="Are you sure you want to go back to the previous step? Any unsaved changes on the current step will not be saved until you submit."
        confirmText="Yes, Go Back"
        cancelText="No, Stay Here"
        variant="warning"
        brandTheme="gc"
        companyLabel={
          proposal.step3.company_name || "Generali Central Insurance"
        }
        onConfirm={() => {
          if (pendingBackStep !== null) {
            goToStep(pendingBackStep);
            setPendingBackStep(null);
          }
        }}
      />
    </div>
  );
}
