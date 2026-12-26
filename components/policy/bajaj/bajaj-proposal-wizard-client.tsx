"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { BrandLoaderOverlay } from "@/components/ui/dual-ring-loader";
import { Skeleton } from "@/components/ui/skeleton";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import { BajajProposalStepper, getBajajViewStepRank } from "@/components/policy/bajaj/bajaj-proposal-stepper";
import { calculateBajajProposalProgress } from "@/components/policy/proposal-progress.utils";
import type { AppSelectOption } from "@/components/ui/app-select";
import { BajajStep1ProposerDetail } from "@/components/policy/bajaj/steps/bajaj-step1-proposer";
import { BajajStep2AddressDetail } from "@/components/policy/bajaj/steps/bajaj-step2-address";
import { BajajStep3PolicyDetail } from "@/components/policy/bajaj/steps/bajaj-step3-plan";
import { BajajStep4Summary } from "@/components/policy/bajaj/steps/bajaj-step4-summary";
import { BajajStep5ManualPolicy } from "@/components/policy/bajaj/steps/bajaj-step41-manual";
import { BajajStep5PremiumCalculation } from "@/components/policy/bajaj/steps/bajaj-step5-premium";
import { BajajStep6CKYC } from "@/components/policy/bajaj/steps/bajaj-step6-ckyc";
import { BajajStep7Preview } from "@/components/policy/bajaj/steps/bajaj-step7-preview";
import { BajajStep8Payment } from "@/components/policy/bajaj/steps/bajaj-step8-payment";
import { BajajStep9PolicySummary } from "@/components/policy/bajaj/steps/bajaj-step9-summary";
import {
  buildBajajStep1Payload,
  buildBajajStep2Payload,
  buildBajajStep3Payload,
  buildBajajStep4Payload,
  checkStep7ResponseError,
  extractPaymentInfo,
  extractPremiums,
  getSpecificDiseaseWaiting,
} from "@/components/policy/bajaj/bajaj-proposal.utils";
import {
  BajajProposalApiError,
  getBajajProposalById,
  useBajajProposalQuery,
  useCreateBajajManualPolicyMutation,
  useSaveBajajProposalStepMutation,
} from "@/queries/policy/bajaj-proposal.queries";
import { QuoteExpiredModal } from "@/components/policy/QuoteExpiredModal";
import {
  checkQuoteExpiry,
  extractUpdatedAtFromPolicyPayload,
  isQuoteExpiredGatewayError,
  type QuoteExpiryResult,
} from "@/helpers/quoteExpiryUtils";
import type {
  BajajProposalRecord,
  BajajProposalViewStep,
  BajajStep1Values,
  BajajStep2Values,
  BajajStep3Values,
  BajajStep4MemberValues,
} from "@/types/bajaj-proposal";
import { AlertCircle, ArrowLeft, ShieldCheck } from "lucide-react";
import { sanitizeNonUuidText } from "@/lib/regex";
import { toast } from "sonner";

interface BajajProposalWizardClientProps {
  policyUuid: string;
  initialStep?: BajajProposalViewStep;
}

