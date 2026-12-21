"use client";

import React, { forwardRef } from "react";
import { APP_ENV } from "@/lib/config/env";
import type {
  GcPaymentReceipt,
  GcPayuFailureDetails,
  GcPayuPayInfo,
  GcProposalRecord,
} from "@/types/gc-proposal";

export const GC_PAYU_FIELD_KEYS: ReadonlyArray<
  keyof Omit<GcPayuPayInfo, "GatewayURL" | "paymentLink">
> = [
  "TransactionID",
  "PaymentOption",
  "ResponseURL",
  "ProposalNumber",
  "PremiumAmount",
  "UserIdentifier",
  "UserId",
  "FirstName",
  "LastName",
  "Mobile",
  "Email",
  "Vendor",
  "CheckSum",
];

interface GcPayuHiddenFormProps {
  payInfo: GcPayuPayInfo | null;
  actionUrl?: string;
}

/**
 * Hidden POST form that posts Generali Central / PayU checksum parameters
 * into either a popup window or _self.
 */
export const GcPayuHiddenForm = forwardRef<
  HTMLFormElement,
  GcPayuHiddenFormProps
>(function GcPayuHiddenForm({ payInfo, actionUrl }, ref) {
  const targetUrl =
    payInfo?.GatewayURL || actionUrl || APP_ENV.gatewayUrl;

  return (
    <form
      ref={ref}
      action={targetUrl}
      method="POST"
      className="hidden"
      aria-hidden="true"
    >
      {GC_PAYU_FIELD_KEYS.map((key) => (
        <input
          key={key}
          type="hidden"
          name={key}
          value={payInfo ? String(payInfo[key] ?? "") : ""}
        />
      ))}
    </form>
  );
});

export function isValidHttpUrl(value?: string | null): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function normalizeTenDigitMobile(raw?: string | null): string {
  const digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return digits.slice(1);
  }
  return digits;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface ValidatePayuFormResult {
  ok: boolean;
  error?: string;
  normalizedPayInfo?: GcPayuPayInfo;
  gatewayUrl?: string;
}

/**
 * Normalizes defaults and strictly validates all required PayU / FG gateway
 * POST parameters before submitting the hidden form.
 */
