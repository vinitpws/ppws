"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import { useGcCkycCheckMutation } from "@/queries/policy/gc-proposal.queries";
import type { GcCkycState } from "@/types/gc-proposal";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";

interface Step6CkycDetailProps {
  policyUuid: string;
  ckycState: GcCkycState;
  onUpdateCkyc: (next: GcCkycState) => void;
  onBack: () => void;
  onNext: () => void;
}

export function Step6CkycDetail({
  policyUuid,
  ckycState,
  onUpdateCkyc,
  onBack,
  onNext,
}: Step6CkycDetailProps) {
  const ckycMutation = useGcCkycCheckMutation(policyUuid);
  const popupRef = useRef<Window | null>(null);
  const checkedOnEntryRef = useRef(false);
  const [statusNote, setStatusNote] = useState<string>("");

  const runCkycCheck = useCallback(
    async (notifyIfVerified = false) => {
      try {
        const res = await ckycMutation.mutateAsync();
        onUpdateCkyc(res);
        if (res.verified && notifyIfVerified) {
          toast.success("CKYC verification completed successfully!");
        }
      } catch (err: any) {
        setStatusNote(err?.message || "Unable to verify CKYC status.");
      }
    },
    [ckycMutation, onUpdateCkyc]
  );

  useEffect(() => {
    if (!checkedOnEntryRef.current) {
      checkedOnEntryRef.current = true;
      void runCkycCheck(false);
    }
  }, [runCkycCheck]);

  // Listen for CKYC completion callback from popup window
  useEffect(() => {
    const allowedOrigins = new Set<string>([window.location.origin]);
    if (ckycState.kyc_url) {
      try {
        allowedOrigins.add(new URL(ckycState.kyc_url).origin);
      } catch {
        // Ignore invalid URL
      }
    }

    const handleMessage = (event: MessageEvent) => {
      if (!allowedOrigins.has(event.origin)) return;

      const payload = event.data;
      const statusText = String(
        typeof payload === "object" && payload !== null
          ? payload.status || payload.ckyc_status || payload.type || ""
          : payload || ""
      ).toUpperCase();

      if (
        statusText.includes("VERIFIED") ||
        statusText.includes("SUCCESS") ||
        statusText.includes("COMPLETE")
      ) {
        if (popupRef.current && !popupRef.current.closed) {
          popupRef.current.close();
        }
        void runCkycCheck(true);
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [ckycState.kyc_url, runCkycCheck]);

  const handleStartKyc = () => {
    if (!ckycState.kyc_url) {
      toast.error("CKYC verification link is not available yet. Click Refresh Status.");
      return;
    }

    const width = 960;
    const height = 720;
    const left = Math.max(0, (window.screen.width - width) / 2);
    const top = Math.max(0, (window.screen.height - height) / 2);

    const popup = window.open(
      ckycState.kyc_url,
      "gc_ckyc_verification",
      `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`
    );

    if (!popup || popup.closed || typeof popup.closed === "undefined") {
      // Fallback to new tab if popups are blocked
      window.open(ckycState.kyc_url, "_blank", "noopener,noreferrer");
      toast.info("Popup blocked — opened CKYC verification in a new tab.");
      return;
    }

    popupRef.current = popup;
  };

  return (
    <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
      <CardHeader className="border-b border-[var(--border)] px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <CardTitle className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FDF2F4] text-[#C83E4D] dark:bg-rose-950/40 dark:text-rose-300">
            <ShieldCheck className="h-4 w-4" />
          </span>
          Step 6 — CKYC Detail
        </CardTitle>

        <Button
          type="button"
          variant="outline"
          size="sm"
          isLoading={ckycMutation.isPending}
          onClick={() => void runCkycCheck(true)}
          className="gap-1.5"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh Status
        </Button>
      </CardHeader>

      <CardContent className="p-6 space-y-6">
        {ckycState.verified ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/75 p-6 dark:border-emerald-800/60 dark:bg-emerald-950/30">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#16845B] text-white">
                  <CheckCircle2 className="h-6 w-6" />
                </span>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-[#16845B] dark:text-emerald-300">
                      CKYC Verification Completed
                    </h3>
                    <TagBadge tone="success" dot>
                      VERIFIED
                    </TagBadge>
                  </div>
                  <p className="text-xs text-[var(--text-body)]">
                    Customer KYC has been verified with Generali Central. You can proceed to Preview.
                  </p>
                  {ckycState.ckyc_number && (
                    <p className="text-xs font-mono font-semibold text-[var(--text-primary)] pt-1">
                      CKYC #: {ckycState.ckyc_number}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--background)] p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-[var(--text-primary)]">
                    Complete CKYC Verification
                  </h3>
                  <TagBadge tone="warning" dot>
                    {ckycState.status}
                  </TagBadge>
                </div>
                <p className="text-xs text-[var(--text-secondary)]">
                  Click <strong>Start KYC</strong> to complete insurer CKYC verification in a popup window. Next step remains disabled until verification completes.
                </p>
                {statusNote && (
                  <p className="text-xs text-[var(--error)] pt-1">{statusNote}</p>
                )}
              </div>

              <Button
                type="button"
                onClick={handleStartKyc}
                disabled={ckycMutation.isPending}
                className="gap-2 bg-[#C83E4D] text-white hover:bg-[#A32937] shrink-0"
              >
                <ExternalLink className="h-4 w-4" />
                Start KYC
              </Button>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-3 border-t border-[var(--border)]">
          <Button
            type="button"
            variant="outline"
            onClick={onBack}
            className="gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>

          <Button
            type="button"
            disabled={!ckycState.verified}
            onClick={onNext}
            className="gap-2 bg-[#C83E4D] text-white hover:bg-[#A32937]"
          >
            Continue to Preview
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
