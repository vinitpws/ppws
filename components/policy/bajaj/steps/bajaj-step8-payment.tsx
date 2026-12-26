"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getRiskManagerNameByUuid } from "@/queries/policy/policy.queries";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MobileNumberInput } from "@/components/ui/mobile-number-input";
import { Checkbox } from "@/components/ui/checkbox";
import { AppSelect } from "@/components/ui/app-select";
import { BrandLoaderOverlay } from "@/components/ui/dual-ring-loader";
import { QuoteExpiredModal } from "@/components/policy/QuoteExpiredModal";
import {
  checkQuoteExpiry,
  extractUpdatedAtFromPolicyPayload,
  isQuoteExpiredGatewayError,
  type QuoteExpiryResult,
} from "@/helpers/quoteExpiryUtils";
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  FormFieldError,
  FormFieldLabel,
} from "@/components/ui/form-primitives";
import {
  BAJAJ_FIBE_EMPLOYMENT_OPTIONS,
  extractFibeUrl,
  extractPremiums,
  getBajajMemberFullName,
} from "@/components/policy/bajaj/bajaj-proposal.utils";
import {
  validateBajajFibeModal,
  type FieldErrors,
} from "@/components/policy/bajaj/bajaj-proposal.validation";
import {
  checkBajajFibeStatus,
  checkBajajPgStatus,
  getBajajProposalById,
  saveBajajProposalStep,
} from "@/queries/policy/bajaj-proposal.queries";
import { APP_ENV } from "@/lib/config/env";
import { isValidUuid } from "@/lib/regex";
import { formatCurrency } from "@/lib/formatters/currency";
import {
  getBajajStep8FibeAutoFillValues,
  useRegisterAutoFill,
} from "@/helpers/auto-fill.helper";
import type { BajajProposalRecord } from "@/types/bajaj-proposal";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  Landmark,
  Loader2,
  ReceiptText,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import { GcPayuSuccessCard } from "@/components/policy/gc/gc-payu-success-card";
import {
  GcPaymentGatewayBadge,
  GcPaymentProofModal,
} from "@/components/policy/gc/steps/policy-details/gc-payment-proof-modal";
import { toast } from "sonner";

interface BajajStep8PaymentProps {
  proposal: BajajProposalRecord;
  onBack: () => void;
  onGoToStep4: () => void;
  onRefreshProposal?: () => Promise<unknown>;
  onPaymentConfirmed: () => Promise<void>;
}