export function BajajProposalWizardClient({
  policyUuid,
  initialStep,
}: BajajProposalWizardClientProps) {
  const router = useRouter();
  const proposalQuery = useBajajProposalQuery(policyUuid);
  const saveStepMutation = useSaveBajajProposalStepMutation(policyUuid);
  const createManualMutation = useCreateBajajManualPolicyMutation(policyUuid);

  const [proposal, setProposal] = useState<BajajProposalRecord | null>(null);
  const [currentStep, setCurrentStep] = useState<BajajProposalViewStep>(
    initialStep ?? 1
  );
  const [maxReachedStep, setMaxReachedStep] = useState<BajajProposalViewStep>(
    initialStep ?? 1
  );
  const [pendingBackStep, setPendingBackStep] =
    useState<BajajProposalViewStep | null>(null);
  const [isCalculatingStep5, setIsCalculatingStep5] = useState(false);
  const [isCheckingQuoteExpiry, setIsCheckingQuoteExpiry] = useState(false);
  const [quoteExpiredModalState, setQuoteExpiredModalState] =
    useState<QuoteExpiryResult | null>(null);
  const hydratedRef = React.useRef(false);

  const syncStepQueryParam = useCallback((step: BajajProposalViewStep) => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    url.searchParams.set("step", String(step));
    window.history.replaceState(null, "", url.toString());
  }, []);

  useEffect(() => {
    if (proposalQuery.data && !hydratedRef.current) {
      hydratedRef.current = true;
      const isManualStored =
        typeof window !== "undefined" &&
        sessionStorage.getItem(`bajaj_manual_${policyUuid}`) === "true";

      const loaded: BajajProposalRecord = {
        ...proposalQuery.data,
        is_manual: proposalQuery.data.is_manual || isManualStored,
      };
      setProposal(loaded);

      const apiStep: BajajProposalViewStep = loaded.is_issued
        ? 9
        : loaded.current_step;
      const apiRank = getBajajViewStepRank(apiStep);
      const initRank = initialStep ? getBajajViewStepRank(initialStep) : 1;
      const resolvedMax: BajajProposalViewStep =
        initRank > apiRank ? (initialStep as BajajProposalViewStep) : apiStep;
      const startStep: BajajProposalViewStep = loaded.is_issued
        ? 9
        : initialStep === "4.1" && loaded.is_manual
          ? "4.1"
          : initialStep && initRank <= getBajajViewStepRank(resolvedMax)
            ? initialStep
            : apiStep;

      setCurrentStep(startStep);
      setMaxReachedStep(resolvedMax);
      syncStepQueryParam(startStep);
    }
  }, [proposalQuery.data, initialStep, policyUuid, syncStepQueryParam]);

  const scrollToTop = useCallback(() => {
    if (typeof window === "undefined") return;
    requestAnimationFrame(() => {
      const mainEl = document.getElementById("main-content");
      if (mainEl) mainEl.scrollTo({ top: 0, behavior: "smooth" });
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }, []);

  const goToStep = useCallback(
    (next: BajajProposalViewStep) => {
      setCurrentStep(next);
      setMaxReachedStep((prev) =>
        getBajajViewStepRank(next) > getBajajViewStepRank(prev) ? next : prev
      );
      syncStepQueryParam(next);
      scrollToTop();
    },
    [scrollToTop, syncStepQueryParam]
  );

  const refreshProposalFromApi = useCallback(async () => {
    const refreshed = await proposalQuery.refetch();
    if (refreshed.data) {
      setProposal((prev) => ({
        ...refreshed.data,
        is_manual: refreshed.data.is_manual || Boolean(prev?.is_manual),
        step5_data: refreshed.data.step5_data ?? prev?.step5_data ?? null,
        step7_payment:
          refreshed.data.step7_payment ?? prev?.step7_payment ?? null,
      }));
    }
  }, [proposalQuery]);

  const showErrorToast = (err: unknown, fallback: string) => {
    const msg = err instanceof Error && err.message ? err.message : fallback;
    const details =
      err instanceof BajajProposalApiError && err.details.length > 0
        ? err.details.join(" • ")
        : undefined;
    toast.error(msg, details ? { description: details } : undefined);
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
      <div className="p-4 sm:p-6 max-w-2xl mx-auto">
        <Card className="border-[var(--border)] bg-[var(--surface)]">
          <CardContent className="p-8 text-center space-y-4">
            <AlertCircle className="mx-auto h-10 w-10 text-[#0277BD]" />
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Unable to Load Bajaj Proposal
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {(proposalQuery.error as Error)?.message ||
                "Proposal record not found or unavailable."}
            </p>
            <div className="flex justify-center gap-2">
              <Button
                variant="outline"
                onClick={() => router.push("/admin/policy")}
              >
                <ArrowLeft className="mr-1.5 h-4 w-4" />
                Back to Policy Dashboard
              </Button>
              <Button
                onClick={() => void proposalQuery.refetch()}
                className="bg-gradient-to-r from-[#0277BD] to-[#01579B] text-white hover:from-[#0266A4] hover:to-[#014C86]"
              >
                Retry
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleSaveStep1 = async (values: BajajStep1Values) => {
    try {
      await saveStepMutation.mutateAsync(buildBajajStep1Payload(values));
      setProposal((prev) =>
        prev
          ? {
              ...prev,
              step1: values,
              step3: {
                ...prev.step3,
                specific_disease_waiting: getSpecificDiseaseWaiting(
                  values.business_type
                ),
              },
            }
          : prev
      );
      await refreshProposalFromApi();
      toast.success("Proposer details saved.");
      goToStep(2);
    } catch (err) {
      showErrorToast(err, "Failed to save proposer details.");
    }
  };

  const handleSaveStep2 = async (values: BajajStep2Values) => {
    try {
      await saveStepMutation.mutateAsync(
        buildBajajStep2Payload(policyUuid, values)
      );
      setProposal((prev) => (prev ? { ...prev, step2: values } : prev));
      await refreshProposalFromApi();
      toast.success("Address details saved.");
      goToStep(3);
    } catch (err) {
      showErrorToast(err, "Failed to save address details.");
    }
  };

  const handleSaveStep3 = async (values: BajajStep3Values) => {
    try {
      await saveStepMutation.mutateAsync(
        buildBajajStep3Payload(
          values,
          proposal.step1.business_type,
          proposal.step1.plan_type
        )
      );
      setProposal((prev) => (prev ? { ...prev, step3: values } : prev));
      await refreshProposalFromApi();
      toast.success("Plan details saved.");
      goToStep(4);
    } catch (err) {
      showErrorToast(err, "Failed to save plan details.");
    }
  };

  const handleProceedStep4Standard = async (
    members: BajajStep4MemberValues[],
    occupations?: AppSelectOption[]
  ) => {
    try {
      if (typeof window !== "undefined") {
        sessionStorage.removeItem(`bajaj_manual_${policyUuid}`);
      }
      await saveStepMutation.mutateAsync(
        buildBajajStep4Payload({
          policyUuid,
          members,
          selfCovered: proposal.self_covered,
          planType: proposal.step1.plan_type,
          subProductName: proposal.step3.sub_product_name,
          subProductUuid: proposal.step3.sub_product_uuid,
          policyRiderFlags: proposal.policy_rider_flags,
          policyMedicalConditions: proposal.policy_medical_conditions,
          policyPlan9: proposal.step3,
          occupations,
        })
      );

      setIsCalculatingStep5(true);
      const step5Res = await saveStepMutation.mutateAsync({
        step: "5",
        company_type: "BAJAJ",
      });

      if (typeof window !== "undefined") {
        try {
          sessionStorage.setItem(
            `bajaj_step5_data_${policyUuid}`,
            JSON.stringify(step5Res)
          );
        } catch {
          // Ignore storage error
        }
      }

      const breakdown = extractPremiums(step5Res, {
        termYears: proposal.step3.pre_installment,
        sumInsured: members[0]?.sum_insured,
        subProductName: proposal.step3.sub_product_name,
      });

      setProposal((prev) =>
        prev
          ? {
              ...prev,
              is_manual: false,
              members,
              step5_data: breakdown,
              bajaj_qno: breakdown.quotationNo || prev.bajaj_qno,
              step6: {
                ...prev.step6,
                kyc_quotation_no:
                  breakdown.quotationNo || prev.step6.kyc_quotation_no,
                kyc_premium_amount:
                  String(breakdown.finalPremium || "") ||
                  prev.step6.kyc_premium_amount,
                kyc_aadhaar_no:
                  members[0]?.aadhaar_no || prev.step6.kyc_aadhaar_no,
                kyc_pan_no: members[0]?.pan_no || prev.step6.kyc_pan_no,
              },
            }
          : prev
      );
      toast.success("Member details saved & premium calculated.");
      goToStep(5);
    } catch (err) {
      showErrorToast(err, "Failed to save members or calculate premium.");
    } finally {
      setIsCalculatingStep5(false);
    }
  };

  const handleProceedStep4Manual = async (
    members: BajajStep4MemberValues[],
    occupations?: AppSelectOption[]
  ) => {
    try {
      await saveStepMutation.mutateAsync(
        buildBajajStep4Payload({
          policyUuid,
          members,
          selfCovered: proposal.self_covered,
          planType: proposal.step1.plan_type,
          subProductName: proposal.step3.sub_product_name,
          subProductUuid: proposal.step3.sub_product_uuid,
          policyRiderFlags: proposal.policy_rider_flags,
          policyMedicalConditions: proposal.policy_medical_conditions,
          policyPlan9: proposal.step3,
          occupations,
          isManual: true,
        })
      );

      if (typeof window !== "undefined") {
        sessionStorage.setItem(`bajaj_manual_${policyUuid}`, "true");
      }

      setProposal((prev) =>
        prev ? { ...prev, is_manual: true, members } : prev
      );
      toast.success("Proceeding to Manual Policy entry.");
      goToStep("4.1");
    } catch (err) {
      showErrorToast(err, "Failed to save member details for manual entry.");
    }
  };

  const handleSubmitStep41Manual = async (payload: Record<string, any>) => {
    try {
      await createManualMutation.mutateAsync(payload);
      await refreshProposalFromApi();
      toast.success("Manual policy saved successfully!");
      goToStep(9);
    } catch (err) {
      showErrorToast(err, "Failed to save Bajaj manual policy.");
    }
  };

  const handleStep5Next = async () => {
    await refreshProposalFromApi();
    goToStep(6);
  };

  const handleStep6Submit = async (
    payload: Record<string, any>
  ): Promise<{ data?: any; error?: string }> => {
    try {
      const res = await saveStepMutation.mutateAsync(payload);
      return { data: res };
    } catch (err) {
      const msg =
        err instanceof Error && err.message ? err.message : "CKYC request failed.";
      return { error: msg };
    }
  };

  const handleStep6Complete = async () => {
    await refreshProposalFromApi();
    setProposal((prev) => (prev ? { ...prev, is_kyc_done: true } : prev));
    goToStep(7);
  };

  const handleStep7GenerateGateway = async () => {
    try {
      setIsCheckingQuoteExpiry(true);
      try {
        const fresh = await getBajajProposalById(policyUuid);
        const expiry = checkQuoteExpiry(
          extractUpdatedAtFromPolicyPayload(fresh)
        );
        if (expiry.isExpired) {
          setQuoteExpiredModalState(expiry);
          return;
        }
      } catch {
        const fallbackExpiry = checkQuoteExpiry(
          extractUpdatedAtFromPolicyPayload(proposal)
        );
        if (fallbackExpiry.isExpired) {
          setQuoteExpiredModalState(fallbackExpiry);
          return;
        }
      } finally {
        setIsCheckingQuoteExpiry(false);
      }

      const res = await saveStepMutation.mutateAsync({
        step: "7",
        company_type: "BAJAJ",
      });
      const errMsg = checkStep7ResponseError(res);
      if (errMsg) {
        if (isQuoteExpiredGatewayError(errMsg)) {
          const fallbackExpiry = checkQuoteExpiry(
            extractUpdatedAtFromPolicyPayload(proposal)
          );
          setQuoteExpiredModalState({
            ...fallbackExpiry,
            isExpired: true,
          });
          return;
        }
        toast.error(errMsg);
        return;
      }
      const payInfo = extractPaymentInfo(res);
      if (!payInfo || !payInfo.paymentUrl.startsWith("http")) {
        toast.error("Valid Bajaj payment gateway URL was not returned.");
        return;
      }
      if (typeof window !== "undefined") {
        try {
          sessionStorage.setItem(
            `bajaj_payment_success_${policyUuid}`,
            JSON.stringify(payInfo)
          );
        } catch {
          // Ignore storage error
        }
      }
      setProposal((prev) =>
        prev ? { ...prev, step7_payment: payInfo } : prev
      );
      await refreshProposalFromApi();
      toast.success("Payment gateway initialized!");
      goToStep(8);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (isQuoteExpiredGatewayError(msg)) {
        const fallbackExpiry = checkQuoteExpiry(
          extractUpdatedAtFromPolicyPayload(proposal)
        );
        setQuoteExpiredModalState({
          ...fallbackExpiry,
          isExpired: true,
        });
        return;
      }
      showErrorToast(err, "Failed to generate Bajaj payment gateway.");
    }
  };

  const handleStep8Confirmed = async () => {
    await refreshProposalFromApi();
    goToStep(9);
  };

  const savingBusy =
    saveStepMutation.isPending ||
    createManualMutation.isPending ||
    isCalculatingStep5 ||
    isCheckingQuoteExpiry;

  const isManualBranch = Boolean(proposal.is_manual || currentStep === "4.1");
  const isBajajPolicyCompleted = Boolean(
    proposal.is_issued || proposal.policy_number
  );
  const progressMetrics = calculateBajajProposalProgress({
    proposal,
    maxReachedStep,
    isManualBranch,
    isPolicyCompleted: isBajajPolicyCompleted,
  });

  return (
    <div className="flex flex-col min-h-full">
      <BrandLoaderOverlay
        open={savingBusy}
        text={
          isCheckingQuoteExpiry
            ? "Verifying Quotation Validity..."
            : isCalculatingStep5
              ? "Calculating Bajaj Premium..."
              : "Saving Bajaj Proposal Step..."
        }
        subtext="Please wait while we process your Bajaj General request"
      />

      <PageHeader
        title={
          isManualBranch
            ? "Bajaj Manual Health Policy"
            : "Bajaj Health Insurance Proposal"
        }
        description={
          `${proposal.step1.first_name} ${proposal.step1.last_name}`.trim() ||
          "9-Step Bajaj General Health Proposal & Policy Issuance"
        }
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Policy", href: "/admin/policy" },
          { label: "Bajaj Proposal" },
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
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BFDBFE] bg-[#EAF3FA] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#0277BD] dark:border-sky-800/60 dark:bg-sky-950/50 dark:text-sky-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Bajaj General
            </span>
            {(sanitizeNonUuidText(proposal.bajaj_qno) ||
              sanitizeNonUuidText(proposal.proposal_number)) && (
              <TagBadge tone="blue" mono>
                {sanitizeNonUuidText(proposal.bajaj_qno) ||
                  sanitizeNonUuidText(proposal.proposal_number)}
              </TagBadge>
            )}
          </div>
        }
      />

      <div className="p-3 sm:p-4 lg:p-5 2xl:p-6 space-y-3.5 sm:space-y-4 2xl:space-y-5">
        <BajajProposalStepper
          currentStep={currentStep}
          maxReachedStep={maxReachedStep}
          isManualBranch={isManualBranch}
          isPolicyCompleted={isBajajPolicyCompleted}
          progress={progressMetrics}
        />

        {currentStep === 1 && (
          <BajajStep1ProposerDetail
            values={proposal.step1}
            onChange={(step1) =>
              setProposal((prev) => (prev ? { ...prev, step1 } : prev))
            }
            onBusinessTypeChange={(nextBiz) =>
              setProposal((prev) =>
                prev
                  ? {
                      ...prev,
                      step3: {
                        ...prev.step3,
                        specific_disease_waiting:
                          getSpecificDiseaseWaiting(nextBiz),
                      },
                    }
                  : prev
              )
            }
            onSaveAndNext={handleSaveStep1}
            isSaving={savingBusy}
          />
        )}

        {currentStep === 2 && (
          <BajajStep2AddressDetail
            step1={proposal.step1}
            values={proposal.step2}
            onChange={(step2) =>
              setProposal((prev) => (prev ? { ...prev, step2 } : prev))
            }
            onBack={() => setPendingBackStep(1)}
            onSaveAndNext={handleSaveStep2}
            isSaving={savingBusy}
          />
        )}

        {currentStep === 3 && (
          <BajajStep3PolicyDetail
            values={proposal.step3}
            businessType={proposal.step1.business_type}
            planType={proposal.step1.plan_type}
            onChange={(step3) =>
              setProposal((prev) => (prev ? { ...prev, step3 } : prev))
            }
            onBack={() => setPendingBackStep(2)}
            onSaveAndNext={handleSaveStep3}
            isSaving={savingBusy}
          />
        )}

        {currentStep === 4 && (
          <BajajStep4Summary
            members={proposal.members}
            selfCovered={proposal.self_covered}
            planType={proposal.step1.plan_type}
            subProductUuid={proposal.step3.sub_product_uuid}
            subProductName={proposal.step3.sub_product_name}
            plan9Values={proposal.step3}
            policyRiderFlags={proposal.policy_rider_flags}
            policyMedicalConditions={proposal.policy_medical_conditions}
            onChangeMembers={(members) =>
              setProposal((prev) => (prev ? { ...prev, members } : prev))
            }
            onChangeSelfCovered={(self_covered) =>
              setProposal((prev) => (prev ? { ...prev, self_covered } : prev))
            }
            onChangePlan9={(nextPlan9) =>
              setProposal((prev) =>
                prev
                  ? {
                      ...prev,
                      step3: {
                        ...prev.step3,
                        ...nextPlan9,
                      },
                    }
                  : prev
              )
            }
            onChangePolicyRiders={(policy_rider_flags) =>
              setProposal((prev) =>
                prev ? { ...prev, policy_rider_flags } : prev
              )
            }
            onChangePolicyMedicalConditions={(policy_medical_conditions) =>
              setProposal((prev) =>
                prev ? { ...prev, policy_medical_conditions } : prev
              )
            }
            onBack={() => setPendingBackStep(3)}
            onProceedStandard={handleProceedStep4Standard}
            onProceedManual={handleProceedStep4Manual}
            isSaving={savingBusy}
          />
        )}

        {currentStep === "4.1" && (
          <BajajStep5ManualPolicy
            proposal={proposal}
            values={proposal.step41}
            forceView="form"
            onChange={(step41) =>
              setProposal((prev) => (prev ? { ...prev, step41 } : prev))
            }
            onBack={() => setPendingBackStep(4)}
            onSubmitManual={handleSubmitStep41Manual}
            onGoToPolicyList={() => router.push("/admin/policy")}
            isSaving={savingBusy}
          />
        )}

        {currentStep === 5 && (
          <BajajStep5PremiumCalculation
            proposal={proposal}
            onBackToStep4={() => setPendingBackStep(4)}
            onNext={handleStep5Next}
            isLoading={savingBusy}
          />
        )}

        {currentStep === 6 && (
          <BajajStep6CKYC
            proposal={proposal}
            kycState={proposal.step6}
            isFetching={proposalQuery.isFetching}
            onRefetchCustomerDetails={refreshProposalFromApi}
            onChange={(step6) =>
              setProposal((prev) => (prev ? { ...prev, step6 } : prev))
            }
            onSubmitStep6Payload={handleStep6Submit}
            onCompleteAndNext={handleStep6Complete}
            onBack={() => setPendingBackStep(5)}
            isSubmitting={savingBusy}
          />
        )}

        {currentStep === 7 && (
          <BajajStep7Preview
            proposal={proposal}
            onGoToStep4={() => goToStep(4)}
            onBack={() => setPendingBackStep(6)}
            onGenerateGateway={handleStep7GenerateGateway}
            isGenerating={savingBusy}
          />
        )}

        {currentStep === 8 && (
          <BajajStep8Payment
            proposal={proposal}
            onBack={() => setPendingBackStep(7)}
            onGoToStep4={() => goToStep(4)}
            onRefreshProposal={refreshProposalFromApi}
            onPaymentConfirmed={handleStep8Confirmed}
          />
        )}

        {currentStep === 9 &&
          (isManualBranch ? (
            <BajajStep5ManualPolicy
              proposal={proposal}
              values={proposal.step41}
              forceView="details"
              onChange={(step41) =>
                setProposal((prev) => (prev ? { ...prev, step41 } : prev))
              }
              onBack={() => setPendingBackStep("4.1")}
              onSubmitManual={handleSubmitStep41Manual}
              onGoToPolicyList={() => router.push("/admin/policy")}
              isSaving={savingBusy}
            />
          ) : (
            <BajajStep9PolicySummary
              proposal={proposal}
              onRefreshProposal={refreshProposalFromApi}
              onBackToPolicies={() => router.push("/admin/policy")}
            />
          ))}
      </div>

      <ConfirmDialog
        open={pendingBackStep !== null}
        onOpenChange={(o) => !o && setPendingBackStep(null)}
        title="Move to Previous Step?"
        description="Are you sure you want to go back to the previous step? Any unsaved changes on the current step will not be saved until submitted."
        confirmText="Yes, Go Back"
        cancelText="No, Stay Here"
        variant="warning"
        brandTheme="bajaj"
        companyLabel={
          proposal?.step3.company_name || "Bajaj General Insurance"
        }
        onConfirm={() => {
          if (pendingBackStep !== null) {
            goToStep(pendingBackStep);
            setPendingBackStep(null);
          }
        }}
      />
      <QuoteExpiredModal
        open={Boolean(quoteExpiredModalState)}
        onClose={() => setQuoteExpiredModalState(null)}
        onMoveToStep4={() => goToStep(4)}
        generatedDateLabel={quoteExpiredModalState?.generatedDateLabel || "—"}
        currentDateLabel={quoteExpiredModalState?.currentDateLabel || "—"}
        quoteNo={
          proposal.bajaj_qno ||
          proposal.step3.bajaj_qno ||
          proposal.step5_data?.quotationNo
        }
        brandTheme="bajaj"
      />
    </div>
  );
}