export function prepareAndValidatePayuPayload(
  rawInfo: GcPayuPayInfo | null | undefined,
  options: {
    mode: "direct" | "public";
    policyUuid: string;
    token?: string;
    origin?: string;
    overrideGatewayUrl?: string;
  }
): ValidatePayuFormResult {
  if (!rawInfo) {
    return {
      ok: false,
      error: "PayU gateway parameters were not returned by the server.",
    };
  }

  const origin =
    options.origin ||
    (typeof window !== "undefined" ? window.location.origin : APP_ENV.frontendUrl);
  const cleanOrigin = origin.replace(/\/$/, "");

  const gatewayUrl = String(
    rawInfo.GatewayURL || options.overrideGatewayUrl || APP_ENV.gatewayUrl || ""
  ).trim();

  if (!gatewayUrl || !isValidHttpUrl(gatewayUrl)) {
    return {
      ok: false,
      error: "Gateway URL is missing or invalid. Please check environment configuration.",
    };
  }

  const TransactionID = String(rawInfo.TransactionID || "").trim();
  if (!TransactionID) {
    return {
      ok: false,
      error: "TransactionID is missing from PayU initiation response.",
    };
  }

  const rawInfoAny = rawInfo as unknown as Record<string, unknown>;
  const resolvedCheckSum = String(
    rawInfoAny?.CheckSum ??
      rawInfoAny?.checkSum ??
      rawInfoAny?.checksum ??
      rawInfoAny?.check_sum ??
      rawInfoAny?.Checksum ??
      ""
  ).trim();

  if (!resolvedCheckSum) {
    return {
      ok: false,
      error: "CheckSum is missing from PayU initiation response.",
    };
  }

  const rawPremium = String(
    rawInfoAny?.PremiumAmount ?? rawInfoAny?.premium_amount ?? ""
  ).trim();
  const numericPremium = Number(rawPremium);
  if (!rawPremium || !Number.isFinite(numericPremium) || numericPremium <= 0) {
    return {
      ok: false,
      error: "PremiumAmount must be a valid amount greater than zero.",
    };
  }

  const ProposalNumber = String(rawInfo.ProposalNumber || "").trim();
  if (!ProposalNumber) {
    return {
      ok: false,
      error: "ProposalNumber is missing from PayU initiation response.",
    };
  }

  const defaultDirectReturnUrl = `${cleanOrigin}/admin/policy/create/${encodeURIComponent(options.policyUuid)}`;
  const defaultPublicReturnUrl = options.token
    ? `${cleanOrigin}/payupayment/${encodeURIComponent(options.policyUuid)}/${encodeURIComponent(options.token)}`
    : defaultDirectReturnUrl;

  const rawResponseUrl = String(rawInfo.ResponseURL || "").trim();
  let resolvedResponseUrl = rawResponseUrl;
  if (!resolvedResponseUrl) {
    resolvedResponseUrl =
      options.mode === "public" ? defaultPublicReturnUrl : defaultDirectReturnUrl;
  } else if (resolvedResponseUrl.startsWith("/")) {
    resolvedResponseUrl = `${cleanOrigin}${resolvedResponseUrl}`;
  } else if (
    options.mode === "public" &&
    options.token &&
    !resolvedResponseUrl.includes("/payupayment/")
  ) {
    resolvedResponseUrl = defaultPublicReturnUrl;
  }

  if (!isValidHttpUrl(resolvedResponseUrl)) {
    return {
      ok: false,
      error: "ResponseURL must be a valid http(s) callback URL.",
    };
  }

  const Mobile = normalizeTenDigitMobile(rawInfo.Mobile);
  if (!/^\d{10}$/.test(Mobile)) {
    return {
      ok: false,
      error: "Customer mobile number must be a valid 10-digit number for PayU.",
    };
  }

  const Email = String(rawInfo.Email || "").trim();
  if (!EMAIL_PATTERN.test(Email)) {
    return {
      ok: false,
      error: "Customer email address is invalid or missing for PayU.",
    };
  }

  const FirstName = String(rawInfo.FirstName || "").trim();
  if (!FirstName) {
    return {
      ok: false,
      error: "Customer FirstName is required for PayU checkout.",
    };
  }

  const normalizedPayInfo: GcPayuPayInfo = {
    TransactionID,
    PaymentOption: String(rawInfo.PaymentOption || "").trim() || "3",
    ResponseURL: resolvedResponseUrl,
    ProposalNumber,
    PremiumAmount: rawPremium,
    UserIdentifier: String(rawInfo.UserIdentifier || "").trim() || "webagg",
    UserId: String(rawInfo.UserId || "").trim(),
    FirstName,
    LastName: String(rawInfo.LastName || "").trim(),
    Mobile,
    Email,
    Vendor: String(rawInfo.Vendor || "").trim() || "1",
    CheckSum: resolvedCheckSum,
    GatewayURL: gatewayUrl,
    paymentLink: rawInfo.paymentLink,
  };

  return {
    ok: true,
    normalizedPayInfo,
    gatewayUrl,
  };
}

/**
 * Opens centered 900x700 Generali PayU popup synchronously on click and
 * renders a clean branded connecting screen inside it while backend responds.
 */
