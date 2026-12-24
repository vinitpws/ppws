"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Clock,
  CreditCard,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  TimerOff,
  User,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BrandLoaderOverlay } from "@/components/ui/dual-ring-loader";
import {
  buildFailureDetailsFromCallback,
  clearPayuCallbackQueryParams,
  GcPayuHiddenForm,
  getRemainingSeconds,
  parsePayuCallbackParams,
  prepareAndValidatePayuPayload,
} from "@/components/policy/gc/gc-payu-hidden-form";
import { GcPayuFailedCard } from "@/components/policy/gc/gc-payu-failed-card";
import { GcPayuSuccessCard } from "@/components/policy/gc/gc-payu-success-card";
import { GcFirecrackerCelebration } from "@/components/policy/gc/steps/policy-details/gc-firecracker-celebration";
import {
  confirmPublicPayuPayment,
  startPublicPayuPayment,
  validatePublicPayuLink,
} from "@/queries/policy/gc-proposal.queries";
import { formatCurrency } from "@/lib/formatters/currency";
import type {
  GcPayuFailureDetails,
  GcPayuPayInfo,
  GcPublicPayuLinkStatus,
} from "@/types/gc-proposal";

interface DecodedPayuJwt {
  proposal_id?: string;
  policy_uuid?: string;
  jti?: string;
  step?: string | number;
  amount?: string | number;
  first_name?: string;
  middle_name?: string;
  last_name?: string;
  mobile?: string;
  email?: string;
  exp?: number;
}

interface PublicReceipt {
  txnId: string;
  pgId: string;
  amount: string | number;
  proposalNo: string;
  time: string;
  riskManager?: string;
}

type PagePhase =
  | "loading"
  | "invalid"
  | "already_paid"
  | "session_locked"
  | "expired"
  | "ready"
  | "redirecting"
  | "confirming"
  | "success"
  | "failed";

interface GcPublicPayuPaymentClientProps {
  routeId: string;
  routeToken?: string;
  responseParam?: string;
  queryParams?: Record<string, string | undefined>;
}

const SESSION_STORAGE_KEY_PREFIX = "gc_public_payu_ctx_";

function decodeJwtPayload(token: string): DecodedPayuJwt | null {
  try {
    const parts = token.split(".");
    if (parts.length < 2) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const json = decodeURIComponent(
      atob(padded)
        .split("")
        .map((c) => `%${`00${c.charCodeAt(0).toString(16)}`.slice(-2)}`)
        .join("")
    );
    return JSON.parse(json) as DecodedPayuJwt;
  } catch {
    return null;
  }
}