export function BajajStep8Payment({
  proposal,
  onBack,
  onGoToStep4,
  onRefreshProposal,
  onPaymentConfirmed,
}: BajajStep8PaymentProps) {
  const popupRef = useRef<Window | null>(null);
  const [cachedPayment, setCachedPayment] = useState<{
    paymentUrl: string;
    quoteNo: string;
    transactionId: string;
    amount: number;
  } | null>(null);

  const [isCheckingFreshness, setIsCheckingFreshness] = useState(false);
  const [quoteExpiredState, setQuoteExpiredState] =
    useState<QuoteExpiryResult | null>(null);
  const [isPgPolling, setIsPgPolling] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [fibeDrawerOpen, setFibeDrawerOpen] = useState(false);
  const [fibeWaiting, setFibeWaiting] = useState(false);
  const [fibeSubmitting, setFibeSubmitting] = useState(false);
  const [proofOpen, setProofOpen] = useState(false);
  const [confirmedSuccess, setConfirmedSuccess] = useState<{
    paymentType: "BAGIC" | "FIBE";
    txn: string;
    policyRef: string;
    amount: number;
    paidAt: string;
  } | null>(null);
  const [celebrationKey, setCelebrationKey] = useState(() =>
    proposal.payment_status === "SUCCESS" ? 1 : 0
  );

  const headMember = proposal.members[0];
  const [fibeForm, setFibeForm] = useState({
    applicantType: "Self" as "Self" | "Other",
    selectedMemberId: "",
    name: headMember ? getBajajMemberFullName(headMember) : "",
    mobile: proposal.step1.mobile || "",
    nomineeName: headMember?.nominee_name || "",
    nomineeMobile: proposal.step1.mobile || "",
    employmentType: "salaried",
    monthlyIncome: headMember?.monthly_income || "",
    consentChecked: false,
  });
  const [fibeErrors, setFibeErrors] = useState<FieldErrors>({});

  useRegisterAutoFill({
    id: "bajaj-policy-step-8-fibe",
    label: "Bajaj Step 8 Fibe EMI",
    onFill: () => {
      setFibeForm((prev) => getBajajStep8FibeAutoFillValues(prev));
      setFibeErrors({});
      setFibeDrawerOpen(true);
      toast.success("Bajaj Step 8 Fibe EMI form auto-filled.");
    },
  });

  useEffect(() => {
    if (proposal.step7_payment) {
      setCachedPayment(proposal.step7_payment);
      return;
    }
    if (typeof window !== "undefined") {
      try {
        const raw = sessionStorage.getItem(
          `bajaj_payment_success_${proposal.policy_uuid}`
        );
        if (raw) {
          setCachedPayment(JSON.parse(raw));
        }
      } catch {
        // Ignore storage errors
      }
    }
  }, [proposal.policy_uuid, proposal.step7_payment]);

  const breakdown =
    proposal.step5_data ??
    extractPremiums(proposal.raw, {
      termYears: proposal.step3.pre_installment,
      sumInsured: proposal.members[0]?.sum_insured,
      subProductName: proposal.step3.sub_product_name,
    });

  const paymentUrl = cachedPayment?.paymentUrl || proposal.step7_payment?.paymentUrl || "";
  const quoteNo =
    cachedPayment?.quoteNo ||
    proposal.bajaj_qno ||
    proposal.step3.bajaj_qno ||
    breakdown.quotationNo ||
    "";
  const transactionId =
    cachedPayment?.transactionId || proposal.step7_payment?.transactionId || "";
  const payableAmount =
    cachedPayment?.amount || breakdown.finalPremium || 0;

  const verifyFreshness = useCallback(async (): Promise<{
    ok: boolean;
    freshPaymentUrl?: string;
  }> => {
    try {
      setIsCheckingFreshness(true);
      const fresh = await getBajajProposalById(proposal.policy_uuid);
      const expiry = checkQuoteExpiry(extractUpdatedAtFromPolicyPayload(fresh));
      if (expiry.isExpired) {
        setQuoteExpiredState(expiry);
        return { ok: false };
      }
      return {
        ok: true,
        freshPaymentUrl: fresh.step7_payment?.paymentUrl || undefined,
      };
    } catch {
      const fallbackExpiry = checkQuoteExpiry(
        extractUpdatedAtFromPolicyPayload(proposal)
      );
      if (fallbackExpiry.isExpired) {
        setQuoteExpiredState(fallbackExpiry);
        return { ok: false };
      }
      return { ok: true };
    } finally {
      setIsCheckingFreshness(false);
    }
  }, [proposal]);

  const saveStep8AndAdvance = useCallback(
    async (params: {
      paymentType: "BAGIC" | "FIBE";
      txn: string;
      policyRef: string;
      amount?: string | number;
    }) => {
      try {
        setIsConfirming(true);
        const numericAmt = Number(params.amount || payableAmount || 0);
        const amtInt = String(Math.round(numericAmt));
        await saveBajajProposalStep(proposal.policy_uuid, {
          step: "8",
          company_type: "BAJAJ",
          payment_type: params.paymentType,
          status: "SUCCESS",
          amt: amtInt,
          txn: params.txn || transactionId || quoteNo,
          referenceno: params.policyRef,
          quoteno: quoteNo,
          policy_number: params.policyRef,
          pPolicyRef: params.policyRef,
        });
        setConfirmedSuccess({
          paymentType: params.paymentType,
          txn: params.txn || transactionId || quoteNo,
          policyRef: params.policyRef || proposal.policy_number || "",
          amount: numericAmt,
          paidAt: new Date().toISOString(),
        });
        setCelebrationKey((k) => k + 1);
        toast.success("Payment verified and confirmed!");
        if (onRefreshProposal) {
          await onRefreshProposal();
        } else {
          await onPaymentConfirmed();
        }
      } catch (err: any) {
        toast.error(err?.message || "Failed to confirm payment.");
      } finally {
        setIsConfirming(false);
      }
    },
    [
      onPaymentConfirmed,
      onRefreshProposal,
      payableAmount,
      proposal.policy_number,
      proposal.policy_uuid,
      quoteNo,
      transactionId,
    ]
  );

  const handleVerifyPgStatus = useCallback(async () => {
    if (!quoteNo) {
      toast.error("Quotation number missing.");
      return;
    }
    try {
      setIsConfirming(true);
      const pgRes = await checkBajajPgStatus(quoteNo);
      if (pgRes.status === "SUCCESS") {
        await saveStep8AndAdvance({
          paymentType: "BAGIC",
          txn: pgRes.transactionId,
          policyRef: pgRes.pPolicyRef,
          amount: pgRes.amount || payableAmount,
        });
        return;
      }

      // Fallback: check GET /policy/:id
      const fresh = await getBajajProposalById(proposal.policy_uuid);
      if (fresh.payment_status === "SUCCESS" || fresh.policy_number) {
        await saveStep8AndAdvance({
          paymentType: "BAGIC",
          txn: transactionId || quoteNo,
          policyRef: fresh.policy_number || pgRes.pPolicyRef,
          amount: payableAmount,
        });
        return;
      }

      toast.info("Payment is still pending. Complete payment and check again.");
    } catch (err: any) {
      toast.error(err?.message || "Unable to verify payment status.");
    } finally {
      setIsConfirming(false);
    }
  }, [
    payableAmount,
    proposal.policy_uuid,
    quoteNo,
    saveStep8AndAdvance,
    transactionId,
  ]);

  const handleOpenBajajPg = async () => {
    const check = await verifyFreshness();
    if (!check.ok) return;

    const resolvedPaymentUrl = check.freshPaymentUrl || paymentUrl;
    if (!resolvedPaymentUrl) {
      toast.error("Payment gateway URL not generated. Please return to Step 7.");
      return;
    }

    const w = 960;
    const h = 720;
    const left = Math.max(0, Math.round((window.screen.width - w) / 2));
    const top = Math.max(0, Math.round((window.screen.height - h) / 2));
    const popup = window.open(
      resolvedPaymentUrl,
      "BajajPaymentChildWindow",
      `width=${w},height=${h},left=${left},top=${top},resizable=yes,scrollbars=yes`
    );

    if (!popup) {
      toast.error("Popup blocked! Please allow popups for this site.");
      return;
    }
    popupRef.current = popup;
    setIsPgPolling(true);
  };

  // Listen for postMessage & poll popup every 800ms
  useEffect(() => {
    if (!isPgPolling) return;

    const onMsg = (ev: MessageEvent) => {
      if (
        ev.data === "BAJAJ_PAYMENT_SUCCESS" ||
        ev.data?.type === "BAJAJ_PAYMENT_SUCCESS"
      ) {
        setIsPgPolling(false);
        if (popupRef.current && !popupRef.current.closed) {
          popupRef.current.close();
        }
        void handleVerifyPgStatus();
      }
    };
    window.addEventListener("message", onMsg);

    const interval = window.setInterval(() => {
      const p = popupRef.current;
      if (!p) return;
      try {
        const href = p.location?.href || "";
        if (
          href &&
          (href.toLowerCase().includes("paymentsuccess") ||
            (APP_ENV.bajaj.callbackDomain &&
              href.startsWith(APP_ENV.bajaj.callbackDomain)))
        ) {
          p.close();
          setIsPgPolling(false);
          void handleVerifyPgStatus();
          return;
        }
      } catch {
        // Cross-origin while on Bajaj PG domain
      }
      if (p.closed) {
        setIsPgPolling(false);
        void handleVerifyPgStatus();
      }
    }, 800);

    return () => {
      window.removeEventListener("message", onMsg);
      window.clearInterval(interval);
    };
  }, [isPgPolling, handleVerifyPgStatus]);

  const handleOpenFibeDrawer = async () => {
    const check = await verifyFreshness();
    if (!check.ok) return;
    setFibeDrawerOpen(true);
  };

  const handleSubmitFibe = async () => {
    const errs = validateBajajFibeModal(fibeForm);
    if (Object.keys(errs).length > 0) {
      setFibeErrors(errs);
      toast.error("Please fix the highlighted Fibe EMI fields.");
      return;
    }
    setFibeErrors({});

    // Pre-open popup synchronously to prevent popup blockers
    const w = 960;
    const h = 720;
    const left = Math.max(0, Math.round((window.screen.width - w) / 2));
    const top = Math.max(0, Math.round((window.screen.height - h) / 2));
    const popup = window.open(
      "",
      "BajajPaymentChildWindow",
      `width=${w},height=${h},left=${left},top=${top},resizable=yes,scrollbars=yes`
    );

    try {
      setFibeSubmitting(true);
      const selectedMem = proposal.members.find(
        (m) => m.id === fibeForm.selectedMemberId
      );
      const res = await saveBajajProposalStep(proposal.policy_uuid, {
        step: "8",
        policy_uuid: proposal.policy_uuid,
        payment_status: "FIBE",
        payment_type: "FIBE",
        company_type: "BAJAJ",
        applicant_type: fibeForm.applicantType,
        name: fibeForm.name.trim(),
        mobile: fibeForm.mobile.trim(),
        nominee_name: fibeForm.nomineeName.trim(),
        nominee_mobile: fibeForm.nomineeMobile.trim(),
        employment_type: fibeForm.employmentType,
        monthly_income: fibeForm.monthlyIncome.trim() || undefined,
        ...(fibeForm.applicantType === "Other" && selectedMem
          ? {
              client_member_uuid: selectedMem.uuid,
              member_id: selectedMem.id,
            }
          : {}),
      });

      const fibeUrl = extractFibeUrl(res);
      if (!fibeUrl) {
        popup?.close();
        toast.error("Fibe EMI payment link was not returned.");
        return;
      }

      if (popup) {
        popup.location.href = fibeUrl;
        popupRef.current = popup;
      } else {
        window.open(fibeUrl, "_blank", "noopener,noreferrer");
      }

      setFibeDrawerOpen(false);
      setFibeWaiting(true);
      toast.success("Fibe EMI portal opened. Verify status once completed.");
    } catch (err: any) {
      popup?.close();
      const msg = err?.message || "Failed to initiate Fibe EMI.";
      if (isQuoteExpiredGatewayError(msg)) {
        const fallbackExpiry = checkQuoteExpiry(
          extractUpdatedAtFromPolicyPayload(proposal)
        );
        setFibeDrawerOpen(false);
        setQuoteExpiredState({ ...fallbackExpiry, isExpired: true });
        return;
      }
      toast.error(msg);
    } finally {
      setFibeSubmitting(false);
    }
  };

  const handleVerifyFibeStatus = async () => {
    try {
      setIsConfirming(true);
      const res = await checkBajajFibeStatus(proposal.policy_uuid);
      if (res.status === "DISBURSED") {
        await saveStep8AndAdvance({
          paymentType: "FIBE",
          txn: res.loanId || transactionId || quoteNo,
          policyRef: res.loanId,
          amount: payableAmount,
        });
        return;
      }
      if (res.status === "FAILED") {
        toast.error("Fibe EMI loan was rejected or failed.");
        return;
      }
      toast.info("Fibe EMI disbursement is still pending.");
    } catch (err: any) {
      toast.error(err?.message || "Unable to verify Fibe EMI status.");
    } finally {
      setIsConfirming(false);
    }
  };

  const memberOptions = useMemo(
    () =>
      proposal.members.map((m) => ({
        label: `${getBajajMemberFullName(m)} (${m.relation})`,
        value: m.id,
      })),
    [proposal.members]
  );

  const raw = proposal.raw || {};
  const isPaid =
    proposal.payment_status === "SUCCESS" || Boolean(confirmedSuccess);
  const customerNameDisplay =
    `${proposal.step1.first_name || ""} ${proposal.step1.middle_name || ""} ${proposal.step1.last_name || ""}`
      .replace(/\s+/g, " ")
      .trim() ||
    String(raw.customer_name || "").trim() ||
    "—";
  const resolvedPaymentMode =
    confirmedSuccess?.paymentType ||
    String(raw.payment_type || (fibeWaiting ? "FIBE" : "BAGIC"));
  const resolvedAmount =
    confirmedSuccess?.amount ||
    Number(raw.payment_amount || raw.total_payable_premium || payableAmount || 0);
  const rawResolvedTxn = String(
    confirmedSuccess?.txn || raw.transaction_id || transactionId || quoteNo || ""
  ).trim();
  const resolvedTxn =
    rawResolvedTxn && !isValidUuid(rawResolvedTxn) ? rawResolvedTxn : "—";
  const rawResolvedPgRef = String(
    confirmedSuccess?.policyRef ||
      proposal.policy_number ||
      raw.pg_transaction_id ||
      raw.fibe_transaction_id ||
      ""
  ).trim();
  const resolvedPgRef =
    rawResolvedPgRef && !isValidUuid(rawResolvedPgRef) ? rawResolvedPgRef : "—";
  const resolvedPaidAt =
    confirmedSuccess?.paidAt ||
    String(raw.payment_date || proposal.updated_at || "");
  const rawDirectRm = String(
    (typeof raw.risk_manager === "string"
      ? raw.risk_manager
      : raw.risk_manager?.name) ||
      raw.risk_manager_name ||
      proposal.step1.risk_manager_name ||
      ""
  ).trim();
  const directRiskManager =
    rawDirectRm && !isValidUuid(rawDirectRm) ? rawDirectRm : "";
  const rmUuidForLookup = String(
    raw.risk_manager_uuid || proposal.step1.risk_manager_uuid || ""
  ).trim();
  const rmLookupQuery = useQuery({
    queryKey: ["leader", "risk-manager-detail", rmUuidForLookup],
    enabled: Boolean(!directRiskManager && rmUuidForLookup),
    staleTime: 10 * 60 * 1000,
    retry: false,
    queryFn: () => getRiskManagerNameByUuid(rmUuidForLookup),
  });
  const rawRmLookup = String(rmLookupQuery.data || "").trim();
  const resolvedRiskManager =
    directRiskManager ||
    (rawRmLookup && !isValidUuid(rawRmLookup) ? rawRmLookup : "") ||
    undefined;

  return (
    <div className="space-y-4 sm:space-y-5">
      <BrandLoaderOverlay
        open={isConfirming || isCheckingFreshness}
        text={
          isConfirming
            ? "Confirming Bajaj Payment..."
            : "Validating Quotation..."
        }
        subtext="Verifying payment status with Bajaj General"
      />
      {isPaid ? (
        <GcPayuSuccessCard
          brand="bajaj"
          celebrationKey={celebrationKey}
          receipt={{
            customerName: customerNameDisplay,
            amount: resolvedAmount,
            transactionId: resolvedTxn,
            gatewayId: resolvedPgRef,
            proposalNumber: proposal.bajaj_qno || proposal.proposal_number || quoteNo,
            paidAt: resolvedPaidAt,
            riskManager: resolvedRiskManager,
            statusLabel: "Success",
            pillText: confirmedSuccess
              ? "Payment verified & confirmed"
              : "Payment already done",
          }}
          headerActions={
            <>
              <div className="flex items-center gap-2">
                <GcPaymentGatewayBadge
                  paymentType={resolvedPaymentMode}
                  brand="bajaj"
                />
                <TagBadge tone="success">SUCCESS</TagBadge>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setProofOpen(true)}
                  className="h-8 gap-1.5 border-[#0277BD]/35 bg-[var(--surface)] text-xs font-bold text-[#0277BD] hover:bg-[#EAF3FA] dark:border-sky-700 dark:text-sky-300"
                >
                  <ReceiptText className="h-3.5 w-3.5" />
                  Payment Proof
                </Button>
                <div className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-[#0277BD]/20 bg-[var(--surface)] px-2 py-1 shadow-2xs dark:border-sky-800/50">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/icons/BAJAJ.jpeg"
                    alt="Bajaj General"
                    className="h-4 w-4 rounded object-contain"
                  />
                  <span className="text-[11px] font-bold text-[#01579B] dark:text-sky-300">
                    Bajaj General
                  </span>
                </div>
              </div>
            </>
          }
          footer={
            <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={onBack}
                className="w-full sm:w-auto gap-1.5 hover:border-[#0277BD]/40 hover:bg-[#EAF3FA]/60 hover:text-[#01579B]"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Preview
              </Button>

              <Button
                type="button"
                isLoading={isConfirming}
                onClick={() => void onPaymentConfirmed()}
                className="w-full sm:w-auto gap-2 bg-gradient-to-r from-[#0277BD] to-[#01579B] text-white hover:from-[#0266A4] hover:to-[#014C86] shadow-xs"
              >
                Next — View Policy Summary
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          }
        />
      ) : (
      <Card className="border-[#BFDBFE] border-t-4 border-t-[#0277BD] bg-[var(--surface)] shadow-2xs dark:border-sky-900/50">
        <CardHeader className="border-b border-[var(--border)] bg-gradient-to-r from-[#EAF3FA]/60 to-transparent px-4 py-3.5 sm:px-6 dark:from-sky-950/25">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-[#0277BD] dark:text-sky-300">
            <span className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAF3FA] border border-[#BFDBFE] text-[#0277BD] dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-300">
              <CreditCard className="h-4 w-4" />
            </span>
            Step 8 — Payment &amp; Policy Issuance
          </CardTitle>
        </CardHeader>

        <CardContent className="p-4 sm:p-6 space-y-6">
          {/* Amount Hero */}
          <div className="rounded-xl bg-gradient-to-br from-[#0277BD] via-[#0266A4] to-[#01579B] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-white shadow-xs">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-sky-100">
                Payable Premium Amount
              </p>
              <p className="mt-1 text-2xl sm:text-3xl font-black text-white tabular-nums">
                {formatCurrency(payableAmount, "INR", "en-IN", "₹0.00")}
              </p>
              <p className="text-xs text-sky-100 mt-0.5">
                Quotation No:{" "}
                <span className="font-mono font-semibold text-white">
                  {quoteNo || "—"}
                </span>
              </p>
            </div>

            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold text-white">
              <ShieldCheck className="h-4 w-4 text-[#FACC15]" />
              <span>Secured by Bajaj General Gateway</span>
            </div>
          </div>

          {/* Payment Options */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Option A: Bajaj Basic PG */}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 sm:p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-[#0277BD] to-[#01579B] text-white shadow-2xs">
                    <CreditCard className="h-4.5 w-4.5" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">
                      Bajaj Payment Gateway (BAGIC)
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)]">
                      UPI, Cards, NetBanking &amp; Wallets
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Button
                  type="button"
                  disabled={isCheckingFreshness || isConfirming}
                  onClick={() => void handleOpenBajajPg()}
                  className="w-full gap-2 bg-gradient-to-r from-[#0277BD] to-[#01579B] text-white hover:from-[#0266A4] hover:to-[#014C86] shadow-xs"
                >
                  {isPgPolling ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ExternalLink className="h-4 w-4" />
                  )}
                  Pay via Bajaj Gateway
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  disabled={isConfirming}
                  onClick={() => void handleVerifyPgStatus()}
                  className="w-full gap-1.5 border-[#BFDBFE] text-[#0277BD] hover:bg-[#EAF3FA] dark:border-sky-800/60 dark:text-sky-300"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Verify PG Payment Status
                </Button>
              </div>
            </div>

            {/* Option B: Fibe EMI */}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 sm:p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#173F5F] text-white">
                    <Landmark className="h-4.5 w-4.5" />
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">
                      Fibe EMI Financing
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Convert annual premium into monthly EMIs
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isCheckingFreshness || isConfirming}
                  onClick={() => void handleOpenFibeDrawer()}
                  className="w-full gap-2 border-[#0277BD] text-[#0277BD] hover:bg-[#EAF3FA] dark:border-sky-700 dark:text-sky-300"
                >
                  <Landmark className="h-4 w-4" />
                  Apply for Fibe EMI
                </Button>

                {fibeWaiting && (
                  <Button
                    type="button"
                    disabled={isConfirming}
                    onClick={() => void handleVerifyFibeStatus()}
                    className="w-full gap-1.5 bg-[#16845B] text-white hover:bg-[#126b49]"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Check Fibe Disbursement Status
                  </Button>
                )}
              </div>
            </div>
          </div>

          <div className="flex justify-start pt-3 border-t border-[var(--border)]">
            <Button
              type="button"
              variant="outline"
              onClick={onBack}
              className="gap-1.5"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Preview
            </Button>
          </div>
        </CardContent>
      </Card>
      )}

      <QuoteExpiredModal
        open={Boolean(quoteExpiredState)}
        onClose={() => setQuoteExpiredState(null)}
        onMoveToStep4={onGoToStep4}
        generatedDateLabel={quoteExpiredState?.generatedDateLabel || "—"}
        currentDateLabel={quoteExpiredState?.currentDateLabel || "—"}
        quoteNo={quoteNo}
        brandTheme="bajaj"
      />

      {/* Fibe EMI Right-to-Left Drawer */}
      <Drawer open={fibeDrawerOpen} onOpenChange={setFibeDrawerOpen}>
        <DrawerContent side="right" size="lg">
          <DrawerHeader>
            <DrawerTitle>Fibe EMI Application</DrawerTitle>
            <DrawerDescription>
              Submit proposer/applicant details to initiate Fibe EMI financing.
            </DrawerDescription>
          </DrawerHeader>

          <DrawerBody>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <FormFieldLabel required>Applicant Type</FormFieldLabel>
                <AppSelect
                  options={[
                    { label: "Self (Proposer)", value: "Self" },
                    { label: "Other Family Member", value: "Other" },
                  ]}
                  value={fibeForm.applicantType}
                  onChange={(val) =>
                    setFibeForm((p) => ({
                      ...p,
                      applicantType: val === "Other" ? "Other" : "Self",
                    }))
                  }
                  searchable={false}
                />
              </div>

              {fibeForm.applicantType === "Other" && (
                <div>
                  <FormFieldLabel required>Select Family Member</FormFieldLabel>
                  <AppSelect
                    options={memberOptions}
                    value={fibeForm.selectedMemberId}
                    onChange={(val) => {
                      const mem = proposal.members.find((m) => m.id === val);
                      setFibeForm((p) => ({
                        ...p,
                        selectedMemberId: val,
                        name: mem ? getBajajMemberFullName(mem) : p.name,
                        mobile: mem?.mobile_number || p.mobile,
                        nomineeName: mem?.nominee_name || p.nomineeName,
                      }));
                    }}
                    placeholder="Select Member"
                    searchable={false}
                    error={Boolean(fibeErrors.selectedMemberId)}
                  />
                  <FormFieldError message={fibeErrors.selectedMemberId} />
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <FormFieldLabel required>Applicant Name</FormFieldLabel>
                <Input
                  value={fibeForm.name}
                  onChange={(e) =>
                    setFibeForm((p) => ({ ...p, name: e.target.value }))
                  }
                  error={fibeErrors.name}
                />
                <FormFieldError message={fibeErrors.name} />
              </div>

              <div>
                <FormFieldLabel required>Applicant Mobile</FormFieldLabel>
                <MobileNumberInput
                  maxLength={10}
                  value={fibeForm.mobile}
                  onChange={(e) =>
                    setFibeForm((p) => ({
                      ...p,
                      mobile: e.target.value.replace(/\D/g, "").slice(0, 10),
                    }))
                  }
                  placeholder="10-digit mobile number"
                  error={fibeErrors.mobile}
                />
                <FormFieldError message={fibeErrors.mobile} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <FormFieldLabel required>Nominee Name</FormFieldLabel>
                <Input
                  value={fibeForm.nomineeName}
                  onChange={(e) =>
                    setFibeForm((p) => ({ ...p, nomineeName: e.target.value }))
                  }
                  error={fibeErrors.nomineeName}
                />
                <FormFieldError message={fibeErrors.nomineeName} />
              </div>

              <div>
                <FormFieldLabel required>Nominee Mobile</FormFieldLabel>
                <MobileNumberInput
                  maxLength={10}
                  value={fibeForm.nomineeMobile}
                  onChange={(e) =>
                    setFibeForm((p) => ({
                      ...p,
                      nomineeMobile: e.target.value
                        .replace(/\D/g, "")
                        .slice(0, 10),
                    }))
                  }
                  placeholder="10-digit mobile number"
                  error={fibeErrors.nomineeMobile}
                />
                <FormFieldError message={fibeErrors.nomineeMobile} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <FormFieldLabel required>Employment Type</FormFieldLabel>
                <AppSelect
                  options={BAJAJ_FIBE_EMPLOYMENT_OPTIONS}
                  value={fibeForm.employmentType}
                  onChange={(val) =>
                    setFibeForm((p) => ({ ...p, employmentType: val }))
                  }
                  searchable={false}
                  error={Boolean(fibeErrors.employmentType)}
                />
                <FormFieldError message={fibeErrors.employmentType} />
              </div>

              <div>
                <FormFieldLabel required={false}>
                  Monthly Income (₹)
                </FormFieldLabel>
                <Input
                  inputMode="numeric"
                  value={fibeForm.monthlyIncome}
                  onChange={(e) =>
                    setFibeForm((p) => ({
                      ...p,
                      monthlyIncome: e.target.value.replace(/\D/g, ""),
                    }))
                  }
                  placeholder="Min 15000 for Salaried"
                  error={fibeErrors.monthlyIncome}
                />
                <FormFieldError message={fibeErrors.monthlyIncome} />
              </div>
            </div>

            <label className="flex items-start gap-2.5 rounded-lg border border-[var(--border)] bg-[var(--background)] p-3 text-xs cursor-pointer">
              <Checkbox
                checked={fibeForm.consentChecked}
                onCheckedChange={(c) =>
                  setFibeForm((p) => ({ ...p, consentChecked: Boolean(c) }))
                }
              />
              <span className="text-[var(--text-secondary)]">
                I authorize ESPL / Fibe to process this EMI financing application for my Bajaj Health Insurance policy.
              </span>
            </label>
            <FormFieldError message={fibeErrors.consentChecked} />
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
              isLoading={fibeSubmitting}
              onClick={() => void handleSubmitFibe()}
              className="bg-gradient-to-r from-[#0277BD] to-[#01579B] text-white hover:from-[#0266A4] hover:to-[#014C86]"
            >
              Proceed to Fibe EMI
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>

      <GcPaymentProofModal
        open={proofOpen}
        onOpenChange={setProofOpen}
        brand="bajaj"
        bajajProposal={proposal}
        riskManagerName={resolvedRiskManager}
      />
    </div>
  );
}
