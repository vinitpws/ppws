"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MobileNumberInput } from "@/components/ui/mobile-number-input";
import { AppSelect } from "@/components/ui/app-select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { BrandLoaderOverlay } from "@/components/ui/dual-ring-loader";
import {
  FormFieldError,
  FormFieldLabel,
} from "@/components/ui/form-primitives";
import {
  buildFailureDetailsFromCallback,
  buildGcReceiptFromProposal,
  formatMmSs,
  GcPayuHiddenForm,
  getRemainingSeconds,
  openGeneraliPaymentPopup,
  parsePayuCallbackParams,
  prepareAndValidatePayuPayload,
} from "@/components/policy/gc/gc-payu-hidden-form";
import { GcPayuFailedCard } from "@/components/policy/gc/gc-payu-failed-card";
import { GcPayuSuccessCard } from "@/components/policy/gc/gc-payu-success-card";
import {
  createEmptyFibeValues,
  EMPLOYMENT_TYPE_OPTIONS,
} from "@/components/policy/gc/gc-proposal.utils";
import {
  validateFibeApplication,
  type FieldErrors,
} from "@/components/policy/gc/gc-proposal.validation";
import {
  confirmGcPayuDirectPayment,
  fetchGcPaymentStatus,
  generateGcPayuShareLink,
  initiateGcPayuDirectCheckout,
  useGcFibeApplyMutation,
} from "@/queries/policy/gc-proposal.queries";
import {
  checkGcRenewFibeStatusApi,
  getGcRenewDetailsApi,
  useGcRenewLoanDecisionMutation,
  useRenewGcPolicyMutation,
} from "@/queries/policy/gc-renew.queries";
import { formatCurrency } from "@/lib/formatters/currency";
import { sanitizeNonUuidText } from "@/lib/regex";
import type {
  GcRenewFibeViewState,
  GcRenewStandardData,
} from "@/types/gc-renew";
import type {
  GcFibeApplicationValues,
  GcPaymentReceipt,
  GcPayuFailureDetails,
  GcPayuLinkState,
  GcPayuPayInfo,
  GcProposalRecord,
} from "@/types/gc-proposal";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  Landmark,
  Link2,
  Lock,
  RefreshCw,
  Share2,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface GcRenewStep3PaymentProps {
  policyUuid: string;
  proposal: GcProposalRecord;
  standardData: GcRenewStandardData;
  paymentReceipt: GcPaymentReceipt | null;
  onPaymentConfirmed: (receipt: GcPaymentReceipt) => void;
  onProceedToSummary: (params: {
    newPolicyNumber: string;
    rawResponse: Record<string, any>;
  }) => void;
  onBack: () => void;
}

const APPLICANT_TYPE_OPTIONS = [
  { label: "Self (Proposer)", value: "SELF" },
  { label: "Other Insured Member", value: "OTHER" },
];