function formatXmYYs(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}m ${String(secs).padStart(2, "0")}s`;
}

export function GcPublicPayuPaymentClient({
  routeId,
  routeToken,
  responseParam,
  queryParams,
}: GcPublicPayuPaymentClientProps) {
  // Resolve effective token from route param, query, or sessionStorage fallback
  const [storedCtx, setStoredCtx] = useState<{ id?: string; token?: string }>({});

  useEffect(() => {
    try {
      const raw =
        sessionStorage.getItem(`${SESSION_STORAGE_KEY_PREFIX}${routeId}`) ||
        sessionStorage.getItem(`${SESSION_STORAGE_KEY_PREFIX}latest`);
      if (raw) {
        setStoredCtx(JSON.parse(raw) as { id?: string; token?: string });
      }
    } catch {
      // Ignore storage read errors
    }
  }, [routeId]);

  const effectiveToken = useMemo(() => {
    return (
      routeToken?.trim() ||
      queryParams?.token?.trim() ||
      queryParams?.t?.trim() ||
      storedCtx.token?.trim() ||
      ""
    );
  }, [routeToken, queryParams?.token, queryParams?.t, storedCtx.token]);

  const decodedJwt = useMemo(() => {
    if (!effectiveToken) return null;
    return decodeJwtPayload(effectiveToken);
  }, [effectiveToken]);

  const effectiveId = useMemo(() => {
    return (
      (routeId && routeId !== "undefined" ? routeId : "") ||
      decodedJwt?.proposal_id ||
      decodedJwt?.policy_uuid ||
      storedCtx.id ||
      ""
    );
  }, [routeId, decodedJwt?.proposal_id, decodedJwt?.policy_uuid, storedCtx.id]);

  const jti = decodedJwt?.jti || "";
  const targetStep = String(decodedJwt?.step ?? "8");

  const parsedCallback = useMemo(
    () => parsePayuCallbackParams(queryParams ?? (responseParam ? { Response: responseParam } : {})),
    [queryParams, responseParam]
  );

  const [callbackActive, setCallbackActive] = useState<boolean>(
    parsedCallback.hasCallback
  );
  const [phase, setPhase] = useState<PagePhase>(() => {
    if (parsedCallback.hasCallback) {
      return parsedCallback.isSuccess ? "confirming" : "failed";
    }
    return "loading";
  });
  const [linkStatusData, setLinkStatusData] = useState<GcPublicPayuLinkStatus | null>(null);
  const [countdownSeconds, setCountdownSeconds] = useState<number>(0);
  const [payInfo, setPayInfo] = useState<GcPayuPayInfo | null>(null);
  const [pendingSubmit, setPendingSubmit] = useState<boolean>(false);
  const [failedDetails, setFailedDetails] = useState<GcPayuFailureDetails | null>(
    () =>
      parsedCallback.hasCallback && !parsedCallback.isSuccess
        ? buildFailureDetailsFromCallback(parsedCallback, {
            proposalNumber: effectiveId,
            amount: decodedJwt?.amount,
          })
        : null
  );
  const [receipt, setReceipt] = useState<PublicReceipt | null>(null);
  const [celebrationKey, setCelebrationKey] = useState<number>(0);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const formRef = useRef<HTMLFormElement>(null);
  const hasHandledReturnRef = useRef<boolean>(false);
  const hasFiredConfettiRef = useRef<boolean>(false);

  const buildReceipt = useCallback(
    (data?: GcPublicPayuLinkStatus | null): PublicReceipt => {
      const raw = (data ?? {}) as Record<string, unknown>;
      return {
        txnId:
          String(
            raw.transaction_id ||
              raw.fg_transaction_id ||
              queryParams?.TransactionID ||
              queryParams?.txnid ||
              "-"
          ) || "-",
        pgId:
          String(
            raw.pg_transaction_id ||
              queryParams?.PGTransactionID ||
              queryParams?.mihpayid ||
              "-"
          ) || "-",
        amount:
          (raw.amount as string | number | undefined) ??
          (raw.total_payable_premium as string | number | undefined) ??
          decodedJwt?.amount ??
          0,
        proposalNo:
          String(
            raw.proposal_id ||
              raw.proposal_number ||
              effectiveId ||
              "-"
          ) || "-",
        time: String(raw.payment_date || new Date().toLocaleString("en-IN")),
        riskManager:
          String(
            raw.risk_manager ||
              raw.risk_manager_name ||
              raw.rm_name ||
              ""
          ).trim() || undefined,
      };
    },
    [decodedJwt?.amount, effectiveId, queryParams?.PGTransactionID, queryParams?.TransactionID, queryParams?.mihpayid, queryParams?.txnid]
  );

  // Validate link details against backend
  const fetchAndEvaluateLink = useCallback(
    async (silent = false) => {
      if (!effectiveToken || !effectiveId || !decodedJwt) {
        setPhase("invalid");
        return null;
      }

      if (!silent) setIsRefreshing(true);
      try {
        const res = await validatePublicPayuLink({
          proposalId: effectiveId,
          jti,
          token: effectiveToken,
        });
        setLinkStatusData(res);

        const raw = res as unknown as Record<string, unknown>;
        const linkStatus = String(res.link_status || raw.link_status || "").toLowerCase();
        const payStatus = String(
          res.payment_status || raw.payment_status || raw.status || ""
        ).toUpperCase();
        const expiresAt = (res.link_expires_at ||
          raw.expires_at ||
          (decodedJwt.exp ? new Date(decodedJwt.exp * 1000).toISOString() : undefined)) as
          | string
          | undefined;
        const remaining = expiresAt ? getRemainingSeconds(expiresAt) : 0;
        setCountdownSeconds(remaining);

        if (linkStatus === "expired" || (expiresAt && remaining <= 0 && payStatus !== "SUCCESS")) {
          setPhase("expired");
          return res;
        }

        if (linkStatus === "consumed" && payStatus === "SUCCESS") {
          setReceipt(buildReceipt(res));
          setPhase("already_paid");
          return res;
        }

        if (payStatus === "SUCCESS") {
          setReceipt(buildReceipt(res));
          setPhase("already_paid");
          return res;
        }

        if (linkStatus === "consumed" && payStatus !== "SUCCESS") {
          setPhase("session_locked");
          return res;
        }

        setPhase("ready");
        return res;
      } catch (err: unknown) {
        const status = (err as { status?: number; response?: { status?: number } })?.status ??
          (err as { response?: { status?: number } })?.response?.status;
        if (status === 404 || status === 410) {
          setPhase("expired");
        } else if (!silent) {
          toast.error("Unable to verify payment link right now.");
          setPhase((prev) => (prev === "loading" ? "invalid" : prev));
        }
        return null;
      } finally {
        if (!silent) setIsRefreshing(false);
      }
    },
    [buildReceipt, decodedJwt, effectiveId, effectiveToken, jti]
  );

  // Flush hidden PayU inputs into DOM before submitting in _self
  useEffect(() => {
    if (!pendingSubmit || !payInfo || !formRef.current) return;
    const expectedTxn = payInfo.TransactionID;
    const expectedSum = payInfo.CheckSum;

    const rafId = window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        const formEl = formRef.current;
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
        formEl.target = "_self";
        formEl.submit();
        setPendingSubmit(false);
      });
    });

    return () => window.cancelAnimationFrame(rafId);
  }, [pendingSubmit, payInfo]);

  // Handle PayU redirect callback when ?Response=... / gateway params are present
  useEffect(() => {
    if (!callbackActive || !parsedCallback.hasCallback || hasHandledReturnRef.current) {
      return;
    }
    hasHandledReturnRef.current = true;

    // Broadcast to opener/parent window in case customer page was opened in popup
    try {
      const payload = {
        type: "GC_POLICY_PAYU_RESPONSE",
        Response: parsedCallback.responseStatus,
        status: parsedCallback.responseStatus,
        TID: parsedCallback.tid,
        PGID: parsedCallback.rawPgId || parsedCallback.pgId,
        WS_P_ID: parsedCallback.wsPId,
        Premium: parsedCallback.amount,
        ProposalNumber: parsedCallback.proposalNumber,
        Reason: parsedCallback.reason,
        ...queryParams,
      };
      if (window.opener && !window.opener.closed) {
        window.opener.postMessage(payload, window.location.origin);
      }
      if (typeof BroadcastChannel !== "undefined") {
        const channel = new BroadcastChannel("gc_payment_channel");
        channel.postMessage(payload);
        channel.close();
      }
    } catch {
      // Ignore cross-window notification errors
    }

    if (!parsedCallback.isSuccess) {
      const details = buildFailureDetailsFromCallback(parsedCallback, {
        proposalNumber: effectiveId,
        amount: decodedJwt?.amount,
      });
      setFailedDetails(details);
      setPhase("failed");
      toast.error(details.reason);
      return;
    }

    const confirmPayment = async () => {
      if (!effectiveToken || !effectiveId) {
        setFailedDetails({
          responseStatus: parsedCallback.responseStatus || "Error",
          transactionId: parsedCallback.tid || "—",
          pgId: parsedCallback.pgId || "—",
          wsPId: parsedCallback.wsPId || undefined,
          proposalNumber: effectiveId || "—",
          amount: parsedCallback.amount || decodedJwt?.amount || 0,
          reason:
            "Missing payment session token. Please request a new payment link.",
          occurredAt: new Date().toLocaleString("en-IN"),
        });
        setPhase("failed");
        return;
      }

      setPhase("confirming");
      try {
        await confirmPublicPayuPayment({
          step: targetStep,
          token: effectiveToken,
          proposalId: effectiveId,
        });

        // Re-verify live DB payment_status === "SUCCESS"
        const verified = await validatePublicPayuLink({
          proposalId: effectiveId,
          jti,
          token: effectiveToken,
        });
        setLinkStatusData(verified);
        const raw = verified as unknown as Record<string, unknown>;
        const dbPayStatus = String(
          verified.payment_status || raw.payment_status || raw.status || ""
        ).toUpperCase();

        if (dbPayStatus === "SUCCESS") {
          clearPayuCallbackQueryParams();
          setReceipt(buildReceipt(verified));
          setPhase("success");
          toast.success("Payment confirmed successfully!");
          if (!hasFiredConfettiRef.current) {
            hasFiredConfettiRef.current = true;
            setCelebrationKey((k) => k + 1);
          }
        } else {
          const errMsg =
            "Payment is not confirmed as SUCCESS in our records. Please contact support.";
          setFailedDetails({
            responseStatus: "Unconfirmed",
            transactionId: parsedCallback.tid || "—",
            pgId: parsedCallback.pgId || "—",
            wsPId: parsedCallback.wsPId || undefined,
            proposalNumber: effectiveId,
            amount: parsedCallback.amount || decodedJwt?.amount || 0,
            reason: errMsg,
            occurredAt: new Date().toLocaleString("en-IN"),
          });
          setPhase("failed");
          toast.error(errMsg);
        }
      } catch (err: unknown) {
        const errMsg =
          (err as { message?: string })?.message ||
          "Payment is not confirmed as SUCCESS in our records. Please contact support.";
        setFailedDetails({
          responseStatus: "Verification Failed",
          transactionId: parsedCallback.tid || "—",
          pgId: parsedCallback.pgId || "—",
          wsPId: parsedCallback.wsPId || undefined,
          proposalNumber: effectiveId,
          amount: parsedCallback.amount || decodedJwt?.amount || 0,
          reason: errMsg,
          occurredAt: new Date().toLocaleString("en-IN"),
        });
        setPhase("failed");
        toast.error(errMsg);
      }
    };

    void confirmPayment();
  }, [
    buildReceipt,
    callbackActive,
    decodedJwt?.amount,
    effectiveId,
    effectiveToken,
    jti,
    parsedCallback,
    queryParams,
    targetStep,
  ]);

  // Initial load & 5-second link polling when not handling PayU return / terminal states
  useEffect(() => {
    if (callbackActive) return;
    if (!effectiveToken || !decodedJwt || !effectiveId) {
      setPhase("invalid");
      return;
    }

    void fetchAndEvaluateLink(false);

    const pollInterval = setInterval(() => {
      if (
        phase === "redirecting" ||
        phase === "confirming" ||
        phase === "success" ||
        phase === "already_paid" ||
        phase === "expired" ||
        phase === "invalid" ||
        phase === "failed"
      ) {
        return;
      }
      void fetchAndEvaluateLink(true);
    }, 5000);

    return () => clearInterval(pollInterval);
  }, [
    callbackActive,
    decodedJwt,
    effectiveId,
    effectiveToken,
    fetchAndEvaluateLink,
    phase,
  ]);

  // Server-driven 1-second countdown ticker while ready or session_locked
  useEffect(() => {
    if (countdownSeconds <= 0) return;
    const timer = setInterval(() => {
      setCountdownSeconds((prev) => {
        if (prev <= 1) {
          if (phase === "ready" || phase === "session_locked") {
            setPhase("expired");
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [countdownSeconds, phase]);

  // Reset failed URL params & return to ready checkout screen
  const handleRetryPublicPayment = () => {
    clearPayuCallbackQueryParams();
    hasHandledReturnRef.current = false;
    setCallbackActive(false);
    setPayInfo(null);
    setPendingSubmit(false);
    setReceipt(null);
    setFailedDetails(null);
    setPhase("loading");
    void fetchAndEvaluateLink(false);
  };

  // Customer clicking "Pay Now"
  const handlePayNow = async () => {
    if (
      !effectiveToken ||
      !effectiveId ||
      !decodedJwt ||
      phase !== "ready" ||
      countdownSeconds <= 0
    ) {
      toast.error("This payment link is no longer active.");
      await fetchAndEvaluateLink(true);
      return;
    }

    try {
      setPhase("redirecting");
      const info = await startPublicPayuPayment({
        step: targetStep,
        token: effectiveToken,
        proposalId: effectiveId,
        jti,
      });

      // Only require CheckSum and gateway fields when submitting the PayU POST form
      if (info?.paymentLink && !info?.CheckSum && !info?.TransactionID) {
        setPayInfo(null);
        setPendingSubmit(false);
        setPhase("ready");
        toast.error(
          "Payment gateway session parameters were not returned. Please try again."
        );
        return;
      }

      const validation = prepareAndValidatePayuPayload(info, {
        mode: "public",
        policyUuid: effectiveId,
        token: effectiveToken,
      });

      if (!validation.ok || !validation.normalizedPayInfo) {
        setPayInfo(null);
        setPendingSubmit(false);
        setPhase("ready");
        toast.error(
          validation.error ||
            "CheckSum is missing from PayU initiation response."
        );
        return;
      }

      // Persist session info before navigating to PayU
      try {
        const serialized = JSON.stringify({ id: effectiveId, token: effectiveToken });
        sessionStorage.setItem(`${SESSION_STORAGE_KEY_PREFIX}${effectiveId}`, serialized);
        sessionStorage.setItem(`${SESSION_STORAGE_KEY_PREFIX}latest`, serialized);
      } catch {
        // Ignore storage write errors
      }

      setPayInfo(validation.normalizedPayInfo);
      setPendingSubmit(true);
    } catch (err: unknown) {
      const msg = (err as { message?: string })?.message || "Failed to initiate PayU checkout.";
      toast.error(msg);
      await fetchAndEvaluateLink(true);
    }
  };

  // Resolve display details from live response first, falling back to JWT claims
  const rawLink = (linkStatusData ?? {}) as Record<string, unknown>;
  const customerName =
    String(
      rawLink.customer_name ||
        [
          rawLink.first_name ?? decodedJwt?.first_name,
          rawLink.middle_name ?? decodedJwt?.middle_name,
          rawLink.last_name ?? decodedJwt?.last_name,
        ]
          .filter(Boolean)
          .join(" ") ||
        "Valued Customer"
    );
  const mobile = String(rawLink.mobile || rawLink.mobile_number || decodedJwt?.mobile || "");
  const email = String(rawLink.email || rawLink.email_address || decodedJwt?.email || "");
  const amountValue =
    (rawLink.amount as string | number | undefined) ??
    (rawLink.total_payable_premium as string | number | undefined) ??
    decodedJwt?.amount ??
    0;

  return (
    <div className="w-full max-w-xl mx-auto">
      <BrandLoaderOverlay
        open={phase === "loading" || phase === "redirecting" || phase === "confirming"}
        text={
          phase === "redirecting"
            ? "Redirecting to PayU Checkout..."
            : phase === "confirming"
            ? "Verifying Payment Confirmation..."
            : "Validating Payment Link..."
        }
        subtext="Please do not refresh or close this window"
      />

      <GcFirecrackerCelebration triggerKey={celebrationKey} />

      <GcPayuHiddenForm ref={formRef} payInfo={payInfo} />

      {/* INVALID / MISSING TOKEN */}
      {phase === "invalid" && (
        <Card className="border-red-200 bg-white shadow-lg overflow-hidden">
          <div className="h-1.5 w-full bg-red-600" />
          <CardContent className="p-6 sm:p-8 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 text-red-600 border border-red-200">
              <ShieldAlert className="h-7 w-7" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-xl font-bold text-slate-900">Invalid payment link</h1>
              <p className="text-sm text-slate-600">
                This payment link is malformed or missing required verification details. Please contact your advisor for a fresh link.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* EXPIRED LINK */}
      {phase === "expired" && (
        <Card className="border-rose-200 bg-white shadow-lg overflow-hidden">
          <div className="h-1.5 w-full bg-[#C83E4D]" />
          <CardContent className="p-6 sm:p-8 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-[#C83E4D] border border-rose-200">
              <TimerOff className="h-7 w-7" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-xl font-bold text-slate-900">Payment Link Expired</h1>
              <p className="text-sm text-slate-600">
                For your security, payment links expire automatically after their validity window. Please ask your advisor to share a new link.
              </p>
            </div>
            {effectiveId && (
              <div className="inline-flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-1.5 text-xs text-slate-600 border border-slate-200">
                <span>Proposal Ref:</span>
                <span className="font-mono font-semibold text-slate-800">{effectiveId}</span>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* ALREADY PAID */}
      {phase === "already_paid" && (
        <GcPayuSuccessCard
          title="Payment already completed"
          receipt={{
            customerName,
            amount: receipt?.amount ?? amountValue,
            transactionId: receipt?.txnId || "—",
            gatewayId: receipt?.pgId || "—",
            proposalNumber: receipt?.proposalNo || effectiveId || "—",
            paidAt: receipt?.time || "",
            riskManager: receipt?.riskManager,
            statusLabel: "Success",
            pillText: "Payment already done",
          }}
        />
      )}

      {/* SESSION LOCKED (CONSUMED & NOT YET SUCCESS) */}
      {phase === "session_locked" && (
        <Card className="border-amber-200 bg-white shadow-lg overflow-hidden">
          <div className="h-1.5 w-full bg-amber-500" />
          <CardContent className="p-6 sm:p-8 text-center space-y-5">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 text-amber-600 border border-amber-200">
              <Lock className="h-7 w-7" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-xl font-bold text-slate-900">Payment Session in Progress</h1>
              <p className="text-sm text-slate-600">
                A payment attempt is currently active for this link. If you closed the gateway window early, please wait until the current session finishes or request a new link.
              </p>
            </div>
            {countdownSeconds > 0 && (
              <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-4 py-1.5 text-xs font-semibold text-amber-700 border border-amber-200">
                <Clock className="h-3.5 w-3.5" />
                <span>Session timeout in {formatXmYYs(countdownSeconds)}</span>
              </div>
            )}
            <div>
              <Button
                type="button"
                variant="outline"
                onClick={() => void fetchAndEvaluateLink(false)}
                disabled={isRefreshing}
                className="gap-2"
              >
                <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
                Refresh Status
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* READY FOR PAYMENT */}
      {phase === "ready" && (
        <Card className="border-rose-200/80 bg-white shadow-xl overflow-hidden">
          <div className="bg-gradient-to-r from-[#A32937] via-[#C83E4D] to-[#A32937] px-6 py-5 text-white">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-wider text-rose-100 font-semibold">
                  Generali Central Insurance
                </p>
                <h1 className="text-lg sm:text-xl font-bold mt-0.5">
                  Secure Premium Payment
                </h1>
              </div>
              <Badge className="bg-white/15 hover:bg-white/20 text-white border border-white/25 backdrop-blur-xs gap-1.5 px-3 py-1">
                <Clock className="h-3.5 w-3.5" />
                <span>Expires in {formatXmYYs(countdownSeconds)}</span>
              </Badge>
            </div>
          </div>

          <CardContent className="p-6 sm:p-7 space-y-6">
            {/* Premium highlight box */}
            <div className="rounded-2xl border border-rose-100 bg-[#FDF2F4] p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <span className="text-xs font-medium uppercase tracking-wider text-[#A32937]">
                  Total Payable Premium
                </span>
                <p className="text-3xl font-extrabold text-slate-900 mt-1">
                  {formatCurrency(amountValue, "INR", "en-IN", "₹0.00")}
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 self-start sm:self-center rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#C83E4D] border border-rose-200 shadow-2xs">
                <ShieldCheck className="h-4 w-4" />
                256-bit Encrypted PayU
              </div>
            </div>

            {/* Customer summary */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 divide-y divide-slate-200/80 text-sm">
              <div className="flex items-center justify-between gap-3 px-4 py-3">
                <span className="inline-flex items-center gap-2 text-slate-500">
                  <User className="h-4 w-4 text-[#C83E4D]" />
                  Proposer Name
                </span>
                <span className="font-semibold text-slate-900 text-right">{customerName}</span>
              </div>
              {effectiveId && (
                <div className="flex items-center justify-between gap-3 px-4 py-3">
                  <span className="text-slate-500">Proposal Reference</span>
                  <span className="font-mono text-xs font-semibold text-slate-800">{effectiveId}</span>
                </div>
              )}
              {mobile && (
                <div className="flex items-center justify-between gap-3 px-4 py-3">
                  <span className="text-slate-500">Mobile Number</span>
                  <span className="font-medium text-slate-800">{mobile}</span>
                </div>
              )}
              {email && (
                <div className="flex items-center justify-between gap-3 px-4 py-3">
                  <span className="text-slate-500">Email Address</span>
                  <span className="font-medium text-slate-800 truncate max-w-[220px] sm:max-w-xs">
                    {email}
                  </span>
                </div>
              )}
            </div>

            {/* Action */}
            <div className="space-y-3">
              <Button
                type="button"
                onClick={handlePayNow}
                className="w-full h-12 text-base font-semibold bg-[#C83E4D] hover:bg-[#A32937] text-white shadow-md gap-2"
              >
                <CreditCard className="h-5 w-5" />
                Pay Now
              </Button>
              <p className="text-center text-xs text-slate-500">
                You will be redirected to PayU&apos;s authorized payment gateway to complete your transaction.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* PAYMENT SUCCESS RECEIPT */}
      {phase === "success" && receipt && (
        <GcPayuSuccessCard
          title="Payment Successful!"
          receipt={{
            customerName,
            amount: receipt.amount,
            transactionId: receipt.txnId,
            gatewayId: receipt.pgId,
            proposalNumber: receipt.proposalNo,
            paidAt: receipt.time,
            riskManager: receipt.riskManager,
            statusLabel: "Success",
            pillText: "Payment Confirmed",
          }}
          bottomNotice="Your advisor can now proceed with policy issuance. You may safely close this window."
        />
      )}

      {/* PAYMENT FAILED */}
      {phase === "failed" && (
        <GcPayuFailedCard
          details={
            failedDetails || {
              responseStatus: parsedCallback.responseStatus || "Failed",
              transactionId: parsedCallback.tid || "—",
              pgId: parsedCallback.pgId || "—",
              wsPId: parsedCallback.wsPId || undefined,
              proposalNumber: effectiveId || "—",
              amount: parsedCallback.amount || amountValue || 0,
              reason:
                parsedCallback.reason ||
                "Your payment could not be confirmed. Please try again.",
              occurredAt: new Date().toLocaleString("en-IN"),
            }
          }
          onRetry={handleRetryPublicPayment}
          retryLabel="Try Again"
        />
      )}
    </div>
  );
}