export function openGeneraliPaymentPopup(): {
  popup: Window | null;
  blocked: boolean;
} {
  if (typeof window === "undefined") {
    return { popup: null, blocked: true };
  }
  const width = 900;
  const height = 700;
  const left = Math.max(0, Math.round((window.screen.width - width) / 2));
  const top = Math.max(0, Math.round((window.screen.height - height) / 2));
  const popup = window.open(
    "",
    "generaliPayment",
    `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`
  );

  const blocked =
    !popup || popup.closed || typeof popup.closed === "undefined";

  if (blocked || !popup) {
    return { popup: null, blocked: true };
  }

  try {
    popup.document.open();
    popup.document.write(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Connecting to Generali Central PayU...</title>
  <style>
    body { margin: 0; font-family: Inter, system-ui, -apple-system, sans-serif; background: #fdf2f4; color: #1e293b; display: flex; align-items: center; justify-content: center; min-height: 100vh; }
    .card { background: #fff; border: 1px solid #f4c7ce; border-top: 4px solid #c83e4d; border-radius: 16px; padding: 32px 28px; max-width: 380px; width: 90%; text-align: center; box-shadow: 0 12px 30px rgba(163, 41, 55, 0.08); }
    .spinner { width: 42px; height: 42px; margin: 0 auto 18px; border-radius: 50%; border: 3px solid #f8d7dc; border-top-color: #c83e4d; animation: spin 0.8s linear infinite; }
    h1 { margin: 0 0 8px; font-size: 17px; color: #a32937; }
    p { margin: 0; font-size: 13px; color: #64748b; line-height: 1.5; }
    @keyframes spin { to { transform: rotate(360deg); } }
  </style>
</head>
<body>
  <div class="card">
    <div class="spinner"></div>
    <h1>Connecting to PayU Gateway</h1>
    <p>Please wait while we securely transfer your Generali Central proposal details. Do not close this window.</p>
  </div>
</body>
</html>`);
    popup.document.close();
  } catch {
    // Ignore document write restrictions
  }

  return { popup, blocked: false };
}

/**
 * Normalizes gateway IDs such that "0", "null", "undefined", or empty string
 * are never treated as valid confirmation references.
 */
export function sanitizeGatewayRefId(value?: string | number | null): string {
  const s = String(value ?? "").trim();
  if (
    !s ||
    s === "0" ||
    s.toLowerCase() === "null" ||
    s.toLowerCase() === "undefined"
  ) {
    return "—";
  }
  return s;
}

function readParamFromSource(
  source: URLSearchParams | Record<string, unknown>,
  keys: string[]
): string {
  if (source instanceof URLSearchParams) {
    for (const k of keys) {
      const v = source.get(k);
      if (v !== null && v.trim() !== "") return v.trim();
    }
    return "";
  }
  for (const k of keys) {
    const v = source[k];
    if (v !== undefined && v !== null && String(v).trim() !== "") {
      return String(v).trim();
    }
  }
  return "";
}

export interface ParsedPayuCallbackResult {
  hasCallback: boolean;
  responseStatus: string;
  isSuccess: boolean;
  tid: string;
  pgId: string;
  rawPgId: string;
  wsPId: string;
  amount: string;
  proposalNumber: string;
  reason: string;
  rawParams: Record<string, string>;
}

/**
 * Extracts and normalizes FG / PayU return callback query parameters or
 * postMessage payload, treating anything other than "success" (including "Error",
 * "Failure", "Failed", "Cancelled") as a failed transaction.
 */
export function parsePayuCallbackParams(
  source: URLSearchParams | Record<string, unknown>
): ParsedPayuCallbackResult {
  const rawParams: Record<string, string> = {};
  if (source instanceof URLSearchParams) {
    source.forEach((v, k) => {
      rawParams[k] = v;
    });
  } else {
    for (const [k, v] of Object.entries(source || {})) {
      if (v !== undefined && v !== null) {
        rawParams[k] = String(v);
      }
    }
  }

  const responseStatus = readParamFromSource(source, [
    "Response",
    "response",
    "status",
    "Status",
  ]);
  const tid = readParamFromSource(source, [
    "TID",
    "tid",
    "TransactionID",
    "transaction_id",
    "txnid",
  ]);
  const rawPgId = readParamFromSource(source, [
    "PGID",
    "pgid",
    "PGTransactionID",
    "pg_transaction_id",
    "mihpayid",
  ]);
  const wsPId = readParamFromSource(source, ["WS_P_ID", "ws_p_id", "WSPID"]);
  const amount = readParamFromSource(source, [
    "Premium",
    "premium",
    "PremiumAmount",
    "amount",
  ]);
  const proposalNumber = readParamFromSource(source, [
    "ProposalNumber",
    "proposal_number",
    "proposal_no",
    "proposalNo",
    "proposal_id",
  ]);
  const explicitReason = readParamFromSource(source, [
    "Reason",
    "reason",
    "ErrorMessage",
    "errorMessage",
    "error_Message",
    "Error",
    "error",
  ]);

  const hasCallback = Boolean(
    responseStatus ||
      (tid && (wsPId || rawPgId || amount)) ||
      explicitReason
  );

  const isSuccess = responseStatus.toLowerCase() === "success";
  const pgId = sanitizeGatewayRefId(
    rawPgId && rawPgId !== "0" ? rawPgId : wsPId
  );

  let reason = explicitReason;
  if (!reason && hasCallback && !isSuccess) {
    if (
      responseStatus.toLowerCase() === "error" ||
      (wsPId === "0" && rawPgId === "0")
    ) {
      reason = "Gateway returned an error (Response=Error). Please try again.";
    } else if (responseStatus) {
      reason = `Gateway returned "${responseStatus}". Payment was not completed. Please try again.`;
    } else {
      reason = "Payment could not be completed. Please try again.";
    }
  }

  return {
    hasCallback,
    responseStatus,
    isSuccess,
    tid,
    pgId,
    rawPgId,
    wsPId,
    amount,
    proposalNumber,
    reason,
    rawParams,
  };
}

export function buildFailureDetailsFromCallback(
  parsed: ParsedPayuCallbackResult,
  defaults?: {
    proposalNumber?: string;
    amount?: string | number;
    transactionId?: string;
    riskManager?: string;
  }
): GcPayuFailureDetails {
  const combinedPgRef =
    parsed.pgId !== "—"
      ? parsed.pgId
      : sanitizeGatewayRefId(parsed.rawPgId || parsed.wsPId);

  return {
    responseStatus: parsed.responseStatus || "Error",
    transactionId: parsed.tid || defaults?.transactionId || "—",
    pgId: combinedPgRef,
    wsPId: parsed.wsPId || undefined,
    proposalNumber: parsed.proposalNumber || defaults?.proposalNumber || "—",
    amount: parsed.amount || defaults?.amount || 0,
    reason:
      parsed.reason ||
      "Gateway returned an error (Response=Error). Please try again.",
    occurredAt: new Date().toLocaleString("en-IN"),
    riskManager: defaults?.riskManager || undefined,
  };
}

/**
 * Removes PayU / FG gateway callback query params from the browser URL while
 * optionally preserving non-gateway params like `?step=8`.
 */
export function clearPayuCallbackQueryParams(options?: {
  preserveStepParam?: boolean;
}) {
  if (typeof window === "undefined") return;
  try {
    const url = new URL(window.location.href);
    const step = options?.preserveStepParam
      ? url.searchParams.get("step")
      : null;
    const cleanUrl = step
      ? `${window.location.pathname}?step=${encodeURIComponent(step)}`
      : window.location.pathname;
    window.history.replaceState({}, "", cleanUrl);
  } catch {
    window.history.replaceState({}, "", window.location.pathname);
  }
}

/**
 * Formats remaining seconds as MM:SS.
 */
export function formatMmSs(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

/**
 * Calculates remaining whole seconds until an ISO expiration timestamp.
 */
export function getRemainingSeconds(expiresAt?: string | null): number {
  if (!expiresAt) return 0;
  const ms = new Date(expiresAt).getTime() - Date.now();
  if (!Number.isFinite(ms) || ms <= 0) return 0;
  return Math.ceil(ms / 1000);
}

/**
 * Builds a normalized GcPaymentReceipt from a verified GcProposalRecord.
 */
export function buildGcReceiptFromProposal(
  proposal: GcProposalRecord,
  fallbackAmount = 0
): GcPaymentReceipt {
  if (proposal.payment_receipt) {
    return proposal.payment_receipt;
  }

  const raw = proposal.raw || {};
  return {
    customer_name:
      String(raw.customer_name || "").trim() ||
      `${proposal.step1.first_name} ${proposal.step1.last_name}`.trim() ||
      "—",
    transaction_id: String(
      raw.transaction_id || raw.fg_transaction_id || "—"
    ).trim(),
    amount:
      Number(
        raw.payment_amount ??
          raw.total_payable_premium ??
          raw.basic_premium ??
          fallbackAmount
      ) || fallbackAmount,
    proposal_number:
      proposal.proposal_number ||
      String(raw.proposal_id || raw.unique_code || "—").trim(),
    gateway_id: String(
      raw.pg_transaction_id || raw.fg_transaction_id || raw.gateway_id || "—"
    ).trim(),
    payment_mode:
      String(raw.payment_type || "").toUpperCase() === "FIBE" ? "FIBE" : "PAYU",
    paid_at: String(
      raw.payment_date || raw.updated_at || new Date().toISOString()
    ),
  };
}