export function GcRenewStep3Payment({
  policyUuid,
  proposal,
  standardData,
  paymentReceipt,
  onPaymentConfirmed,
  onProceedToSummary,
  onBack,
}: GcRenewStep3PaymentProps) {
  const renewMutation = useRenewGcPolicyMutation();
  const fibeApplyMutation = useGcFibeApplyMutation(policyUuid);
  const loanDecisionMutation = useGcRenewLoanDecisionMutation();

  const [selectedGW, setSelectedGW] = useState<"payu" | "fibe">("payu");
  const [payuChoiceOpen, setPayuChoiceOpen] = useState(false);

  // PayU Direct state
  const [directPayInfo, setDirectPayInfo] = useState<GcPayuPayInfo | null>(null);
  const [directActionUrl, setDirectActionUrl] = useState<string | undefined>(
    undefined
  );
  const [pendingSubmitTarget, setPendingSubmitTarget] = useState<
    "generaliPayment" | "_self" | null
  >(null);
  const [payuStatus, setPayuStatus] = useState<
    "idle" | "processing" | "confirming" | "failed"
  >("idle");
  const [failedDetails, setFailedDetails] =
    useState<GcPayuFailureDetails | null>(null);
  const payuPopupRef = useRef<Window | null>(null);
  const payuFormRef = useRef<HTMLFormElement | null>(null);

  // Shareable link state
  const [linkState, setLinkState] = useState<GcPayuLinkState>(() => {
    const raw = proposal.raw || {};
    const st = String(raw.link_status || "").toUpperCase();
    return {
      link_url: "",
      status:
        st === "CONSUMED"
          ? "CONSUMED"
          : st === "EXPIRED"
            ? "EXPIRED"
            : st === "ISSUED"
              ? "ISSUED"
              : "NOT_ISSUED",
      expires_at: raw.link_expires_at ? String(raw.link_expires_at) : undefined,
    };
  });
  const [linkRemainingSec, setLinkRemainingSec] = useState<number>(() =>
    getRemainingSeconds(proposal.raw?.link_expires_at)
  );
  const [isGeneratingLink, setIsGeneratingLink] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);

  // Fibe Drawer & Status state
  const [fibeDrawerOpen, setFibeDrawerOpen] = useState(false);
  const [fibeView, setFibeView] = useState<GcRenewFibeViewState>(() => {
    const raw = proposal.raw || {};
    const es = String(raw.fibe_esStatus || "").toUpperCase();
    const ord = String(raw.fibe_order_status || "").toUpperCase();
    if (es === "ES_DISBURSED" || es === "DISBURSED" || ord === "DISBURSED") {
      return "success";
    }
    if (ord === "APPROVED" || ord === "ES_APPROVED" || es === "ES_APPROVED") {
      return "fibe_loan_approved";
    }
    if (ord || es) return "fibe_status_pending";
    return "idle";
  });
  const [fibeValues, setFibeValues] = useState<GcFibeApplicationValues>(() => ({
    ...createEmptyFibeValues(),
    applicant_name: `${proposal.step1.first_name} ${proposal.step1.last_name}`.trim(),
    applicant_mobile: standardData.mobile_number || proposal.step1.mobile,
    nominee_name: proposal.members[0]?.nominees[0]?.nominee_name || "",
    nominee_mobile: standardData.mobile_number || proposal.step1.mobile,
  }));
  const [fibeErrors, setFibeErrors] = useState<FieldErrors>({});

  const isPaid = Boolean(
    paymentReceipt || proposal.payment_status === "SUCCESS" || fibeView === "success"
  );

  const payableAmount =
    Number(
      standardData.total_payable_premium ||
        proposal.premium_breakdown?.final_premium ||
        proposal.raw?.total_payable_premium ||
        proposal.raw?.basic_premium ||
        0
    ) || 0;

  const isShareLinkActive = Boolean(
    !isPaid &&
      (linkState.status === "CONSUMED" ||
        (linkState.status === "ISSUED" && linkRemainingSec > 0))
  );

  // Lock gateway to PayU whenever a PayU share link is active
  useEffect(() => {
    if (isShareLinkActive && selectedGW !== "payu") {
      setSelectedGW("payu");
    }
  }, [isShareLinkActive, selectedGW]);

  // Countdown tick for share link expiry
  useEffect(() => {
    if (!linkState.expires_at || isPaid) {
      setLinkRemainingSec(0);
      return;
    }
    const tick = () => {
      const rem = getRemainingSeconds(linkState.expires_at);
      setLinkRemainingSec(rem);
      if (rem <= 0 && linkState.status === "ISSUED") {
        setLinkState((prev) => ({ ...prev, status: "EXPIRED" }));
      }
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [linkState.expires_at, linkState.status, isPaid]);

  // Submit hidden PayU POST form once state commits
  useEffect(() => {
    if (!pendingSubmitTarget || !directPayInfo || !payuFormRef.current) return;
    payuFormRef.current.target = pendingSubmitTarget;
    payuFormRef.current.submit();
    setPendingSubmitTarget(null);
  }, [pendingSubmitTarget, directPayInfo]);

  const pollDetailsAndPayment = useCallback(
    async (notify = false) => {
      if (!policyUuid) return;
      setIsCheckingStatus(true);
      try {
        const [detailsRes, payuStatusRes] = await Promise.all([
          getGcRenewDetailsApi(policyUuid),
          fetchGcPaymentStatus(policyUuid).catch(() => null),
        ]);
        const d = detailsRes.raw;
        const paySt = String(d?.payment_status || "").toUpperCase();

        if (
          paySt === "SUCCESS" ||
          paySt === "PAID" ||
          payuStatusRes?.status === "SUCCESS"
        ) {
          const receipt =
            payuStatusRes?.receipt ||
            buildGcReceiptFromProposal(detailsRes.record, payableAmount);
          setPayuStatus("idle");
          setFibeView("success");
          setPayuChoiceOpen(false);
          onPaymentConfirmed(receipt);
          if (notify) toast.success("Payment verified successfully!");
          return;
        }

        const rawLinkSt = String(
          payuStatusRes?.link_state?.status || d?.link_status || ""
        ).toUpperCase();
        const expiresAt =
          payuStatusRes?.link_state?.expires_at ||
          (d?.link_expires_at ? String(d.link_expires_at) : undefined);

        if (rawLinkSt === "CONSUMED") {
          setLinkState((prev) => ({
            ...prev,
            status: "CONSUMED",
            expires_at: expiresAt || prev.expires_at,
          }));
        } else if (rawLinkSt === "ISSUED") {
          setLinkState((prev) => ({
            ...prev,
            status: getRemainingSeconds(expiresAt) > 0 ? "ISSUED" : "EXPIRED",
            expires_at: expiresAt || prev.expires_at,
          }));
        } else if (rawLinkSt === "EXPIRED") {
          setLinkState((prev) => ({ ...prev, status: "EXPIRED" }));
        }

        // Sync Fibe status if Fibe fields are populated
        const fibeEs = String(d?.fibe_esStatus || "").toUpperCase();
        const fibeOrd = String(d?.fibe_order_status || "").toUpperCase();
        if (fibeEs === "ES_DISBURSED" || fibeOrd === "DISBURSED") {
          const receipt = buildGcReceiptFromProposal(
            detailsRes.record,
            payableAmount
          );
          setFibeView("success");
          onPaymentConfirmed(receipt);
        } else if (fibeOrd === "APPROVED" || fibeEs === "ES_APPROVED") {
          setFibeView("fibe_loan_approved");
        } else if (fibeOrd === "REJECTED" || fibeOrd === "FAILED") {
          setFibeView("failed");
        }

        if (notify) toast.info("Payment is still awaiting confirmation.");
      } catch (err: any) {
        if (notify) toast.error(err?.message || "Failed to check payment status.");
      } finally {
        setIsCheckingStatus(false);
      }
    },
    [policyUuid, payableAmount, onPaymentConfirmed]
  );

  // Poll getCustomerDetail every 5s when checking payment / active share link, else 30s
  useEffect(() => {
    if (!policyUuid || isPaid) return;
    const fastPoll =
      payuStatus === "processing" ||
      payuStatus === "confirming" ||
      isShareLinkActive ||
      fibeView === "fibe_status_pending" ||
      fibeView === "fibe_loan_approved";
    const intervalMs = fastPoll ? 5000 : 30000;

    const id = window.setInterval(() => {
      void pollDetailsAndPayment(false);
    }, intervalMs);

    return () => window.clearInterval(id);
  }, [
    policyUuid,
    isPaid,
    payuStatus,
    isShareLinkActive,
    fibeView,
    pollDetailsAndPayment,
  ]);

  // Monitor direct PayU popup callback
  useEffect(() => {
    if (payuStatus !== "processing") return;
    const handleSuccess = async () => {
      setPayuStatus("confirming");
      try {
        const updated = await confirmGcPayuDirectPayment(policyUuid);
        const receipt = buildGcReceiptFromProposal(updated, payableAmount);
        if (payuPopupRef.current && !payuPopupRef.current.closed) {
          payuPopupRef.current.close();
        }
        payuPopupRef.current = null;
        setPayuStatus("idle");
        setPayuChoiceOpen(false);
        onPaymentConfirmed(receipt);
        toast.success("PayU payment completed!");
      } catch (err: any) {
        setPayuStatus("failed");
        setFailedDetails({
          responseStatus: "Verification Failed",
          transactionId: directPayInfo?.TransactionID || "—",
          pgId: "—",
          proposalNumber:
            standardData.proposal_number || proposal.proposal_number || policyUuid,
          amount: payableAmount,
          reason: err?.message || "Failed to confirm PayU payment.",
          occurredAt: new Date().toLocaleString("en-IN"),
        });
      }
    };

    const timer = window.setInterval(() => {
      const popup = payuPopupRef.current;
      if (!popup) return;
      if (popup.closed) {
        setPayuStatus("idle");
        void pollDetailsAndPayment(true);
        return;
      }
      try {
        const href = popup.location.href;
        if (!href || href === "about:blank") return;
        const parsedUrl = new URL(href);
        if (parsedUrl.origin === window.location.origin) {
          const parsed = parsePayuCallbackParams(parsedUrl.searchParams);
          if (parsed.hasCallback) {
            if (parsed.isSuccess) {
              void handleSuccess();
            } else {
              popup.close();
              setPayuStatus("failed");
              setFailedDetails(
                buildFailureDetailsFromCallback(parsed, {
                  proposalNumber:
                    standardData.proposal_number ||
                    proposal.proposal_number ||
                    policyUuid,
                  amount: payableAmount,
                  transactionId: parsed.tid || directPayInfo?.TransactionID,
                })
              );
            }
          }
        }
      } catch {
        // Cross-origin while on PayU
      }
    }, 800);

    return () => window.clearInterval(timer);
  }, [
    payuStatus,
    policyUuid,
    payableAmount,
    directPayInfo?.TransactionID,
    standardData.proposal_number,
    proposal.proposal_number,
    onPaymentConfirmed,
    pollDetailsAndPayment,
  ]);

  const handleDirectPayu = async () => {
    const { popup, blocked } = openGeneraliPaymentPopup();
    payuPopupRef.current = popup;
    setFailedDetails(null);
    setPayuStatus("processing");
    try {
      const { payInfo, fallbackUrl } = await initiateGcPayuDirectCheckout(
        policyUuid
      );
      if (payInfo) {
        const check = prepareAndValidatePayuPayload(payInfo, {
          mode: "direct",
          policyUuid,
          overrideGatewayUrl: fallbackUrl,
        });
        if (!check.ok || !check.normalizedPayInfo) {
          popup?.close();
          setPayuStatus("idle");
          toast.error(check.error || "Invalid PayU parameters.");
          return;
        }
        setDirectActionUrl(check.gatewayUrl);
        setDirectPayInfo(check.normalizedPayInfo);
        setPendingSubmitTarget(blocked ? "_self" : "generaliPayment");
        return;
      }
      if (fallbackUrl) {
        if (popup && !blocked) popup.location.href = fallbackUrl;
        else window.location.href = fallbackUrl;
        return;
      }
      throw new Error("PayU gateway URL missing.");
    } catch (err: any) {
      popup?.close();
      setPayuStatus("failed");
      setFailedDetails({
        responseStatus: "Initiation Error",
        transactionId: "—",
        pgId: "—",
        proposalNumber: standardData.proposal_number || policyUuid,
        amount: payableAmount,
        reason: err?.message || "Failed to initiate PayU.",
        occurredAt: new Date().toLocaleString("en-IN"),
      });
      toast.error(err?.message || "PayU initiation failed.");
    }
  };

  const handleGenerateShareLink = async () => {
    setIsGeneratingLink(true);
    try {
      const next = await generateGcPayuShareLink(policyUuid);
      setLinkState(next);
      setLinkRemainingSec(getRemainingSeconds(next.expires_at));
      toast.success("PayU payment link generated.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to generate PayU link.");
    } finally {
      setIsGeneratingLink(false);
    }
  };

  // Fibe Application & Status Handlers
  const handleSubmitFibe = async () => {
    const errs = validateFibeApplication(fibeValues);
    setFibeErrors(errs);
    if (Object.keys(errs).length > 0) {
      toast.error("Please fill all required Fibe loan fields.");
      return;
    }
    try {
      const res = await fibeApplyMutation.mutateAsync(fibeValues);
      setFibeDrawerOpen(false);
      setFibeView("fibe_status_pending");
      const redirectUrl = String(
        res?.data?.redirect_url ||
          res?.data?.fibe_web_journey ||
          res?.redirect_url ||
          ""
      ).trim();
      if (redirectUrl) {
        window.open(redirectUrl, "_blank", "noopener,noreferrer");
      }
      toast.success("Fibe loan application submitted.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to submit Fibe loan application.");
    }
  };

  const handleCheckFibeStatus = async () => {
    try {
      const res = await checkGcRenewFibeStatusApi(policyUuid, "GENERALI_CENTRAL");
      if (res.status === "DISBURSED") {
        setFibeView("success");
        onPaymentConfirmed({
          customer_name: `${proposal.step1.first_name} ${proposal.step1.last_name}`.trim(),
          transaction_id: res.transaction_id || res.loan_id || "FIBE",
          amount: res.amount || payableAmount,
          proposal_number: sanitizeNonUuidText(standardData.proposal_number),
          gateway_id: res.loan_id || "FIBE",
          payment_mode: "FIBE",
          paid_at: new Date().toISOString(),
        });
        toast.success("Fibe loan disbursed!");
      } else if (res.status === "APPROVED") {
        setFibeView("fibe_loan_approved");
        toast.success("Fibe loan approved! Confirm loan decision to complete.");
      } else if (res.status === "REJECTED") {
        setFibeView("failed");
        toast.error(res.message || "Fibe loan rejected.");
      } else {
        setFibeView("fibe_status_pending");
        toast.info(res.message || "Fibe loan verification is still pending.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to check Fibe status.");
    }
  };

  const handleFibeLoanDecision = async (decision: "APPROVED" | "REJECT") => {
    try {
      await loanDecisionMutation.mutateAsync({
        policy_uuid: policyUuid,
        consent_type: decision,
      });
      if (decision === "APPROVED") {
        toast.success("Loan approved! Checking disbursement status...");
        await handleCheckFibeStatus();
      } else {
        setFibeView("failed");
        toast.warning("Fibe loan rejected.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to update Fibe loan decision.");
    }
  };

  const handleProceedStep4 = async () => {
    try {
      const res = await renewMutation.mutateAsync({
        step: "4",
        company_name: "GENERALI_CENTRAL",
        company_type: "GENERALI_CENTRAL",
        policy_uuid: policyUuid,
        policy_number: standardData.old_policy_number,
      });
      const layer1 = res?.data ?? res ?? {};
      const d = Array.isArray(layer1) ? layer1[0] || {} : layer1;
      const newNo = String(
        d?.new_policy_number || d?.policy_number || ""
      ).trim();

      onProceedToSummary({ newPolicyNumber: newNo, rawResponse: d });
      toast.success("Renewal policy issued!");
    } catch (err: any) {
      toast.error(err?.message || "Failed to issue renewal policy.");
    }
  };

  const memberSelectOptions = useMemo(
    () =>
      proposal.members.map((m) => ({
        label: `${m.first_name} ${m.last_name} (${m.relation})`,
        value: m.id,
      })),
    [proposal.members]
  );

  return (
    <div className="space-y-4 sm:space-y-5">
      <BrandLoaderOverlay
        open={renewMutation.isPending || payuStatus === "confirming"}
        text={
          payuStatus === "confirming"
            ? "Confirming Payment..."
            : "Generating Renewed Policy..."
        }
      />

      <GcPayuHiddenForm
        ref={payuFormRef}
        payInfo={directPayInfo}
        actionUrl={directActionUrl}
      />

      {isPaid && paymentReceipt ? (
        <GcPayuSuccessCard
          title="Renewal Payment Successful!"
          receipt={{
            customerName: paymentReceipt.customer_name,
            amount: paymentReceipt.amount || payableAmount,
            transactionId: paymentReceipt.transaction_id,
            gatewayId: paymentReceipt.gateway_id,
            proposalNumber:
              standardData.proposal_number || paymentReceipt.proposal_number,
            paidAt: paymentReceipt.paid_at,
          }}
          footer={
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 w-full">
              <Button type="button" variant="outline" onClick={onBack}>
                <ArrowLeft className="h-4 w-4 mr-1.5" />
                Back to CKYC
              </Button>
              <Button
                type="button"
                variant="crimson"
                onClick={() => void handleProceedStep4()}
                className="gap-2 font-semibold"
              >
                Generate Renewed Policy
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          }
        />
      ) : (
        <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
          <CardContent className="p-5 sm:p-7 space-y-6">
            {/* Summary Banner */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#C83E4D]/20 bg-[#FDF2F4]/60 p-4 dark:border-rose-800/40 dark:bg-rose-950/20">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#A32937] dark:text-rose-300">
                  Step 3 — Renewal Payment Gateway
                </p>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Policy: <span className="font-mono font-semibold">{standardData.old_policy_number || "—"}</span>
                </p>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-[11px] text-[var(--text-muted)]">Total Payable Premium</p>
                <p className="text-xl font-black text-[#A32937] dark:text-rose-300 tabular-nums">
                  {formatCurrency(payableAmount, "INR", "en-IN")}
                </p>
              </div>
            </div>

            {payuStatus === "failed" && failedDetails && (
              <GcPayuFailedCard
                details={failedDetails}
                onRetry={() => {
                  setPayuStatus("idle");
                  setFailedDetails(null);
                }}
              />
            )}

            {/* Gateway Selection */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setSelectedGW("payu")}
                className={cn(
                  "flex items-center justify-between rounded-xl border p-4 text-left transition-all cursor-pointer",
                  selectedGW === "payu"
                    ? "border-[#C83E4D] bg-[#FDF2F4]/70 ring-1 ring-[#C83E4D]/30 dark:border-rose-700 dark:bg-rose-950/30"
                    : "border-[var(--border)] bg-[var(--background)] hover:border-[#C83E4D]/40"
                )}
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#C83E4D] text-white">
                    <CreditCard className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-[var(--text-primary)]">
                      PayU Online Payment
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Direct Checkout or Shareable Payment Link
                    </p>
                  </div>
                </div>
                {selectedGW === "payu" && (
                  <CheckCircle2 className="h-5 w-5 text-[#C83E4D] shrink-0" />
                )}
              </button>

              <button
                type="button"
                disabled={isShareLinkActive}
                onClick={() => !isShareLinkActive && setSelectedGW("fibe")}
                className={cn(
                  "flex items-center justify-between rounded-xl border p-4 text-left transition-all",
                  isShareLinkActive
                    ? "opacity-60 cursor-not-allowed border-[var(--border)] bg-[var(--background)]"
                    : selectedGW === "fibe"
                      ? "border-[#C83E4D] bg-[#FDF2F4]/70 ring-1 ring-[#C83E4D]/30 dark:border-rose-700 dark:bg-rose-950/30 cursor-pointer"
                      : "border-[var(--border)] bg-[var(--background)] hover:border-[#C83E4D]/40 cursor-pointer"
                )}
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#205F99] text-white">
                    <Landmark className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                      Fibe EMI / Loan
                      {isShareLinkActive && <Lock className="h-3.5 w-3.5 text-amber-500" />}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {isShareLinkActive
                        ? "Locked while PayU share link is active"
                        : "Monthly EMI financing via Fibe"}
                    </p>
                  </div>
                </div>
                {selectedGW === "fibe" && !isShareLinkActive && (
                  <CheckCircle2 className="h-5 w-5 text-[#C83E4D] shrink-0" />
                )}
              </button>
            </div>

            {/* Active Share Link Banner */}
            {selectedGW === "payu" && isShareLinkActive && (
              <div className="rounded-xl border border-amber-300 bg-amber-50/75 p-4 space-y-3 dark:border-amber-800/60 dark:bg-amber-950/25">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-900 dark:text-amber-200">
                    <Clock className="h-4 w-4 text-amber-600" />
                    {linkState.status === "CONSUMED"
                      ? "Customer Payment Session Active"
                      : "PayU Share Link Active"}
                  </div>
                  {linkRemainingSec > 0 && (
                    <span className="rounded-full bg-amber-200/80 px-2.5 py-0.5 text-xs font-mono font-bold text-amber-900 dark:bg-amber-900/60 dark:text-amber-100">
                      Expires in {formatMmSs(linkRemainingSec)}
                    </span>
                  )}
                </div>
                {linkState.link_url && (
                  <div className="flex items-center gap-2">
                    <Input
                      readOnly
                      value={linkState.link_url}
                      className="text-xs font-mono"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        await navigator.clipboard.writeText(linkState.link_url);
                        setCopiedLink(true);
                        toast.success("Link copied.");
                        setTimeout(() => setCopiedLink(false), 2000);
                      }}
                    >
                      {copiedLink ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    </Button>
                  </div>
                )}
              </div>
            )}

            {/* Fibe Status Sub-views */}
            {selectedGW === "fibe" && fibeView === "fibe_loan_approved" && (
              <div className="rounded-xl border border-emerald-300 bg-emerald-50/80 p-4 space-y-3 dark:border-emerald-800/60 dark:bg-emerald-950/25">
                <p className="text-sm font-bold text-emerald-800 dark:text-emerald-200">
                  Fibe Loan Approved — Action Required
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Approve to proceed with disbursement or reject to cancel the loan.
                </p>
                <div className="flex flex-wrap gap-2.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="teal"
                    isLoading={loanDecisionMutation.isPending}
                    onClick={() => void handleFibeLoanDecision("APPROVED")}
                    className="gap-1.5"
                  >
                    <ThumbsUp className="h-3.5 w-3.5" />
                    Approve Loan
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    isLoading={loanDecisionMutation.isPending}
                    onClick={() => void handleFibeLoanDecision("REJECT")}
                    className="gap-1.5"
                  >
                    <ThumbsDown className="h-3.5 w-3.5" />
                    Reject Loan
                  </Button>
                </div>
              </div>
            )}

            {selectedGW === "fibe" && fibeView === "fibe_status_pending" && (
              <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-4 flex flex-wrap items-center justify-between gap-3 dark:border-sky-800 dark:bg-sky-950/25">
                <div>
                  <p className="text-sm font-bold text-[var(--text-primary)]">
                    Fibe Loan Verification Pending
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Customer EMI underwriting is in progress with Fibe.
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => void handleCheckFibeStatus()}
                  className="gap-1.5"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Refresh Fibe Status
                </Button>
              </div>
            )}

            {/* Primary Gateway Action Row */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[var(--border)]">
              <Button type="button" variant="outline" onClick={onBack} className="gap-1.5">
                <ArrowLeft className="h-4 w-4" />
                Back to CKYC
              </Button>

              <div className="flex flex-wrap items-center gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void pollDetailsAndPayment(true)}
                  isLoading={isCheckingStatus}
                  className="gap-1.5"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Verify Payment Status
                </Button>

                {selectedGW === "payu" ? (
                  <Button
                    type="button"
                    variant="crimson"
                    onClick={() => setPayuChoiceOpen(true)}
                    className="gap-2 font-semibold"
                  >
                    <CreditCard className="h-4 w-4" />
                    Pay with PayU
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="blue"
                    onClick={() => setFibeDrawerOpen(true)}
                    className="gap-2 font-semibold"
                  >
                    <Landmark className="h-4 w-4" />
                    Apply Fibe EMI
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* PayU Checkout Choice Modal */}
      <Dialog open={payuChoiceOpen} onOpenChange={setPayuChoiceOpen}>
        <DialogContent className="max-w-md border-[var(--border)]">
          <DialogHeader>
            <DialogTitle>Choose PayU Payment Mode</DialogTitle>
            <DialogDescription>
              Pay directly in a checkout window or generate a payment link to share with the customer.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 pt-2">
            <Button
              type="button"
              variant="crimson"
              disabled={isShareLinkActive || payuStatus === "processing"}
              onClick={() => void handleDirectPayu()}
              className="w-full justify-between"
            >
              <span className="flex items-center gap-2">
                <ExternalLink className="h-4 w-4" />
                Pay Directly Now
              </span>
              <ArrowRight className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={isGeneratingLink || isShareLinkActive}
              isLoading={isGeneratingLink}
              onClick={() => void handleGenerateShareLink()}
              className="w-full justify-between"
            >
              <span className="flex items-center gap-2">
                <Share2 className="h-4 w-4" />
                Generate &amp; Share Payment Link
              </span>
              <Link2 className="h-4 w-4" />
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Fibe EMI Application Right-to-Left Drawer (per AGENTS.md) */}
      <Drawer open={fibeDrawerOpen} onOpenChange={setFibeDrawerOpen}>
        <DrawerContent side="right" size="lg">
          <DrawerHeader>
            <DrawerTitle>Fibe EMI Loan Application</DrawerTitle>
            <DrawerDescription>
              Submit applicant and nominee details to initiate Fibe EMI financing.
            </DrawerDescription>
          </DrawerHeader>

          <DrawerBody>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <FormFieldLabel required>Applicant Type</FormFieldLabel>
                <AppSelect
                  options={APPLICANT_TYPE_OPTIONS}
                  value={fibeValues.applicant_type}
                  onChange={(val) =>
                    setFibeValues((p) => ({
                      ...p,
                      applicant_type: val as "SELF" | "OTHER",
                    }))
                  }
                  searchable={false}
                />
              </div>

              {fibeValues.applicant_type === "OTHER" && (
                <div>
                  <FormFieldLabel required>Select Member</FormFieldLabel>
                  <AppSelect
                    options={memberSelectOptions}
                    value={fibeValues.member_id}
                    onChange={(val) => {
                      const m = proposal.members.find((x) => x.id === val);
                      setFibeValues((p) => ({
                        ...p,
                        member_id: val,
                        applicant_name: m
                          ? `${m.first_name} ${m.last_name}`.trim()
                          : p.applicant_name,
                      }));
                    }}
                    placeholder="Choose member"
                  />
                  <FormFieldError message={fibeErrors.member_id} />
                </div>
              )}

              <div>
                <FormFieldLabel required>Applicant Full Name</FormFieldLabel>
                <Input
                  value={fibeValues.applicant_name}
                  onChange={(e) =>
                    setFibeValues((p) => ({ ...p, applicant_name: e.target.value }))
                  }
                  error={fibeErrors.applicant_name}
                />
                <FormFieldError message={fibeErrors.applicant_name} />
              </div>

              <div>
                <FormFieldLabel required>Applicant Mobile</FormFieldLabel>
                <MobileNumberInput
                  maxLength={10}
                  value={fibeValues.applicant_mobile}
                  onChange={(e) =>
                    setFibeValues((p) => ({
                      ...p,
                      applicant_mobile: e.target.value.replace(/\D/g, "").slice(0, 10),
                    }))
                  }
                  placeholder="10-digit mobile number"
                  error={fibeErrors.applicant_mobile}
                />
                <FormFieldError message={fibeErrors.applicant_mobile} />
              </div>

              <div>
                <FormFieldLabel required>Nominee Name</FormFieldLabel>
                <Input
                  value={fibeValues.nominee_name}
                  onChange={(e) =>
                    setFibeValues((p) => ({ ...p, nominee_name: e.target.value }))
                  }
                  error={fibeErrors.nominee_name}
                />
                <FormFieldError message={fibeErrors.nominee_name} />
              </div>

              <div>
                <FormFieldLabel required>Nominee Mobile</FormFieldLabel>
                <MobileNumberInput
                  maxLength={10}
                  value={fibeValues.nominee_mobile}
                  onChange={(e) =>
                    setFibeValues((p) => ({
                      ...p,
                      nominee_mobile: e.target.value.replace(/\D/g, "").slice(0, 10),
                    }))
                  }
                  placeholder="10-digit mobile number"
                  error={fibeErrors.nominee_mobile}
                />
                <FormFieldError message={fibeErrors.nominee_mobile} />
              </div>

              <div>
                <FormFieldLabel required>Employment Type</FormFieldLabel>
                <AppSelect
                  options={EMPLOYMENT_TYPE_OPTIONS}
                  value={fibeValues.employment_type}
                  onChange={(val) =>
                    setFibeValues((p) => ({
                      ...p,
                      employment_type: val as GcFibeApplicationValues["employment_type"],
                    }))
                  }
                  searchable={false}
                />
              </div>

              <div>
                <FormFieldLabel required={fibeValues.employment_type === "SALARIED"}>
                  Monthly Income (INR)
                </FormFieldLabel>
                <Input
                  inputMode="numeric"
                  value={fibeValues.monthly_income}
                  onChange={(e) =>
                    setFibeValues((p) => ({
                      ...p,
                      monthly_income: e.target.value.replace(/\D/g, ""),
                    }))
                  }
                  error={fibeErrors.monthly_income}
                />
                <FormFieldError message={fibeErrors.monthly_income} />
              </div>
            </div>
          </DrawerBody>

          <DrawerFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setFibeDrawerOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="crimson"
              isLoading={fibeApplyMutation.isPending}
              onClick={() => void handleSubmitFibe()}
            >
              Submit Fibe Application
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
