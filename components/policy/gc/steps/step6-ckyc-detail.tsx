"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BrandLoaderOverlay } from "@/components/ui/dual-ring-loader";
import { AnimatedScallopedSuccessBadge } from "@/components/policy/gc/steps/policy-details/gc-payment-proof-modal";
import { APP_ENV } from "@/lib/config/env";
import {
  fetchGcCkycStatusAndLink,
  useGcCkycCheckMutation,
} from "@/queries/policy/gc-proposal.queries";
import type { GcCkycState } from "@/types/gc-proposal";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ExternalLink,
  Loader2,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface Step6CkycDetailProps {
  policyUuid: string;
  proposalNumber?: string;
  isPolicyCompleted?: boolean;
  ckycState: GcCkycState;
  onUpdateCkyc: (next: GcCkycState) => void;
  onBack: () => void;
  onNext: () => void;
}

const CKYC_READY_ITEMS = [
  "Aadhaar Card",
  "PAN Card",
  "Recent Photograph",
] as const;

export function Step6CkycDetail({
  policyUuid,
  proposalNumber,
  isPolicyCompleted = false,
  ckycState,
  onUpdateCkyc,
  onBack,
  onNext,
}: Step6CkycDetailProps) {
  const ckycMutation = useGcCkycCheckMutation(policyUuid);
  const popupRef = useRef<Window | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);
  const checkedOnEntryRef = useRef(false);

  const [statusNote, setStatusNote] = useState<string>("");
  const [kycOpened, setKycOpened] = useState<boolean>(false);
  const [isRedirecting, setIsRedirecting] = useState<boolean>(false);
  const [isPollingCheck, setIsPollingCheck] = useState<boolean>(false);
  const isPollingInFlightRef = useRef(false);

  const ckycMutationRef = useRef(ckycMutation);
  ckycMutationRef.current = ckycMutation;
  const onUpdateCkycRef = useRef(onUpdateCkyc);
  onUpdateCkycRef.current = onUpdateCkyc;

  const proposalId = (ckycState.proposal_id || proposalNumber || "").trim();
  const kycUrl = (ckycState.kyc_url || "").trim();
  const returnUrl = APP_ENV.returnUrl;
  const kycCompleted = Boolean(ckycState.verified);
  const disableNext = !kycCompleted || ckycMutation.isPending || isRedirecting;

  const fetchKycDetails = useCallback(
    async (source: "mount" | "manual" | "callback") => {
      setStatusNote("");
      try {
        const res = await ckycMutationRef.current.mutateAsync();
        const merged: GcCkycState = {
          ...res,
          proposal_id: res.proposal_id || proposalId || undefined,
        };
        onUpdateCkycRef.current(merged);

        if (merged.verified) {
          setKycOpened(false);
          if (source === "callback") {
            toast.success("KYC verification completed successfully");
          } else {
            toast.success("KYC verification already completed");
          }
        } else if (source === "callback") {
          setKycOpened(false);
          toast.error("KYC verification not completed. Please try again.");
        }
      } catch (err: any) {
        setStatusNote(err?.message || "Unable to fetch CKYC details.");
      }
    },
    [proposalId]
  );

  // Silent background check used by polling, popup-close detection, and tab refocus
  const runSilentPollCheck = useCallback(async () => {
    if (
      isPollingInFlightRef.current ||
      ckycMutationRef.current.isPending ||
      kycCompleted
    ) {
      return;
    }

    isPollingInFlightRef.current = true;
    setIsPollingCheck(true);
    try {
      const res = await fetchGcCkycStatusAndLink(policyUuid);
      const merged: GcCkycState = {
        ...res,
        proposal_id: res.proposal_id || proposalId || undefined,
      };

      if (merged.verified) {
        onUpdateCkycRef.current(merged);
        setKycOpened(false);
        if (popupRef.current && !popupRef.current.closed) {
          popupRef.current.close();
        }
        popupRef.current = null;
        toast.success("KYC verification completed successfully");
      }
    } catch {
      // Keep polling quietly on transient errors
    } finally {
      isPollingInFlightRef.current = false;
      setIsPollingCheck(false);
    }
  }, [policyUuid, proposalId, kycCompleted]);

  // Automatically fetch Step 6 CKYC details on entry unless policy is already completed
  useEffect(() => {
    if (!isPolicyCompleted && !checkedOnEntryRef.current) {
      checkedOnEntryRef.current = true;
      void fetchKycDetails("mount");
    }
  }, [isPolicyCompleted, fetchKycDetails]);

  // Listen for KYC_CALLBACK postMessage from return URL origin & clean up popup on unmount
  useEffect(() => {
    let expectedOrigin = "";
    try {
      expectedOrigin = new URL(returnUrl).origin;
    } catch {
      expectedOrigin = "";
    }

    const handleMessage = (event: MessageEvent) => {
      if (!expectedOrigin || event.origin !== expectedOrigin) return;

      const payload = event.data;
      if (
        !payload ||
        typeof payload !== "object" ||
        payload.type !== "KYC_CALLBACK"
      ) {
        return;
      }

      if (popupRef.current && !popupRef.current.closed) {
        popupRef.current.close();
      }
      popupRef.current = null;
      setIsRedirecting(false);

      const statusVal = String(payload.status ?? "").toLowerCase();
      if (statusVal === "success") {
        void fetchKycDetails("callback");
      } else {
        setKycOpened(false);
        onUpdateCkycRef.current({
          ...ckycState,
          verified: false,
          status: "FAILED",
        });
        toast.error("KYC verification not completed. Please try again.");
      }
    };

    window.addEventListener("message", handleMessage);
    return () => {
      window.removeEventListener("message", handleMessage);
    };
  }, [returnUrl, fetchKycDetails, ckycState]);

  // Poll CKYC status & watch popup close / tab focus after Start CKYC Verification is opened
  useEffect(() => {
    if (!kycOpened || kycCompleted) return;

    // Watch for manual popup closure and check immediately
    const popupWatchInterval = window.setInterval(() => {
      if (popupRef.current && popupRef.current.closed) {
        popupRef.current = null;
        void runSilentPollCheck();
      }
    }, 500);

    // Periodic silent polling every 4 seconds while verification is pending
    const pollInterval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void runSilentPollCheck();
      }
    }, 4000);

    // Immediate check when returning focus from popup or _blank tab
    const handleReturnFocus = () => {
      if (document.visibilityState === "visible") {
        void runSilentPollCheck();
      }
    };

    window.addEventListener("focus", handleReturnFocus);
    document.addEventListener("visibilitychange", handleReturnFocus);

    return () => {
      window.clearInterval(popupWatchInterval);
      window.clearInterval(pollInterval);
      window.removeEventListener("focus", handleReturnFocus);
      document.removeEventListener("visibilitychange", handleReturnFocus);
    };
  }, [kycOpened, kycCompleted, runSilentPollCheck]);

  // Close any open KYC popup when leaving Step 6
  useEffect(() => {
    return () => {
      if (popupRef.current && !popupRef.current.closed) {
        popupRef.current.close();
      }
      popupRef.current = null;
    };
  }, []);

  const handleStartKyc = () => {
    if (!kycUrl) {
      toast.error(
        "CKYC verification link is not available yet. Click Refresh Status."
      );
      return;
    }
    if (!proposalId) {
      toast.error(
        "Proposal ID is missing. Click Refresh Status to reload CKYC details."
      );
      return;
    }
    if (!formRef.current) return;

    setIsRedirecting(true);
    setKycOpened(true);

    const width = 900;
    const height = 700;
    const left = Math.max(0, Math.round((window.screen.width - width) / 2));
    const top = Math.max(0, Math.round((window.screen.height - height) / 2));

    const popup = window.open(
      "",
      "kycPopup",
      `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`
    );

    if (!popup || popup.closed || typeof popup.closed === "undefined") {
      formRef.current.target = "_blank";
      formRef.current.submit();
      toast.info("Popup blocked — opened CKYC verification in a new tab.");
      setTimeout(() => setIsRedirecting(false), 600);
      return;
    }

    popupRef.current = popup;
    formRef.current.target = "kycPopup";
    formRef.current.submit();
    setTimeout(() => setIsRedirecting(false), 600);
  };

  return (
    <div className="space-y-3.5 sm:space-y-4">
      <BrandLoaderOverlay
        open={ckycMutation.isPending}
        text="Hold on Fetching KYC url..."
        subtext="Checking Generali Central CKYC verification status"
      />

      {/* Hidden POST Form for Generali Central CKYC Portal */}
      <form
        ref={formRef}
        action={kycUrl || undefined}
        method="POST"
        className="hidden"
        aria-hidden="true"
      >
        <input type="hidden" name="VISoF_KYC_Req_No" value={proposalId} />
        <input type="hidden" name="IC_KYC_No" value={proposalId} />
        <input type="hidden" name="VISoF_Return_URL" value={returnUrl} />
      </form>

      {/* Page Section Heading */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-0.5">
        <div className="space-y-0.5">
          <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-[#C83E4D] dark:text-rose-400">
            CKYC Verification
          </h2>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            Complete your Know Your Customer verification to proceed.
          </p>
        </div>

        {/* Generali Central Brand Badge */}
        <div className="inline-flex w-fit items-center gap-2 rounded-xl border border-[#C83E4D]/20 bg-[var(--surface)] px-3 py-1.5 shadow-2xs dark:border-rose-800/50">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icons/gc_logo.png"
            alt="Generali Central"
            className="h-5 w-auto object-contain"
          />
          <span className="text-[11px] font-bold tracking-wide text-[#A32937] dark:text-rose-300">
            Generali Central
          </span>
        </div>
      </div>

      {/* Main CKYC Card */}
      <Card className="overflow-hidden rounded-2xl border border-[var(--border)] border-t-4 border-t-[#C83E4D] bg-[var(--surface)] shadow-2xs">
        {/* Top Status Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C83E4D]/15 bg-[#FDF2F4]/45 px-4 py-2.5 sm:px-6 sm:py-3 dark:border-rose-900/40 dark:bg-rose-950/20">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "h-2 w-2 rounded-full bg-[#C83E4D]",
                !kycCompleted && "animate-pulse"
              )}
            />
            <span className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.12em] text-[var(--text-secondary)]">
              KYC Status —{" "}
              <span className="text-[#A32937] dark:text-rose-300">
                {kycCompleted ? "✓ Verified" : "Pending"}
              </span>
            </span>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            isLoading={ckycMutation.isPending}
            onClick={() => void fetchKycDetails("manual")}
            className="h-8 gap-1.5 border-[#C83E4D]/30 bg-[var(--surface)] text-xs font-semibold text-[#A32937] hover:bg-[#FDF2F4] hover:border-[#C83E4D]/55 dark:border-rose-800/50 dark:text-rose-300 dark:hover:bg-rose-950/35"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh Status
          </Button>
        </div>

        <CardContent className="p-4 sm:p-6 2xl:p-8 space-y-5 sm:space-y-6">
          {kycCompleted ? (
            <div className="mx-auto max-w-2xl flex flex-col items-center text-center space-y-6 py-2 sm:py-4">
              {/* Animated Hero Status matching Proof of Payment */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: "easeOut" }}
                className="flex flex-col items-center space-y-2.5"
              >
                <AnimatedScallopedSuccessBadge isSuccess />

                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.14, duration: 0.3 }}
                  className="space-y-1.5 max-w-md px-1"
                >
                  <h3 className="text-lg sm:text-xl font-extrabold tracking-tight text-[#A32937] dark:text-rose-300">
                    CKYC Verification Completed
                  </h3>
                  <p className="text-xs sm:text-[13px] leading-relaxed text-[var(--text-secondary)]">
                    Your Know Your Customer verification has been verified with
                    Generali Central. You can proceed to the Proposal Preview.
                  </p>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.22, duration: 0.25 }}
                  className="pt-0.5"
                >
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C83E4D]/25 bg-[#FDF2F4] px-3.5 py-1 text-xs font-bold text-[#A32937] dark:border-rose-800/50 dark:bg-rose-950/40 dark:text-rose-300">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#C83E4D]" />
                    CKYC Verified Successfully
                  </span>
                </motion.div>
              </motion.div>

              {/* Verified Documents & Proposal ID Card */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.24, duration: 0.35, ease: "easeOut" }}
                className="w-full overflow-hidden rounded-xl border border-[#C83E4D]/20 bg-[var(--surface)] text-left shadow-2xs dark:border-rose-900/50"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#C83E4D]/15 bg-[#FDF2F4]/85 px-4 py-2.5 sm:px-5 dark:border-rose-900/40 dark:bg-rose-950/30">
                  <p className="text-[11px] sm:text-xs font-extrabold uppercase tracking-wider text-[#A32937] dark:text-rose-300">
                    Verified Documents
                  </p>
                  {proposalId && (
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#C83E4D]/25 bg-[var(--surface)] px-2.5 py-0.5 text-[11px] font-mono font-bold text-[var(--text-primary)] dark:border-rose-800/60">
                      <span className="text-[#A32937] dark:text-rose-300 font-sans font-semibold">
                        Proposal ID:
                      </span>
                      {proposalId}
                    </span>
                  )}
                </div>

                <div className="p-4 sm:p-5 space-y-3 bg-[#FDF2F4]/35 dark:bg-rose-950/15">
                  <ul className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {CKYC_READY_ITEMS.map((item, idx) => (
                      <motion.li
                        key={item}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          delay: 0.28 + idx * 0.06,
                          duration: 0.25,
                          ease: "easeOut",
                        }}
                        className="flex items-center gap-2 rounded-lg border border-[#C83E4D]/20 bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] shadow-2xs dark:border-rose-800/50"
                      >
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#C83E4D] text-white">
                          <Check className="h-3 w-3 stroke-[2.5]" />
                        </span>
                        <span>{item}</span>
                      </motion.li>
                    ))}
                  </ul>

                  {ckycState.ckyc_number && (
                    <p className="pt-1 text-xs font-mono font-semibold text-[var(--text-primary)] break-all">
                      CKYC #: {ckycState.ckyc_number}
                    </p>
                  )}
                </div>
              </motion.div>
            </div>
          ) : (
            <div className="mx-auto max-w-2xl flex flex-col items-center text-center space-y-5 py-1 sm:py-3">
              {/* Centered Brand Shield Badge */}
              <div className="relative flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-full border border-[#C83E4D]/25 bg-[#FDF2F4] text-[#C83E4D] shadow-2xs dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300">
                <ShieldCheck className="h-7 w-7 sm:h-8 sm:w-8" />
              </div>

              {/* Heading & Description */}
              <div className="space-y-1.5 max-w-md px-1">
                <h3 className="text-base sm:text-lg font-extrabold text-[#A32937] dark:text-rose-300">
                  CKYC Verification Pending
                </h3>
                <p className="text-xs sm:text-[13px] leading-relaxed text-[var(--text-secondary)]">
                  Click below to start your KYC verification. You will be
                  redirected to Generali Central&apos;s portal to upload your
                  Aadhaar, PAN &amp; photo.
                </p>
                {statusNote && (
                  <p className="pt-1 text-xs font-medium text-[var(--error)]">
                    {statusNote}
                  </p>
                )}
              </div>

              {/* KEEP THESE READY Box */}
              <div className="w-full rounded-xl border border-[#C83E4D]/20 bg-[#FDF2F4]/40 p-4 sm:p-5 text-left space-y-3 dark:border-rose-800/45 dark:bg-rose-950/20">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#A32937] dark:text-rose-300">
                    Keep These Ready
                  </p>
                  {proposalId && (
                    <span className="inline-flex items-center rounded-md border border-[#C83E4D]/20 bg-[var(--surface)] px-2 py-0.5 text-[11px] font-mono font-semibold text-[#A32937] dark:border-rose-800/50 dark:text-rose-300">
                      Ref: {proposalId}
                    </span>
                  )}
                </div>

                <ul className="space-y-2.5">
                  {CKYC_READY_ITEMS.map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-2.5 text-xs sm:text-[13px] font-medium text-[var(--text-primary)]"
                    >
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#C83E4D]/25 bg-[var(--surface)] text-[#C83E4D] dark:border-rose-800/60 dark:bg-rose-950/45 dark:text-rose-300">
                        <Check className="h-3 w-3 stroke-[2.5]" />
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Full-width Generali Central Brand CTA Button */}
              <Button
                type="button"
                onClick={handleStartKyc}
                disabled={ckycMutation.isPending || isRedirecting}
                isLoading={isRedirecting}
                className="w-full h-11 sm:h-12 rounded-xl gap-2 bg-gradient-to-r from-[#A32937] to-[#C83E4D] text-sm font-bold text-white shadow-sm hover:from-[#8F212E] hover:to-[#B53240]"
              >
                <ExternalLink className="h-4 w-4 shrink-0" />
                Start CKYC Verification
              </Button>

              {kycOpened && (
                <div className="inline-flex flex-wrap items-center justify-center gap-1.5 rounded-lg border border-[#C83E4D]/20 bg-[#FDF2F4]/60 px-3 py-1.5 text-[11px] text-[var(--text-secondary)] dark:border-rose-800/50 dark:bg-rose-950/25">
                  {isPollingCheck ? (
                    <Loader2 className="h-3 w-3 animate-spin text-[#C83E4D] shrink-0" />
                  ) : (
                    <span className="h-1.5 w-1.5 rounded-full bg-[#C83E4D] animate-pulse shrink-0" />
                  )}
                  <span>
                    {isPollingCheck
                      ? "Checking CKYC verification status..."
                      : "Auto-checking CKYC status every 4s after completion."}
                  </span>
                  <button
                    type="button"
                    onClick={() => void fetchKycDetails("manual")}
                    className="font-semibold text-[#C83E4D] hover:underline cursor-pointer dark:text-rose-300"
                  >
                    Check Now
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Footer Navigation */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5 pt-4 border-t border-[var(--border-light)]">
            <Button
              type="button"
              variant="outline"
              disabled={ckycMutation.isPending || isRedirecting}
              onClick={onBack}
              className="w-full sm:w-auto gap-1.5 hover:border-[#C83E4D]/40 hover:bg-[#FDF2F4]/50 hover:text-[#A32937] dark:hover:bg-rose-950/30 dark:hover:text-rose-300"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>

            <Button
              type="button"
              disabled={disableNext}
              onClick={onNext}
              className="w-full sm:w-auto gap-2 bg-gradient-to-r from-[#A32937] to-[#C83E4D] text-white hover:from-[#8F212E] hover:to-[#B53240]"
            >
              Next: Proposal Preview
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
