"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getRiskManagerNameByUuid } from "@/queries/policy/policy.queries";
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
  DrawerField,
  DrawerFooter,
  DrawerHeader,
  DrawerLabel,
  DrawerTitle,
} from "@/components/ui/drawer";
import { BrandLoaderOverlay } from "@/components/ui/dual-ring-loader";
import {
  FormFieldError,
  FormFieldLabel,
} from "@/components/ui/form-primitives";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import {
  buildFailureDetailsFromCallback,
  buildGcReceiptFromProposal,
  clearPayuCallbackQueryParams,
  formatMmSs,
  GcPayuHiddenForm,
  getRemainingSeconds,
  openGeneraliPaymentPopup,
  parsePayuCallbackParams,
  prepareAndValidatePayuPayload,
} from "@/components/policy/gc/gc-payu-hidden-form";
import { GcPayuFailedCard } from "@/components/policy/gc/gc-payu-failed-card";
import { GcPayuSuccessCard } from "@/components/policy/gc/gc-payu-success-card";
import { GC_DIRECT_PAYU_CTX_KEY } from "@/components/policy/gc/gc-payu-callback-bridge";
import {
  createEmptyFibeValues,
  EMPLOYMENT_TYPE_OPTIONS,
} from "@/components/policy/gc/gc-proposal.utils";
import {
  validateFibeApplication,
  type FieldErrors,
} from "@/components/policy/gc/gc-proposal.validation";
import {
  GcPaymentGatewayBadge,
  GcPaymentProofModal,
} from "@/components/policy/gc/steps/policy-details/gc-payment-proof-modal";
import {
  confirmGcPayuDirectPayment,
  fetchGcPaymentStatus,
  getGcProposalById,
  initiateGcPayuDirectCheckout,
  useGcFibeApplyMutation,
  useGcFibeStatusMutation,
  useGcPayuLinkMutation,
} from "@/queries/policy/gc-proposal.queries";
import { formatCurrency } from "@/lib/formatters/currency";
import { QuoteExpiredModal } from "@/components/policy/QuoteExpiredModal";
import {
  checkQuoteExpiry,
  extractUpdatedAtFromPolicyPayload,
  isQuoteExpiredGatewayError,
  type QuoteExpiryResult,
} from "@/helpers/quoteExpiryUtils";
import {
  getGcStep8FibeAutoFillValues,
  useRegisterAutoFill,
} from "@/helpers/auto-fill.helper";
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
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  Landmark,
  Link2,
  Lock,
  ReceiptText,
  RefreshCw,
  Share2,
} from "lucide-react";
import { toast } from "sonner";

interface Step8PaymentProps {
  proposal: GcProposalRecord;
  onPaymentSuccess: (receipt: GcPaymentReceipt) => void;
  onBack: () => void;
  onGoToStep4: () => void;
  onNext: () => void;
}

const APPLICANT_TYPE_OPTIONS = [
  { label: "Self (Proposer)", value: "SELF" },
  { label: "Other Insured Member", value: "OTHER" },
];

