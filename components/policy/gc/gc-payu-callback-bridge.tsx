"use client";

import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { BrandLoaderOverlay } from "@/components/ui/dual-ring-loader";
import {
  buildFailureDetailsFromCallback,
  parsePayuCallbackParams,
} from "@/components/policy/gc/gc-payu-hidden-form";
import { GcPayuFailedCard } from "@/components/policy/gc/gc-payu-failed-card";

interface GcPayuCallbackBridgeProps {
  policyUuid?: string;
  queryParams: Record<string, string | undefined>;
  isRootCallback?: boolean;
}

export const GC_DIRECT_PAYU_CTX_KEY = "gc_direct_payu_active_ctx";

/**
 * Handles Generali Central / PayU gateway callback redirects landing on
 * `/admin/policy/create/[id]` or `/` root callback URL.
 * - Broadcasts gateway params via `window.opener.postMessage` & `BroadcastChannel`
 * - Closes the `"generaliPayment"` popup when opened from Step 8
 * - Redirects or renders the Failed/Retry state in `_self` mode
 */
export function GcPayuCallbackBridge({
  policyUuid,
  queryParams,
  isRootCallback = false,
}: GcPayuCallbackBridgeProps) {
  const parsed = useMemo(
    () => parsePayuCallbackParams(queryParams),
    [queryParams]
  );

  const [resolvedId, setResolvedId] = useState<string>(policyUuid || "");
  const [storedCtx, setStoredCtx] = useState<{
    policyUuid?: string;
    proposalNumber?: string;
    riskManager?: string;
    amount?: string | number;
  }>({});
  const [showFallbackUi, setShowFallbackUi] = useState(false);

  useEffect(() => {
    let activeId = policyUuid || "";
    try {
      const raw = sessionStorage.getItem(GC_DIRECT_PAYU_CTX_KEY);
      if (raw) {
        const parsedCtx = JSON.parse(raw) as {
          policyUuid?: string;
          proposalNumber?: string;
          riskManager?: string;
          amount?: string | number;
        };
        setStoredCtx(parsedCtx);
        if (!activeId && parsedCtx.policyUuid) {
          activeId = parsedCtx.policyUuid;
        }
      }
    } catch {
      // Ignore sessionStorage errors
    }

    if (activeId) {
      setResolvedId(activeId);
    }

    const messagePayload = {
      type: "GC_POLICY_PAYU_RESPONSE",
      policy_uuid: activeId || undefined,
      proposalId: activeId || undefined,
      Response: parsed.responseStatus,
      status: parsed.responseStatus,
      TID: parsed.tid,
      PGID: parsed.rawPgId || parsed.pgId,
      WS_P_ID: parsed.wsPId,
      Premium: parsed.amount,
      ProposalNumber: parsed.proposalNumber,
      Reason: parsed.reason,
      ...queryParams,
    };

    const isPopupWindow = Boolean(
      (window.opener && !window.opener.closed) ||
        window.name === "generaliPayment"
    );

    try {
      if (window.opener && !window.opener.closed) {
        window.opener.postMessage(messagePayload, window.location.origin);
      }
    } catch {
      // Ignore cross-origin opener errors
    }

    try {
      if (typeof BroadcastChannel !== "undefined") {
        const channel = new BroadcastChannel("gc_payment_channel");
        channel.postMessage(messagePayload);
        channel.close();
      }
    } catch {
      // Ignore BroadcastChannel errors
    }

    if (isPopupWindow) {
      const timer = window.setTimeout(() => {
        window.close();
        setShowFallbackUi(true);
      }, 220);
      return () => window.clearTimeout(timer);
    }

    // Full-tab `_self` return: forward cleanly to GC Proposal Step 8 with callback params
    if (activeId) {
      const forwardParams = new URLSearchParams();
      forwardParams.set("step", "8");
      for (const [k, v] of Object.entries(queryParams)) {
        if (v !== undefined && v !== "") {
          forwardParams.set(k, v);
        }
      }
      window.location.replace(
        `/admin/generali-central-proposal/${encodeURIComponent(activeId)}?${forwardParams.toString()}`
      );
      return;
    }

    setShowFallbackUi(true);
  }, [policyUuid, parsed, queryParams]);

  const failureDetails = useMemo(
    () =>
      buildFailureDetailsFromCallback(parsed, {
        proposalNumber: storedCtx.proposalNumber || resolvedId,
        amount: storedCtx.amount,
        riskManager: storedCtx.riskManager,
      }),
    [parsed, resolvedId, storedCtx]
  );

  const handleReturnDestination = () => {
    window.history.replaceState({}, "", window.location.pathname);
    if (resolvedId) {
      window.location.href = `/admin/generali-central-proposal/${encodeURIComponent(resolvedId)}?step=8`;
      return;
    }
    window.location.href = isRootCallback ? "/dashboard" : "/admin/policy";
  };

  if (!showFallbackUi) {
    return (
      <BrandLoaderOverlay
        open
        text={
          parsed.isSuccess
            ? "Completing PayU Payment..."
            : "Processing Gateway Response..."
        }
        subtext="Returning back to your Generali Central proposal..."
      />
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-[#FDF2F4]/50 to-slate-100 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-2xl">
        {parsed.isSuccess ? (
          <Card className="border-emerald-200 bg-white shadow-lg">
            <CardContent className="p-6 sm:p-8 text-center space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <h1 className="text-lg font-bold text-slate-900">
                Payment Response Received
              </h1>
              <p className="text-sm text-slate-600">
                Please return to your proposal tab to complete verification. You may close this window.
              </p>
              <Button
                type="button"
                onClick={handleReturnDestination}
                className="gap-2 bg-[#C83E4D] hover:bg-[#A32937] text-white"
              >
                Continue to Proposal
                <ArrowRight className="h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        ) : (
          <GcPayuFailedCard
            details={failureDetails}
            onRetry={handleReturnDestination}
            retryLabel={resolvedId ? "Try Again" : "Back to Dashboard"}
          />
        )}
      </div>
    </div>
  );
}