export function Step8Payment({
  proposal,
  onPaymentSuccess,
  onBack,
  onGoToStep4,
  onNext,
}: Step8PaymentProps) {
  const [selectedGateway, setSelectedGateway] = useState<"PAYU" | "FIBE">("PAYU");
  const [payuChoiceOpen, setPayuChoiceOpen] = useState(false);
  const [isCheckingQuoteExpiry, setIsCheckingQuoteExpiry] = useState(false);
  const [quoteExpiredState, setQuoteExpiredState] =
    useState<QuoteExpiryResult | null>(null);

  // Direct PayU Checkout state
  const [directPayInfo, setDirectPayInfo] = useState<GcPayuPayInfo | null>(null);
  const [directActionUrl, setDirectActionUrl] = useState<string | undefined>(
    undefined
  );
  const [pendingSubmitTarget, setPendingSubmitTarget] = useState<
    "generaliPayment" | "_self" | null
  >(null);
  const [directStatus, setDirectStatus] = useState<
    "idle" | "initiating" | "processing" | "confirming" | "failed"
  >("idle");
  const [failedDetails, setFailedDetails] =
    useState<GcPayuFailureDetails | null>(null);
  const [processingElapsedSec, setProcessingElapsedSec] = useState<number>(0);
  const [isRecoveringProcessing, setIsRecoveringProcessing] = useState(false);
  const payuPopupRef = useRef<Window | null>(null);
  const payuFormRef = useRef<HTMLFormElement | null>(null);
  const handledResponseRef = useRef(false);

  // Shareable Payment Link state
  const [linkState, setLinkState] = useState<GcPayuLinkState>(() => {
    const raw = proposal.raw || {};
    const rawLinkSt = String(raw.link_status || "").toUpperCase();
    const initialStatus: GcPayuLinkState["status"] =
      rawLinkSt === "CONSUMED"
        ? "CONSUMED"
        : rawLinkSt === "EXPIRED"
          ? "EXPIRED"
          : rawLinkSt === "ISSUED"
            ? "ISSUED"
            : "NOT_ISSUED";
    return {
      link_url: "",
      status: initialStatus,
      expires_at: raw.link_expires_at ? String(raw.link_expires_at) : undefined,
      consumed_at: raw.link_consumed_at ? String(raw.link_consumed_at) : undefined,
    };
  });
  const [linkExpirySeconds, setLinkExpirySeconds] = useState<number>(() =>
    getRemainingSeconds(proposal.raw?.link_expires_at)
  );
  const [globalWaitSeconds, setGlobalWaitSeconds] = useState<number>(0);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);

  // Modals & Drawers
  const [proofOpen, setProofOpen] = useState(false);
  const [fibeOpen, setFibeOpen] = useState(false);
  const [fibeValues, setFibeValues] = useState<GcFibeApplicationValues>(() => ({
    ...createEmptyFibeValues(),
    applicant_name: `${proposal.step1.first_name} ${proposal.step1.last_name}`.trim(),
    applicant_mobile: proposal.step1.mobile,
    nominee_name: proposal.members[0]?.nominees[0]?.nominee_name || "",
    nominee_mobile: proposal.step1.mobile,
  }));
  const [fibeErrors, setFibeErrors] = useState<FieldErrors>({});

  useRegisterAutoFill({
    id: "gc-policy-step-8-fibe",
    label: "GC Step 8 Fibe Application",
    onFill: () => {
      setSelectedGateway("FIBE");
      setFibeValues((prev) => getGcStep8FibeAutoFillValues(prev));
      setFibeErrors({});
      setFibeOpen(true);
      toast.success("GC Step 8 Fibe EMI form auto-filled.");
    },
  });

  const payuLinkMutation = useGcPayuLinkMutation();
  const fibeApplyMutation = useGcFibeApplyMutation(proposal.policy_uuid);
  const fibeStatusMutation = useGcFibeStatusMutation(proposal.policy_uuid);

  const isPaid =
    proposal.payment_status === "SUCCESS" && Boolean(proposal.payment_receipt);
  const wasPaidOnMountRef = useRef(isPaid);
  const [justPaid, setJustPaid] = useState(false);
  const [celebrationKey, setCelebrationKey] = useState(() => (isPaid ? 1 : 0));

  useEffect(() => {
    if (isPaid && !wasPaidOnMountRef.current) {
      wasPaidOnMountRef.current = true;
      setJustPaid(true);
      setCelebrationKey((k) => k + 1);
    }
  }, [isPaid]);

  const payableAmount =
    Number(
      proposal.premium_breakdown?.final_premium ||
        proposal.raw?.total_payable_premium ||
        proposal.raw?.basic_premium ||
        0
    ) || 0;

  const hasExpiresAt = Boolean(linkState.expires_at);
  const isLinkExpired =
    linkState.status === "EXPIRED" ||
    (hasExpiresAt && linkExpirySeconds <= 0 && linkState.status === "ISSUED");
  const isActiveNonExpiredLink = Boolean(
    linkState.status === "ISSUED" && linkState.expires_at && linkExpirySeconds > 0
  );
  const isSessionConsumed = Boolean(
    linkState.status === "CONSUMED" && !isPaid
  );
  const disableChoiceButtons =
    payuLinkMutation.isPending ||
    directStatus === "initiating" ||
    directStatus === "processing" ||
    directStatus === "confirming" ||
    isActiveNonExpiredLink ||
    isSessionConsumed;

  const proposalNumberDisplay =
    proposal.proposal_number ||
    String(proposal.raw?.proposal_id || "").trim() ||
    "—";
  const directRiskManagerDisplay = String(
    (typeof proposal.raw?.risk_manager === "string"
      ? proposal.raw.risk_manager
      : proposal.raw?.risk_manager?.name) ||
      proposal.raw?.risk_manager_name ||
      proposal.step1.rm_name ||
      ""
  ).trim();
  const rmUuidForLookup = String(
    proposal.raw?.risk_manager_uuid || proposal.step1.rm_uuid || ""
  ).trim();
  const rmLookupQuery = useQuery({
    queryKey: ["leader", "risk-manager-detail", rmUuidForLookup],
    enabled: Boolean(!directRiskManagerDisplay && rmUuidForLookup),
    staleTime: 10 * 60 * 1000,
    retry: false,
    queryFn: () => getRiskManagerNameByUuid(rmUuidForLookup),
  });
  const riskManagerDisplay =
    directRiskManagerDisplay || String(rmLookupQuery.data || "").trim();

  // Live 1s countdown for shareable link expiry & consumed session lock
  useEffect(() => {
    if (!linkState.expires_at || isPaid) {
      setLinkExpirySeconds(0);
      setGlobalWaitSeconds(0);
      return;
    }

    const updateTimers = () => {
      const rem = getRemainingSeconds(linkState.expires_at);
      if (linkState.status === "CONSUMED") {
        setGlobalWaitSeconds(rem);
        setLinkExpirySeconds(0);
      } else {
        setLinkExpirySeconds(rem);
        setGlobalWaitSeconds(0);
        if (rem <= 0 && linkState.status === "ISSUED") {
          setLinkState((prev) => ({ ...prev, status: "EXPIRED" }));
        }
      }
    };

    updateTimers();
    const interval = window.setInterval(updateTimers, 1000);
    return () => window.clearInterval(interval);
  }, [linkState.expires_at, linkState.status, isPaid]);

  // Submit hidden POST form into popup / _self only after React has flushed inputs into DOM
  useEffect(() => {
    if (!pendingSubmitTarget || !directPayInfo || !payuFormRef.current) return;
    const target = pendingSubmitTarget;
    const expectedTxn = directPayInfo.TransactionID;
    const expectedSum = directPayInfo.CheckSum;

    const rafId = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        const formEl = payuFormRef.current;
        if (!formEl) return;
        const txnInput = formEl.elements.namedItem(
          "TransactionID"
        ) as HTMLInputElement | null;
        const sumInput = formEl.elements.namedItem(
          "CheckSum"
        ) as HTMLInputElement | null;
        if (
          txnInput?.value !== expectedTxn ||
          sumInput?.value !== expectedSum
        ) {
          return;
        }
        formEl.target = target;
        formEl.submit();
        setPendingSubmitTarget(null);
      });
    });

    return () => window.cancelAnimationFrame(rafId);
  }, [pendingSubmitTarget, directPayInfo]);

  // Reset payment state & clear URL callback query params for Retry
  const handleResetForRetry = useCallback(() => {
    clearPayuCallbackQueryParams({ preserveStepParam: true });
    if (payuPopupRef.current && !payuPopupRef.current.closed) {
      payuPopupRef.current.close();
    }
    payuPopupRef.current = null;
    handledResponseRef.current = false;
    setDirectPayInfo(null);
    setDirectActionUrl(undefined);
    setPendingSubmitTarget(null);
    setFailedDetails(null);
    setProcessingElapsedSec(0);
    setDirectStatus("idle");
  }, []);

  // Shared confirmation handler after PayU returns Response === "success"
  const confirmDirectPayuSuccess = useCallback(async () => {
    if (handledResponseRef.current) return;
    handledResponseRef.current = true;

    if (payuPopupRef.current && !payuPopupRef.current.closed) {
      payuPopupRef.current.close();
    }
    payuPopupRef.current = null;

    setPayuChoiceOpen(false);
    setDirectStatus("confirming");
    setFailedDetails(null);

    try {
      const latestProposal = await confirmGcPayuDirectPayment(
        proposal.policy_uuid
      );
      if (latestProposal.payment_status === "SUCCESS") {
        clearPayuCallbackQueryParams({ preserveStepParam: true });
        const receipt = buildGcReceiptFromProposal(
          latestProposal,
          payableAmount
        );
        setDirectStatus("idle");
        setPayuChoiceOpen(false);
        onPaymentSuccess(receipt);
        toast.success("Payment verified and confirmed successfully!");
      } else {
        setPayuChoiceOpen(false);
        setDirectStatus("failed");
        setFailedDetails({
          responseStatus: "Unconfirmed",
          transactionId: directPayInfo?.TransactionID || "—",
          pgId: "—",
          proposalNumber: proposalNumberDisplay,
          amount: payableAmount,
          reason:
            "Payment is not marked SUCCESS in our database yet. Please verify with Check Payment Status or try again.",
          occurredAt: new Date().toLocaleString("en-IN"),
          riskManager: riskManagerDisplay || undefined,
        });
        toast.error("Payment confirmation could not be verified in database.");
      }
    } catch (err: any) {
      setPayuChoiceOpen(false);
      setDirectStatus("failed");
      setFailedDetails({
        responseStatus: "Verification Failed",
        transactionId: directPayInfo?.TransactionID || "—",
        pgId: "—",
        proposalNumber: proposalNumberDisplay,
        amount: payableAmount,
        reason:
          err?.message || "Failed to confirm PayU payment with server.",
        occurredAt: new Date().toLocaleString("en-IN"),
        riskManager: riskManagerDisplay || undefined,
      });
      toast.error(err?.message || "Failed to confirm PayU payment.");
    }
  }, [
    proposal.policy_uuid,
    payableAmount,
    onPaymentSuccess,
    directPayInfo?.TransactionID,
    proposalNumberDisplay,
    riskManagerDisplay,
  ]);

  const handleDirectPayuFailure = useCallback(
    (override?: Partial<GcPayuFailureDetails>) => {
      if (handledResponseRef.current) return;
      handledResponseRef.current = true;

      if (payuPopupRef.current && !payuPopupRef.current.closed) {
        payuPopupRef.current.close();
      }
      payuPopupRef.current = null;
      setPendingSubmitTarget(null);
      setPayuChoiceOpen(false);
      setDirectStatus("failed");

      const details: GcPayuFailureDetails = {
        responseStatus: override?.responseStatus || "Failed",
        transactionId:
          override?.transactionId || directPayInfo?.TransactionID || "—",
        pgId: override?.pgId || "—",
        wsPId: override?.wsPId,
        proposalNumber: override?.proposalNumber || proposalNumberDisplay,
        amount: override?.amount ?? payableAmount,
        reason:
          override?.reason ||
          "PayU payment was not completed or failed. Please try again.",
        occurredAt: override?.occurredAt || new Date().toLocaleString("en-IN"),
        riskManager: override?.riskManager || riskManagerDisplay || undefined,
      };
      setFailedDetails(details);
      toast.error(details.reason);
    },
    [
      directPayInfo?.TransactionID,
      proposalNumberDisplay,
      payableAmount,
      riskManagerDisplay,
    ]
  );

  // Detect PayU callback params when returning via _self or callback bridge URL
  useEffect(() => {
    if (isPaid || handledResponseRef.current || typeof window === "undefined") {
      return;
    }
    const urlParams = new URLSearchParams(window.location.search);
    const parsed = parsePayuCallbackParams(urlParams);
    if (!parsed.hasCallback) return;

    if (parsed.isSuccess) {
      void confirmDirectPayuSuccess();
    } else {
      handleDirectPayuFailure(
        buildFailureDetailsFromCallback(parsed, {
          proposalNumber: proposalNumberDisplay,
          amount: payableAmount,
          transactionId: parsed.tid || directPayInfo?.TransactionID,
          riskManager: riskManagerDisplay,
        })
      );
    }
  }, [
    isPaid,
    confirmDirectPayuSuccess,
    handleDirectPayuFailure,
    proposalNumberDisplay,
    payableAmount,
    directPayInfo?.TransactionID,
    riskManagerDisplay,
  ]);

  // Helper action when popup closes or is manually checked against live DB status
  const handleCancelAndCheckProcessing = useCallback(async (fromPopupClose = false) => {
    if (handledResponseRef.current) return;
    setPayuChoiceOpen(false);
    setDirectStatus("confirming");
    setIsRecoveringProcessing(true);
    try {
      if (payuPopupRef.current && !payuPopupRef.current.closed) {
        payuPopupRef.current.close();
      }
      payuPopupRef.current = null;
      setPendingSubmitTarget(null);

      let latestProposal = await getGcProposalById(proposal.policy_uuid);
      if (latestProposal.payment_status !== "SUCCESS") {
        latestProposal = await confirmGcPayuDirectPayment(
          proposal.policy_uuid
        ).catch(() => latestProposal);
      }

      if (latestProposal.payment_status === "SUCCESS") {
        handledResponseRef.current = true;
        clearPayuCallbackQueryParams({ preserveStepParam: true });
        const receipt = buildGcReceiptFromProposal(
          latestProposal,
          payableAmount
        );
        setDirectStatus("idle");
        setPayuChoiceOpen(false);
        onPaymentSuccess(receipt);
        toast.success("Payment verified and confirmed successfully!");
        return;
      }

      handleDirectPayuFailure({
        responseStatus: fromPopupClose
          ? "Window Closed"
          : "Cancelled / Unconfirmed",
        transactionId: directPayInfo?.TransactionID || "—",
        pgId: "—",
        proposalNumber: proposalNumberDisplay,
        amount: payableAmount,
        reason: fromPopupClose
          ? "Payment window was closed before completion was confirmed. Please try again or check payment status."
          : "Payment was not confirmed at the gateway. Please retry with a fresh Transaction ID.",
      });
    } catch (err: any) {
      handleDirectPayuFailure({
        responseStatus: "Unconfirmed",
        transactionId: directPayInfo?.TransactionID || "—",
        pgId: "—",
        proposalNumber: proposalNumberDisplay,
        amount: payableAmount,
        reason:
          err?.message ||
          "Unable to confirm payment status. Please retry checkout.",
      });
    } finally {
      setIsRecoveringProcessing(false);
    }
  }, [
    proposal.policy_uuid,
    payableAmount,
    onPaymentSuccess,
    handleDirectPayuFailure,
    directPayInfo?.TransactionID,
    proposalNumberDisplay,
  ]);

  // Track processing duration and provide timeout fallback if gateway stays stuck cross-origin
  useEffect(() => {
    if (directStatus !== "processing") {
      setProcessingElapsedSec(0);
      return;
    }

    const ticker = window.setInterval(() => {
      setProcessingElapsedSec((prev) => prev + 1);
    }, 1000);

    // Safety fallback after 3 minutes so user is never trapped on processing screen
    const timeoutId = window.setTimeout(() => {
      void handleCancelAndCheckProcessing();
    }, 180000);

    return () => {
      window.clearInterval(ticker);
      window.clearTimeout(timeoutId);
    };
  }, [directStatus, handleCancelAndCheckProcessing]);

  // 3-Channel listener while processing PayU popup: window message, BroadcastChannel, and 800ms href poll
  useEffect(() => {
    if (directStatus !== "processing") return;

    const processGatewayMessage = (payload: any) => {
      if (
        !payload ||
        typeof payload !== "object" ||
        payload.type !== "GC_POLICY_PAYU_RESPONSE"
      ) {
        return;
      }
      const parsed = parsePayuCallbackParams(payload as Record<string, unknown>);
      if (parsed.isSuccess) {
        void confirmDirectPayuSuccess();
      } else {
        handleDirectPayuFailure(
          buildFailureDetailsFromCallback(parsed, {
            proposalNumber: proposalNumberDisplay,
            amount: payableAmount,
            transactionId: parsed.tid || directPayInfo?.TransactionID,
            riskManager: riskManagerDisplay,
          })
        );
      }
    };

    const handleWindowMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      processGatewayMessage(event.data);
    };

    let bc: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      bc = new BroadcastChannel("gc_payment_channel");
      bc.onmessage = (event) => processGatewayMessage(event.data);
    }

    const pollTimer = window.setInterval(() => {
      const popup = payuPopupRef.current;
      if (!popup) return;

      if (popup.closed) {
        payuPopupRef.current = null;
        window.clearInterval(pollTimer);
        void handleCancelAndCheckProcessing(true);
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
              void confirmDirectPayuSuccess();
            } else {
              handleDirectPayuFailure(
                buildFailureDetailsFromCallback(parsed, {
                  proposalNumber: proposalNumberDisplay,
                  amount: payableAmount,
                  transactionId: parsed.tid || directPayInfo?.TransactionID,
                  riskManager: riskManagerDisplay,
                })
              );
            }
          }
        }
      } catch {
        // Cross-origin while user is on external PayU/FG domain
      }
    }, 800);

    window.addEventListener("message", handleWindowMessage);
    return () => {
      window.removeEventListener("message", handleWindowMessage);
      bc?.close();
      window.clearInterval(pollTimer);
    };
  }, [
    directStatus,
    confirmDirectPayuSuccess,
    handleCancelAndCheckProcessing,
    handleDirectPayuFailure,
    proposalNumberDisplay,
    payableAmount,
    directPayInfo?.TransactionID,
    riskManagerDisplay,
  ]);

  // Clean up PayU popup on unmount
  useEffect(() => {
    return () => {
      if (payuPopupRef.current && !payuPopupRef.current.closed) {
        payuPopupRef.current.close();
      }
      payuPopupRef.current = null;
    };
  }, []);

  // Sync policy details (used for 30s background sync and manual status check)
  const syncPolicyAndLinkStatus = useCallback(
    async (options: { notify?: boolean; includeLinkEndpoint?: boolean } = {}) => {
      setIsCheckingStatus(true);
      try {
        const [latestProposal, linkRes] = await Promise.all([
          getGcProposalById(proposal.policy_uuid),
          options.includeLinkEndpoint
            ? fetchGcPaymentStatus(proposal.policy_uuid).catch(() => null)
            : Promise.resolve(null),
        ]);

        const raw = latestProposal.raw || {};
        const rawLinkSt = String(
          linkRes?.link_state?.status || raw.link_status || ""
        ).toUpperCase();
        const expiresAt =
          linkRes?.link_state?.expires_at ||
          (raw.link_expires_at ? String(raw.link_expires_at) : undefined);

        if (latestProposal.payment_status === "SUCCESS" || linkRes?.status === "SUCCESS") {
          const receipt =
            linkRes?.receipt ||
            buildGcReceiptFromProposal(latestProposal, payableAmount);
          setPayuChoiceOpen(false);
          onPaymentSuccess(receipt);
          if (options.notify) {
            toast.success("Payment received successfully!");
          }
          return;
        }

        if (rawLinkSt === "CONSUMED") {
          setLinkState((prev) => ({
            ...prev,
            status: "CONSUMED",
            expires_at: expiresAt || prev.expires_at,
          }));
          if (options.notify) {
            toast.info("Customer payment session is currently in progress.");
          }
        } else if (rawLinkSt === "ISSUED") {
          const rem = getRemainingSeconds(expiresAt);
          setLinkState((prev) => ({
            ...prev,
            status: rem > 0 || !expiresAt ? "ISSUED" : "EXPIRED",
            expires_at: expiresAt || prev.expires_at,
          }));
          if (options.notify) {
            toast.info("Payment link is active and awaiting customer payment.");
          }
        } else if (rawLinkSt === "EXPIRED") {
          setLinkState((prev) => ({
            ...prev,
            status: "EXPIRED",
            expires_at: expiresAt || prev.expires_at,
          }));
          if (options.notify) {
            toast.warning("Payment link has expired. Please regenerate a new link.");
          }
        } else if (options.notify) {
          toast.info(
            "Payment is still pending. Please complete checkout in PayU."
          );
        }
      } catch (err: any) {
        if (options.notify) {
          toast.error(err?.message || "Unable to check PayU payment status.");
        }
      } finally {
        setIsCheckingStatus(false);
      }
    },
    [proposal.policy_uuid, payableAmount, onPaymentSuccess]
  );

  // Poll policy details every 30s while a shareable link is active or consumed
  useEffect(() => {
    if (
      isPaid ||
      (linkState.status !== "ISSUED" && linkState.status !== "CONSUMED")
    ) {
      return;
    }

    const interval = window.setInterval(() => {
      void syncPolicyAndLinkStatus({ notify: false, includeLinkEndpoint: false });
    }, 30000);

    return () => window.clearInterval(interval);
  }, [isPaid, linkState.status, syncPolicyAndLinkStatus]);

  const verifyGcQuoteFreshness = useCallback(async (): Promise<boolean> => {
    try {
      setIsCheckingQuoteExpiry(true);
      const fresh = await getGcProposalById(proposal.policy_uuid);
      const expiry = checkQuoteExpiry(extractUpdatedAtFromPolicyPayload(fresh));
      if (expiry.isExpired) {
        setQuoteExpiredState(expiry);
        return false;
      }
      return true;
    } catch {
      const fallbackExpiry = checkQuoteExpiry(
        extractUpdatedAtFromPolicyPayload(proposal)
      );
      if (fallbackExpiry.isExpired) {
        setQuoteExpiredState(fallbackExpiry);
        return false;
      }
      return true;
    } finally {
      setIsCheckingQuoteExpiry(false);
    }
  }, [proposal]);

  const handleSelectGateway = async (gateway: "PAYU" | "FIBE") => {
    if (isCheckingQuoteExpiry) return;
    if (gateway !== selectedGateway) {
      const isFresh = await verifyGcQuoteFreshness();
      if (!isFresh) return;
    }
    setSelectedGateway(gateway);
  };

  const handleOpenPayuChoice = async () => {
    if (isCheckingQuoteExpiry) return;
    const isFresh = await verifyGcQuoteFreshness();
    if (!isFresh) return;
    setSelectedGateway("PAYU");
    setPayuChoiceOpen(true);
  };

  const handleOpenFibeDrawer = async () => {
    if (isCheckingQuoteExpiry) return;
    const isFresh = await verifyGcQuoteFreshness();
    if (!isFresh) return;
    setSelectedGateway("FIBE");
    setFibeOpen(true);
  };

  // Option A: Direct PayU Checkout
  const handleDirectPayuCheckout = async () => {
    if (disableChoiceButtons || isCheckingQuoteExpiry) return;

    const isFresh = await verifyGcQuoteFreshness();
    if (!isFresh) {
      setPayuChoiceOpen(false);
      return;
    }

    handledResponseRef.current = false;
    setFailedDetails(null);

    // Pre-open centered 900x700 popup synchronously on click with connecting screen
    const { popup, blocked: popupBlocked } = openGeneraliPaymentPopup();
    payuPopupRef.current = popup;

    // Persist proposal context in case callback lands on root `/` or bridge route
    try {
      sessionStorage.setItem(
        GC_DIRECT_PAYU_CTX_KEY,
        JSON.stringify({
          policyUuid: proposal.policy_uuid,
          proposalNumber: proposalNumberDisplay,
          riskManager: riskManagerDisplay,
          amount: payableAmount,
        })
      );
    } catch {
      // Ignore storage errors
    }

    setDirectStatus("initiating");

    try {
      const {
        payInfo,
        fallbackUrl,
        serverMessage,
        responseKeys,
        infoKeys,
      } = await initiateGcPayuDirectCheckout(proposal.policy_uuid);

      // Share link payloads only contain paymentLink and do not carry CheckSum
      if (payInfo?.paymentLink) {
        if (payuPopupRef.current && !payuPopupRef.current.closed) {
          payuPopupRef.current.close();
        }
        payuPopupRef.current = null;
        setDirectStatus("idle");
        toast.info("Shareable payment link returned. Please use Share Payment Link.");
        return;
      }

      if (payInfo) {
        if (!payInfo.CheckSum && process.env.NODE_ENV !== "production") {
          console.warn("[Step 8 Direct PayU] Missing CheckSum in initiation response", {
            responseKeys,
            infoKeys,
            serverMessage,
          });
        }

        const validation = prepareAndValidatePayuPayload(payInfo, {
          mode: "direct",
          policyUuid: proposal.policy_uuid,
          overrideGatewayUrl: fallbackUrl,
        });

        if (!validation.ok || !validation.normalizedPayInfo) {
          if (payuPopupRef.current && !payuPopupRef.current.closed) {
            payuPopupRef.current.close();
          }
          payuPopupRef.current = null;
          setDirectPayInfo(null);
          setPendingSubmitTarget(null);
          setDirectStatus("idle");
          const isMeaningfulServerError = Boolean(
            serverMessage &&
              !/^(success|ok|created|policy created successfully|policy fetched successfully)$/i.test(
                serverMessage.trim()
              )
          );
          toast.error(
            isMeaningfulServerError && !payInfo.CheckSum
              ? serverMessage
              : validation.error ||
                  "CheckSum is missing from PayU initiation response."
          );
          return;
        }

        setDirectActionUrl(validation.gatewayUrl);
        setDirectPayInfo(validation.normalizedPayInfo);
        setDirectStatus("processing");
        setPayuChoiceOpen(false);
        setPendingSubmitTarget(popupBlocked ? "_self" : "generaliPayment");
        toast.info(
          popupBlocked
            ? "Redirecting to PayU payment gateway..."
            : "PayU checkout opened. Complete payment in the popup window."
        );
        return;
      }

      if (fallbackUrl) {
        if (!popupBlocked && popup) {
          popup.location.href = fallbackUrl;
          setDirectStatus("processing");
          setPayuChoiceOpen(false);
          toast.info("PayU checkout opened. Complete payment in the popup window.");
        } else {
          window.location.href = fallbackUrl;
        }
        return;
      }

      throw new Error("PayU gateway details were not returned.");
    } catch (err: any) {
      if (payuPopupRef.current && !payuPopupRef.current.closed) {
        payuPopupRef.current.close();
      }
      payuPopupRef.current = null;
      const errMsg = err?.message || "Unable to initiate PayU payment gateway.";
      if (isQuoteExpiredGatewayError(errMsg)) {
        const fallbackExpiry = checkQuoteExpiry(
          extractUpdatedAtFromPolicyPayload(proposal)
        );
        setDirectStatus("idle");
        setPayuChoiceOpen(false);
        setQuoteExpiredState({ ...fallbackExpiry, isExpired: true });
        return;
      }
      setDirectStatus("failed");
      setFailedDetails({
        responseStatus: "Initiation Error",
        transactionId: "—",
        pgId: "—",
        proposalNumber: proposalNumberDisplay,
        amount: payableAmount,
        reason: errMsg,
        occurredAt: new Date().toLocaleString("en-IN"),
        riskManager: riskManagerDisplay || undefined,
      });
      setPayuChoiceOpen(false);
      toast.error(errMsg);
    }
  };

  // Option B: Generate / Regenerate Shareable Payment Link
  const handleGenerateShareLink = async () => {
    const isFresh = await verifyGcQuoteFreshness();
    if (!isFresh) {
      setPayuChoiceOpen(false);
      return;
    }
    try {
      const nextLink = await payuLinkMutation.mutateAsync({
        policy_uuid: proposal.policy_uuid,
        amount: payableAmount,
        customer_name: `${proposal.step1.first_name} ${proposal.step1.last_name}`.trim(),
        email: proposal.step1.email,
        mobile: proposal.step1.mobile,
      });
      setLinkState(nextLink);
      setLinkExpirySeconds(getRemainingSeconds(nextLink.expires_at));
      toast.success("Shareable PayU payment link generated.");
    } catch (err: any) {
      const errMsg = err?.message || "Failed to generate shareable payment link.";
      if (isQuoteExpiredGatewayError(errMsg)) {
        const fallbackExpiry = checkQuoteExpiry(
          extractUpdatedAtFromPolicyPayload(proposal)
        );
        setPayuChoiceOpen(false);
        setQuoteExpiredState({ ...fallbackExpiry, isExpired: true });
        return;
      }
      toast.error(errMsg);
    }
  };

  const handleCopyLink = async () => {
    if (!linkState.link_url) return;
    try {
      await navigator.clipboard.writeText(linkState.link_url);
      setCopiedLink(true);
      toast.success("Payment link copied to clipboard.");
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      toast.error("Unable to copy payment link.");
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

  const updateFibeField = <K extends keyof GcFibeApplicationValues>(
    field: K,
    val: GcFibeApplicationValues[K]
  ) => {
    setFibeValues((prev) => ({ ...prev, [field]: val }));
    if (fibeErrors[field]) {
      setFibeErrors((prev) => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
  };

  const handleSubmitFibe = async () => {
    const errs = validateFibeApplication(fibeValues);
    if (Object.keys(errs).length > 0) {
      setFibeErrors(errs);
      toast.error("Please fix the highlighted Fibe EMI fields.");
      return;
    }

    try {
      await fibeApplyMutation.mutateAsync(fibeValues);
      toast.success("Fibe EMI application submitted!");
    } catch (err: any) {
      const errMsg = err?.message || "Failed to submit Fibe EMI application.";
      if (isQuoteExpiredGatewayError(errMsg)) {
        const fallbackExpiry = checkQuoteExpiry(
          extractUpdatedAtFromPolicyPayload(proposal)
        );
        setFibeOpen(false);
        setQuoteExpiredState({ ...fallbackExpiry, isExpired: true });
        return;
      }
      toast.error(errMsg);
    }
  };

  const handleCheckFibeStatus = async () => {
    try {
      const res = await fibeStatusMutation.mutateAsync();
      if ((res.status === "SUCCESS" || res.status === "DISBURSED") && res.receipt) {
        onPaymentSuccess(res.receipt);
        setFibeOpen(false);
        toast.success("Fibe EMI loan disbursed & payment confirmed!");
      } else if (res.status === "REJECTED") {
        toast.error(res.message || "Fibe loan rejected.");
      } else {
        toast.info(res.message || "Fibe verification is still pending.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to check Fibe status.");
    }
  };

  return (
    <div className="w-full space-y-4">
      <BrandLoaderOverlay
        open={
          isCheckingQuoteExpiry ||
          directStatus === "confirming" ||
          isRecoveringProcessing ||
          (isCheckingStatus && payuChoiceOpen)
        }
        text={
          isCheckingQuoteExpiry
            ? "Verifying Quotation Validity..."
            : isCheckingStatus
              ? "Checking PayU Payment Status..."
              : "Confirming PayU Payment..."
        }
        subtext="Verifying payment status with Generali Central"
      />

      {/* Hidden POST Form for Direct PayU Checkout */}
      <GcPayuHiddenForm
        ref={payuFormRef}
        payInfo={directPayInfo}
        actionUrl={directActionUrl}
      />

      {isPaid && proposal.payment_receipt ? (
        <GcPayuSuccessCard
          brand="gc"
          celebrationKey={celebrationKey}
          receipt={{
            customerName: proposal.payment_receipt.customer_name,
            amount: proposal.payment_receipt.amount || payableAmount,
            transactionId: proposal.payment_receipt.transaction_id,
            gatewayId: proposal.payment_receipt.gateway_id,
            proposalNumber: proposal.payment_receipt.proposal_number,
            paidAt: proposal.payment_receipt.paid_at,
            riskManager: riskManagerDisplay || undefined,
            statusLabel: "Success",
            pillText: justPaid
              ? "Payment verified & confirmed"
              : "Payment already done",
          }}
          headerActions={
            <>
              <div className="flex items-center gap-2">
                <GcPaymentGatewayBadge
                  paymentType={proposal.payment_receipt.payment_mode}
                />
                <TagBadge tone="success">SUCCESS</TagBadge>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setProofOpen(true)}
                  className="h-8 gap-1.5 border-[#C83E4D]/35 bg-[var(--surface)] text-xs font-bold text-[#C83E4D] hover:bg-[#FDF2F4] dark:border-rose-700 dark:text-rose-300"
                >
                  <ReceiptText className="h-3.5 w-3.5" />
                  Payment Proof
                </Button>
                <div className="hidden sm:inline-flex items-center rounded-lg border border-[#C83E4D]/20 bg-[var(--surface)] px-2 py-1 shadow-2xs dark:border-rose-800/50">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/icons/gc_logo.png"
                    alt="Generali Central"
                    className="h-4 w-auto object-contain"
                  />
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
                className="w-full sm:w-auto gap-1.5 hover:border-[#C83E4D]/40 hover:bg-[#FDF2F4]/50 hover:text-[#A32937]"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>

              <Button
                type="button"
                onClick={onNext}
                className="w-full sm:w-auto gap-2 bg-gradient-to-r from-[#A32937] to-[#C83E4D] text-white hover:from-[#8F212E] hover:to-[#B53240]"
              >
                Next
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          }
        />
      ) : (
        <Card className="overflow-hidden rounded-2xl border border-[var(--border)] border-t-4 border-t-[#C83E4D] bg-[var(--surface)] shadow-2xs">
          {/* Card Brand Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-[#C83E4D]/15 bg-[#FDF2F4]/45 px-4 py-3 sm:px-6 sm:py-3.5 dark:border-rose-900/40 dark:bg-rose-950/20">
            <div className="space-y-0.5">
              <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-[#A32937] dark:text-rose-300">
                Payment
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Select a payment gateway to proceed securely
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-[#C83E4D]/25 bg-[var(--surface)] px-3 py-1.5 text-xs font-extrabold text-[#A32937] shadow-2xs dark:border-rose-800/50 dark:text-rose-300 tabular-nums">
                <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  Payable:
                </span>
                <span>{formatCurrency(payableAmount, "INR", "en-IN")}</span>
              </div>

              <div className="inline-flex items-center rounded-xl border border-[#C83E4D]/20 bg-[var(--surface)] px-2.5 py-1.5 shadow-2xs dark:border-rose-800/50">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/icons/gc_logo.png"
                  alt="Generali Central"
                  className="h-5 w-auto object-contain"
                />
              </div>
            </div>
          </div>

          <CardContent className="px-4 py-6 sm:px-6 sm:py-8 2xl:py-10 space-y-6">
            {/* Compact Centered Inner Div Container for Gateway Options */}
            <div className="mx-auto my-1 sm:my-2 w-full max-w-3xl rounded-2xl border border-[var(--border-light)] bg-[var(--background)]/70 p-4 sm:p-6 space-y-4">
              {/* Two Selectable Gateway Cards (PayU & Fibe) */}
              <div
                role="radiogroup"
                aria-label="Payment Gateway"
                className="grid grid-cols-1 sm:grid-cols-2 gap-3.5"
              >
                {/* Card 1: PayU */}
                <div
                  role="radio"
                  tabIndex={0}
                  aria-checked={selectedGateway === "PAYU"}
                  onClick={() => void handleSelectGateway("PAYU")}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      void handleSelectGateway("PAYU");
                    }
                  }}
                  className={`group relative flex flex-col justify-between gap-3.5 rounded-xl border-2 p-4 sm:p-5 transition-all cursor-pointer select-none ${
                    selectedGateway === "PAYU"
                      ? "border-[#C83E4D] bg-[var(--surface)] shadow-sm ring-2 ring-[#C83E4D]/10 dark:border-rose-500/80"
                      : "border-[var(--border)] bg-[var(--surface)] hover:border-[#C83E4D]/45"
                  }`}
                >
                  {isActiveNonExpiredLink && (
                    <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-md border border-[#C83E4D]/25 bg-[#FDF2F4] px-2 py-0.5 text-[10px] font-bold text-[#A32937] tabular-nums dark:border-rose-800/50 dark:bg-rose-950/40 dark:text-rose-300">
                      <Clock className="h-2.5 w-2.5" />
                      Link active — {formatMmSs(linkExpirySeconds)}
                    </span>
                  )}

                  <div className="flex flex-col items-center justify-center gap-2 pt-2">
                    {/* Centered PayU Logo */}
                    <svg
                      viewBox="0 0 164 60"
                      className="h-11 sm:h-12 w-auto"
                      aria-label="PayU"
                    >
                      <text
                        x="14"
                        y="42"
                        fontFamily="Inter, system-ui, sans-serif"
                        fontSize="36"
                        fontWeight="600"
                        letterSpacing="-1.5"
                        className="fill-[var(--text-primary)]"
                      >
                        pay
                      </text>
                      <path
                        d="M84 14 L138 9 L133 49 L84 45 Z"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3.8"
                        strokeLinejoin="round"
                        className="text-[var(--text-primary)]"
                      />
                      <text
                        x="98"
                        y="40"
                        fontFamily="Inter, system-ui, sans-serif"
                        fontSize="32"
                        fontWeight="800"
                        fill="#C83E4D"
                      >
                        u
                      </text>
                    </svg>

                    {/* Radio Label */}
                    <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold">
                      <span
                        className={`flex h-4 w-4 items-center justify-center rounded-full border-2 transition-colors ${
                          selectedGateway === "PAYU"
                            ? "border-[#C83E4D]"
                            : "border-[var(--input-border)] group-hover:border-[#C83E4D]/60"
                        }`}
                      >
                        {selectedGateway === "PAYU" && (
                          <span className="h-2 w-2 rounded-full bg-[#C83E4D]" />
                        )}
                      </span>
                      <span
                        className={
                          selectedGateway === "PAYU"
                            ? "text-[#C83E4D] dark:text-rose-300"
                            : "text-[var(--text-secondary)]"
                        }
                      >
                        PayU
                      </span>
                    </div>
                  </div>

                  {/* Pay with PayU Button inside PayU Box */}
                  <div
                    className="pt-3 border-t border-[var(--border-light)]"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Button
                      type="button"
                      size="sm"
                      disabled={isCheckingQuoteExpiry}
                      onClick={() => void handleOpenPayuChoice()}
                      className="w-full h-9 gap-1.5 bg-gradient-to-r from-[#A32937] to-[#C83E4D] text-xs font-bold text-white hover:from-[#8F212E] hover:to-[#B53240]"
                    >
                      <CreditCard className="h-3.5 w-3.5 shrink-0" />
                      Pay with PayU
                    </Button>
                  </div>
                </div>

                {/* Card 2: Fibe */}
                <div
                  role="radio"
                  tabIndex={0}
                  aria-checked={selectedGateway === "FIBE"}
                  onClick={() => void handleSelectGateway("FIBE")}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      void handleSelectGateway("FIBE");
                    }
                  }}
                  className={`group relative flex flex-col justify-between gap-3.5 rounded-xl border-2 p-4 sm:p-5 transition-all cursor-pointer select-none ${
                    selectedGateway === "FIBE"
                      ? "border-[#C83E4D] bg-[var(--surface)] shadow-sm ring-2 ring-[#C83E4D]/10 dark:border-rose-500/80"
                      : "border-[var(--border)] bg-[var(--surface)] hover:border-[#C83E4D]/45"
                  }`}
                >
                  {/* Top-Right EMI AVAILABLE Badge */}
                  <span className="absolute right-3 top-3 rounded-md bg-gradient-to-r from-[#A32937] to-[#C83E4D] px-2 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wider text-white shadow-2xs">
                    EMI AVAILABLE
                  </span>

                  <div className="flex flex-col items-center justify-center gap-1.5 pt-2">
                    {/* Centered Fibe Logo */}
                    <svg
                      viewBox="0 0 160 72"
                      className="h-11 sm:h-12 w-auto"
                      aria-label="Fibe"
                    >
                      <circle cx="42" cy="14" r="3" fill="#C83E4D" />
                      <circle cx="52" cy="21" r="3.8" fill="#14B8A6" />
                      <circle cx="39" cy="25" r="4.2" fill="#F59E0B" />
                      <text
                        x="28"
                        y="59"
                        fontFamily="Poppins, Inter, system-ui, sans-serif"
                        fontSize="38"
                        fontWeight="800"
                        letterSpacing="-1.5"
                        className="fill-[var(--text-primary)]"
                      >
                        fibe
                      </text>
                      <text
                        x="120"
                        y="39"
                        fontFamily="Inter, system-ui, sans-serif"
                        fontSize="8.5"
                        fontWeight="700"
                        className="fill-[var(--text-muted)]"
                      >
                        TM
                      </text>
                    </svg>

                    {/* Radio Label */}
                    <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold">
                      <span
                        className={`flex h-4 w-4 items-center justify-center rounded-full border-2 transition-colors ${
                          selectedGateway === "FIBE"
                            ? "border-[#C83E4D]"
                            : "border-[var(--input-border)] group-hover:border-[#C83E4D]/60"
                        }`}
                      >
                        {selectedGateway === "FIBE" && (
                          <span className="h-2 w-2 rounded-full bg-[#C83E4D]" />
                        )}
                      </span>
                      <span
                        className={
                          selectedGateway === "FIBE"
                            ? "text-[#C83E4D] dark:text-rose-300"
                            : "text-[var(--text-secondary)]"
                        }
                      >
                        Fibe
                      </span>
                    </div>
                  </div>

                  {/* Fibe Action Button inside Fibe Box */}
                  <div
                    className="pt-3 border-t border-[var(--border-light)]"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Button
                      type="button"
                      size="sm"
                      disabled={isCheckingQuoteExpiry}
                      variant={selectedGateway === "FIBE" ? "default" : "outline"}
                      onClick={() => void handleOpenFibeDrawer()}
                      className={
                        selectedGateway === "FIBE"
                          ? "w-full h-9 gap-1.5 bg-gradient-to-r from-[#A32937] to-[#C83E4D] text-xs font-bold text-white hover:from-[#8F212E] hover:to-[#B53240]"
                          : "w-full h-9 gap-1.5 border-[#C83E4D]/30 bg-[var(--surface)] text-xs font-semibold text-[#A32937] hover:bg-[#FDF2F4] dark:border-rose-800/50 dark:text-rose-300"
                      }
                    >
                      <Landmark className="h-3.5 w-3.5 shrink-0" />
                      Apply Fibe EMI
                    </Button>
                  </div>
                </div>
              </div>

              {/* Active Shareable Link Banner (if generated & modal closed) */}
              {linkState.link_url && !payuChoiceOpen && (
                <div className="rounded-xl border border-[#C83E4D]/25 bg-[var(--surface)] p-3.5 space-y-2.5 dark:border-rose-800/50">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <TagBadge
                      tone={
                        isSessionConsumed
                          ? "warning"
                          : isLinkExpired
                            ? "error"
                            : "teal"
                      }
                      dot
                    >
                      {isSessionConsumed
                        ? `Session Locked (${formatMmSs(globalWaitSeconds)})`
                        : isLinkExpired
                          ? "Link Expired"
                          : `Link Active — ${formatMmSs(linkExpirySeconds)}`}
                    </TagBadge>
                    <button
                      type="button"
                      onClick={() => setPayuChoiceOpen(true)}
                      className="text-[11px] font-bold text-[#C83E4D] hover:underline cursor-pointer"
                    >
                      Manage Link
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      readOnly
                      value={linkState.link_url}
                      className="h-9 min-w-0 flex-1 font-mono text-xs bg-[var(--background)]"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => void handleCopyLink()}
                      className="gap-1 shrink-0"
                    >
                      {copiedLink ? (
                        <Check className="h-3.5 w-3.5 text-[var(--success)]" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      {copiedLink ? "Copied" : "Copy"}
                    </Button>
                  </div>
                </div>
              )}

              {/* Direct Checkout Processing Card with Stuck-Popup Escape Actions */}
              {directStatus === "processing" && (
                <div className="rounded-xl border border-amber-300 bg-amber-50/90 p-4 space-y-3 dark:border-amber-800/60 dark:bg-amber-950/35">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-amber-900 dark:text-amber-200">
                      <RefreshCw className="h-4 w-4 animate-spin shrink-0 text-[#C83E4D]" />
                      <span>Processing PayU Payment...</span>
                    </div>
                    <span className="font-mono text-[11px] font-semibold text-amber-800 dark:text-amber-300 tabular-nums">
                      Elapsed: {formatMmSs(processingElapsedSec)}
                    </span>
                  </div>
                  <p className="text-xs text-amber-800 dark:text-amber-300">
                    {processingElapsedSec >= 30
                      ? "If the gateway popup appears stuck on a cross-origin error page or completed without closing, use Close Payment Window & Retry or Cancel & Check Status below."
                      : "Complete your transaction in the PayU popup window. Do not close this tab while payment is being processed."}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      isLoading={isRecoveringProcessing}
                      onClick={() => void handleCancelAndCheckProcessing()}
                      className="gap-1.5 border-[#C83E4D]/40 bg-[var(--surface)] text-xs font-bold text-[#A32937] hover:bg-[#FDF2F4]"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Cancel &amp; Check Status
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      disabled={isRecoveringProcessing}
                      onClick={handleResetForRetry}
                      className="gap-1.5 bg-[#C83E4D] hover:bg-[#A32937] text-white text-xs font-bold"
                    >
                      Close Payment Window &amp; Retry
                    </Button>
                  </div>
                </div>
              )}

              {/* Direct Checkout Failed Card (screen === "failed") */}
              {directStatus === "failed" && failedDetails && (
                <GcPayuFailedCard
                  details={failedDetails}
                  onRetry={handleResetForRetry}
                  retryLabel="Try Again"
                  compact
                />
              )}

              {/* Check Payment Status Button */}
              <Button
                type="button"
                variant="outline"
                isLoading={
                  selectedGateway === "PAYU"
                    ? isCheckingStatus
                    : fibeStatusMutation.isPending
                }
                onClick={() =>
                  void (selectedGateway === "PAYU"
                    ? syncPolicyAndLinkStatus({
                        notify: true,
                        includeLinkEndpoint: true,
                      })
                    : handleCheckFibeStatus())
                }
                className="w-full h-11 rounded-xl border border-[#C83E4D] bg-[var(--surface)] text-xs sm:text-sm font-bold text-[#C83E4D] hover:bg-[#FDF2F4] hover:text-[#A32937] dark:border-rose-500/80 dark:text-rose-300 dark:hover:bg-rose-950/30 gap-2"
              >
                <RefreshCw className="h-4 w-4" />
                {selectedGateway === "PAYU"
                  ? "Check Payment Status (PayU only)"
                  : "Check Payment Status (Fibe EMI)"}
              </Button>
            </div>

            {/* Navigation Bar inside Card */}
            <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5 pt-5 border-t border-[var(--border-light)]">
              <Button
                type="button"
                variant="outline"
                onClick={onBack}
                className="w-full sm:w-auto gap-1.5 hover:border-[#C83E4D]/40 hover:bg-[#FDF2F4]/50 hover:text-[#A32937]"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Preview
              </Button>

              <Button
                type="button"
                disabled={!isPaid}
                onClick={onNext}
                className="w-full sm:w-auto gap-2 bg-gradient-to-r from-[#A32937] to-[#C83E4D] text-white hover:from-[#8F212E] hover:to-[#B53240]"
              >
                Continue to Policy Issuance
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* PayU Choice & Shareable Link Modal */}
      <Dialog open={payuChoiceOpen} onOpenChange={setPayuChoiceOpen}>
        <DialogContent className="w-[calc(100vw-1rem)] sm:w-full max-w-lg p-0 overflow-hidden rounded-2xl [&>button:last-child]:top-3.5 [&>button:last-child]:right-3.5 [&>button:last-child]:rounded-lg [&>button:last-child]:p-1.5 [&>button:last-child]:text-white/90 [&>button:last-child]:hover:bg-white/15 [&>button:last-child]:hover:text-white">
          <DialogHeader className="bg-gradient-to-r from-[#A32937] to-[#C83E4D] px-5 py-4 pr-12 text-white">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white">
                <CreditCard className="h-5 w-5" />
              </span>
              <div className="min-w-0 text-left">
                <DialogTitle className="text-base font-bold text-white">
                  Pay with PayU
                </DialogTitle>
                <DialogDescription className="text-xs text-white/85 mt-0.5">
                  Payable Amount:{" "}
                  <span className="font-bold text-white tabular-nums">
                    {formatCurrency(payableAmount, "INR", "en-IN")}
                  </span>
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="p-5 space-y-4">
            {/* Active Link Countdown Banner when buttons are locked */}
            {isActiveNonExpiredLink && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-[#C83E4D]/25 bg-[#FDF2F4] px-3.5 py-2.5 text-xs font-bold text-[#A32937] dark:border-rose-800/50 dark:bg-rose-950/35 dark:text-rose-300">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-[#C83E4D]" />
                  Link active — {formatMmSs(linkExpirySeconds)}
                </span>
                <span className="text-[11px] font-medium opacity-85">
                  Awaiting customer payment
                </span>
              </div>
            )}

            {/* Consumed Session Lock Banner */}
            {isSessionConsumed && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/35 dark:text-amber-300">
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="h-4 w-4 shrink-0" />
                  Customer PayU session in progress
                </span>
                {globalWaitSeconds > 0 && (
                  <span className="font-mono tabular-nums">
                    {formatMmSs(globalWaitSeconds)}
                  </span>
                )}
              </div>
            )}

            {/* Two Choice Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Button
                type="button"
                disabled={disableChoiceButtons}
                isLoading={directStatus === "initiating"}
                onClick={() => void handleDirectPayuCheckout()}
                className="h-11 gap-2 bg-gradient-to-r from-[#A32937] to-[#C83E4D] text-xs sm:text-sm font-bold text-white hover:from-[#8F212E] hover:to-[#B53240]"
              >
                <ExternalLink className="h-4 w-4 shrink-0" />
                {isActiveNonExpiredLink
                  ? `Link active — ${formatMmSs(linkExpirySeconds)}`
                  : "Pay with PayU"}
              </Button>

              <Button
                type="button"
                variant="outline"
                disabled={disableChoiceButtons}
                isLoading={payuLinkMutation.isPending}
                onClick={() => void handleGenerateShareLink()}
                className="h-11 gap-2 border-[#C83E4D]/35 text-xs sm:text-sm font-bold text-[#A32937] hover:bg-[#FDF2F4] dark:border-rose-800/50 dark:text-rose-300"
              >
                <Share2 className="h-4 w-4 shrink-0" />
                {isActiveNonExpiredLink
                  ? `Link active — ${formatMmSs(linkExpirySeconds)}`
                  : "Share Payment Link"}
              </Button>
            </div>

            {/* Direct PayU Processing Helper Inside Modal */}
            {directStatus === "processing" && (
              <div className="rounded-xl border border-amber-300 bg-amber-50/90 px-3.5 py-3 space-y-2 dark:border-amber-800/60 dark:bg-amber-950/35">
                <div className="flex items-center justify-between gap-2 text-xs font-bold text-amber-900 dark:text-amber-200">
                  <span className="inline-flex items-center gap-1.5">
                    <RefreshCw className="h-3.5 w-3.5 animate-spin text-[#C83E4D]" />
                    Processing payment in popup...
                  </span>
                  <span className="font-mono tabular-nums">
                    {formatMmSs(processingElapsedSec)}
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    isLoading={isRecoveringProcessing}
                    onClick={() => void handleCancelAndCheckProcessing()}
                    className="h-8 text-[11px] font-bold border-[#C83E4D]/35 text-[#A32937]"
                  >
                    Cancel &amp; Check Status
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    disabled={isRecoveringProcessing}
                    onClick={handleResetForRetry}
                    className="h-8 text-[11px] font-bold bg-[#C83E4D] hover:bg-[#A32937] text-white"
                  >
                    Close Payment Window &amp; Retry
                  </Button>
                </div>
              </div>
            )}

            {/* Active Shareable Link Details inside Modal */}
            {linkState.link_url && !isLinkExpired && (
              <div className="rounded-xl border border-[#C83E4D]/25 bg-[#FDF2F4]/45 p-4 space-y-3 dark:border-rose-800/50 dark:bg-rose-950/20">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#A32937] dark:text-rose-300">
                    <Link2 className="h-3.5 w-3.5" />
                    Shareable Customer Link
                  </span>
                  {linkState.expires_at && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface)] border border-[#C83E4D]/25 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#C83E4D] tabular-nums">
                      <Clock className="h-3 w-3" />
                      {formatMmSs(
                        isSessionConsumed ? globalWaitSeconds : linkExpirySeconds
                      )}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Input
                    readOnly
                    value={linkState.link_url}
                    className="h-9 min-w-0 flex-1 font-mono text-xs bg-[var(--surface)]"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => void handleCopyLink()}
                    className="gap-1.5 shrink-0"
                  >
                    {copiedLink ? (
                      <Check className="h-3.5 w-3.5 text-[var(--success)]" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    {copiedLink ? "Copied" : "Copy"}
                  </Button>
                </div>
              </div>
            )}

            {/* Expired Link State */}
            {isLinkExpired && (
              <div className="rounded-xl border border-rose-300 bg-rose-50/80 p-4 space-y-3 text-center dark:border-rose-800/60 dark:bg-rose-950/35">
                <p className="text-xs font-bold text-[#9F2432] dark:text-rose-300">
                  This link is expired. Please generate a new link
                </p>
                <Button
                  type="button"
                  size="sm"
                  isLoading={payuLinkMutation.isPending}
                  onClick={() => void handleGenerateShareLink()}
                  className="gap-1.5 bg-gradient-to-r from-[#A32937] to-[#C83E4D] text-white hover:from-[#8F212E] hover:to-[#B53240]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Re Generate new link
                </Button>
              </div>
            )}

            {/* Modal Footer: Check Payment Status */}
            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-light)]">
              <Button
                type="button"
                variant="outline"
                size="sm"
                isLoading={isCheckingStatus}
                onClick={() =>
                  void syncPolicyAndLinkStatus({
                    notify: true,
                    includeLinkEndpoint: true,
                  })
                }
                className="gap-1.5 border-[#C83E4D]/35 text-[#A32937] hover:bg-[#FDF2F4]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Check Payment Status
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setPayuChoiceOpen(false)}
              >
                Close
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Fibe EMI Drawer */}
      <Drawer open={fibeOpen} onOpenChange={setFibeOpen}>
        <DrawerContent side="right" size="lg">
          <DrawerHeader>
            <DrawerTitle>Fibe EMI Application</DrawerTitle>
            <DrawerDescription>
              Submit applicant and employment details for Fibe EMI loan approval.
            </DrawerDescription>
          </DrawerHeader>

          <DrawerBody>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <DrawerField>
                <DrawerLabel required>Applicant Type</DrawerLabel>
                <AppSelect
                  options={APPLICANT_TYPE_OPTIONS}
                  value={fibeValues.applicant_type}
                  onChange={(val) =>
                    updateFibeField(
                      "applicant_type",
                      val === "OTHER" ? "OTHER" : "SELF"
                    )
                  }
                  searchable={false}
                />
              </DrawerField>

              {fibeValues.applicant_type === "OTHER" && (
                <DrawerField>
                  <FormFieldLabel required>Select Member</FormFieldLabel>
                  <AppSelect
                    options={memberSelectOptions}
                    value={fibeValues.member_id}
                    onChange={(val) => updateFibeField("member_id", val)}
                    placeholder="Choose member"
                    searchable={false}
                    error={Boolean(fibeErrors.member_id)}
                  />
                  <FormFieldError message={fibeErrors.member_id} />
                </DrawerField>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <DrawerField>
                <FormFieldLabel required>Applicant Name</FormFieldLabel>
                <Input
                  value={fibeValues.applicant_name}
                  onChange={(e) =>
                    updateFibeField("applicant_name", e.target.value.toUpperCase())
                  }
                  error={fibeErrors.applicant_name}
                />
                <FormFieldError message={fibeErrors.applicant_name} />
              </DrawerField>

              <DrawerField>
                <FormFieldLabel required>Applicant Mobile</FormFieldLabel>
                <MobileNumberInput
                  maxLength={10}
                  value={fibeValues.applicant_mobile}
                  onChange={(e) =>
                    updateFibeField(
                      "applicant_mobile",
                      e.target.value.replace(/\D/g, "").slice(0, 10)
                    )
                  }
                  placeholder="10-digit mobile number"
                  error={fibeErrors.applicant_mobile}
                />
                <FormFieldError message={fibeErrors.applicant_mobile} />
              </DrawerField>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <DrawerField>
                <FormFieldLabel required>Nominee Name</FormFieldLabel>
                <Input
                  value={fibeValues.nominee_name}
                  onChange={(e) =>
                    updateFibeField("nominee_name", e.target.value.toUpperCase())
                  }
                  error={fibeErrors.nominee_name}
                />
                <FormFieldError message={fibeErrors.nominee_name} />
              </DrawerField>

              <DrawerField>
                <FormFieldLabel required>Nominee Mobile</FormFieldLabel>
                <MobileNumberInput
                  maxLength={10}
                  value={fibeValues.nominee_mobile}
                  onChange={(e) =>
                    updateFibeField(
                      "nominee_mobile",
                      e.target.value.replace(/\D/g, "").slice(0, 10)
                    )
                  }
                  placeholder="10-digit mobile number"
                  error={fibeErrors.nominee_mobile}
                />
                <FormFieldError message={fibeErrors.nominee_mobile} />
              </DrawerField>
            </div>

            <DrawerField>
              <FormFieldLabel required>Employment Type</FormFieldLabel>
              <AppSelect
                options={EMPLOYMENT_TYPE_OPTIONS}
                value={fibeValues.employment_type}
                onChange={(val) =>
                  updateFibeField(
                    "employment_type",
                    val as GcFibeApplicationValues["employment_type"]
                  )
                }
                placeholder="Select Employment Type"
                searchable={false}
                error={Boolean(fibeErrors.employment_type)}
              />
              <FormFieldError message={fibeErrors.employment_type} />
            </DrawerField>

            {fibeValues.employment_type === "SALARIED" && (
              <div className="space-y-4 pt-2 border-t border-[var(--border-light)]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <DrawerField>
                    <DrawerLabel>Employer Name</DrawerLabel>
                    <Input
                      value={fibeValues.employer_name}
                      onChange={(e) =>
                        updateFibeField("employer_name", e.target.value.toUpperCase())
                      }
                    />
                  </DrawerField>

                  <DrawerField>
                    <DrawerLabel>Designation</DrawerLabel>
                    <Input
                      value={fibeValues.designation}
                      onChange={(e) =>
                        updateFibeField("designation", e.target.value.toUpperCase())
                      }
                    />
                  </DrawerField>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <DrawerField>
                    <DrawerLabel>Experience (Years)</DrawerLabel>
                    <Input
                      inputMode="decimal"
                      value={fibeValues.work_experience_years}
                      onChange={(e) =>
                        updateFibeField(
                          "work_experience_years",
                          e.target.value.replace(/[^\d.]/g, "")
                        )
                      }
                    />
                  </DrawerField>

                  <DrawerField>
                    <DrawerLabel>Monthly Income (Min ₹15,000)</DrawerLabel>
                    <Input
                      inputMode="numeric"
                      value={fibeValues.monthly_income}
                      onChange={(e) =>
                        updateFibeField(
                          "monthly_income",
                          e.target.value.replace(/\D/g, "")
                        )
                      }
                      error={fibeErrors.monthly_income}
                    />
                    <FormFieldError message={fibeErrors.monthly_income} />
                  </DrawerField>
                </div>

                <DrawerField>
                  <DrawerLabel>Office Address</DrawerLabel>
                  <Input
                    value={fibeValues.office_address}
                    onChange={(e) =>
                      updateFibeField("office_address", e.target.value)
                    }
                  />
                </DrawerField>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <DrawerField>
                    <DrawerLabel>Office Pincode</DrawerLabel>
                    <Input
                      inputMode="numeric"
                      maxLength={6}
                      value={fibeValues.office_pincode}
                      onChange={(e) =>
                        updateFibeField(
                          "office_pincode",
                          e.target.value.replace(/\D/g, "").slice(0, 6)
                        )
                      }
                    />
                  </DrawerField>
                  <DrawerField>
                    <DrawerLabel>Office City</DrawerLabel>
                    <Input
                      value={fibeValues.office_city}
                      onChange={(e) =>
                        updateFibeField("office_city", e.target.value.toUpperCase())
                      }
                    />
                  </DrawerField>
                  <DrawerField>
                    <DrawerLabel>Office State</DrawerLabel>
                    <Input
                      value={fibeValues.office_state}
                      onChange={(e) =>
                        updateFibeField("office_state", e.target.value.toUpperCase())
                      }
                    />
                  </DrawerField>
                </div>
              </div>
            )}
          </DrawerBody>

          <DrawerFooter className="flex-wrap justify-between gap-2">
            <Button
              type="button"
              variant="outline"
              isLoading={fibeStatusMutation.isPending}
              onClick={() => void handleCheckFibeStatus()}
            >
              Check Loan Status
            </Button>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setFibeOpen(false)}
              >
                Close
              </Button>
              <Button
                type="button"
                isLoading={fibeApplyMutation.isPending}
                onClick={() => void handleSubmitFibe()}
                className="bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)]"
              >
                Submit Fibe Application
              </Button>
            </div>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>

      <GcPaymentProofModal
        open={proofOpen}
        onOpenChange={setProofOpen}
        proposal={proposal}
      />

      <QuoteExpiredModal
        open={Boolean(quoteExpiredState)}
        onClose={() => setQuoteExpiredState(null)}
        onMoveToStep4={onGoToStep4}
        generatedDateLabel={quoteExpiredState?.generatedDateLabel || "—"}
        currentDateLabel={quoteExpiredState?.currentDateLabel || "—"}
        quoteNo={proposalNumberDisplay}
        brandTheme="gc"
      />
    </div>
  );
}
