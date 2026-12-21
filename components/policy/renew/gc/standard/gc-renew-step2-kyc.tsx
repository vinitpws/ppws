"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BrandLoaderOverlay } from "@/components/ui/dual-ring-loader";
import { AnimatedScallopedSuccessBadge } from "@/components/policy/gc/steps/policy-details/gc-payment-proof-modal";
import {
  getGcRenewDetailsApi,
  getGcRenewKycUrlApi,
  refreshGcSessionMeApi,
} from "@/queries/policy/gc-renew.queries";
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
import { toast } from "sonner";

interface GcRenewStep2KycProps {
  policyUuid: string;
  proposalNumber?: string;
  ckycState: GcCkycState;
  onUpdateCkyc: (next: GcCkycState) => void;
  onBack: () => void;
  onNext: () => void;
}

const CKYC_ITEMS = ["Aadhaar Card", "PAN Card", "Recent Photograph"] as const;

export function GcRenewStep2Kyc({
  policyUuid,
  proposalNumber,
  ckycState,
  onUpdateCkyc,
  onBack,
  onNext,
}: GcRenewStep2KycProps) {
  const popupRef = useRef<Window | null>(null);
  const initCalledRef = useRef(false);
  const inFlightRef = useRef(false);
  const onUpdateCkycRef = useRef(onUpdateCkyc);
  onUpdateCkycRef.current = onUpdateCkyc;

  const [isInitializing, setIsInitializing] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  const [kycOpened, setKycOpened] = useState(false);
  const [statusNote, setStatusNote] = useState("");

  const kycCompleted = Boolean(ckycState.verified);
  const kycUrl = (ckycState.kyc_url || "").trim();
  const proposalId = (ckycState.proposal_id || proposalNumber || "").trim();

  const checkKycStatus = useCallback(
    async (notify = false) => {
      if (!policyUuid || inFlightRef.current) return false;
      inFlightRef.current = true;
      setIsCheckingStatus(true);
      try {
        const details = await getGcRenewDetailsApi(policyUuid);
        const verified = Boolean(
          details.record.ckyc_verified ||
            details.raw?.is_kyc_done ||
            details.raw?.is_kyc_verified
        );
        const merged: GcCkycState = {
          verified,
          status: verified ? "VERIFIED" : kycUrl ? "PENDING" : "NOT_STARTED",
          kyc_url: details.record.ckyc.kyc_url || kycUrl || undefined,
          proposal_id:
            details.record.ckyc.proposal_id || proposalId || undefined,
          ckyc_number: details.record.ckyc.ckyc_number,
        };
        onUpdateCkycRef.current(merged);

        if (verified) {
          if (popupRef.current && !popupRef.current.closed) {
            popupRef.current.close();
          }
          popupRef.current = null;
          setKycOpened(false);
          if (notify) toast.success("CKYC verification completed!");
          return true;
        }
        if (notify) {
          toast.info("CKYC is still pending. Please finish verification in the popup.");
        }
        return false;
      } catch (err: any) {
        if (notify) {
          toast.error(err?.message || "Failed to check KYC status.");
        }
        return false;
      } finally {
        inFlightRef.current = false;
        setIsCheckingStatus(false);
      }
    },
    [policyUuid, kycUrl, proposalId]
  );

  // Refresh session, check existing policy details for is_kyc_done, and call getRenewKYCurl
  useEffect(() => {
    if (!policyUuid || initCalledRef.current) return;
    initCalledRef.current = true;

    const initMount = async () => {
      setIsInitializing(true);
      setStatusNote("");
      try {
        await refreshGcSessionMeApi().catch(() => null);
        const [detailsRes, renewKycRes] = await Promise.all([
          getGcRenewDetailsApi(policyUuid).catch(() => null),
          getGcRenewKycUrlApi(policyUuid).catch((err: any) => {
            setStatusNote(err?.message || "Unable to fetch CKYC portal link.");
            return null;
          }),
        ]);

        const alreadyVerified = Boolean(
          detailsRes?.record.ckyc_verified ||
            detailsRes?.raw?.is_kyc_done ||
            detailsRes?.raw?.is_kyc_verified ||
            renewKycRes?.verified
        );

        onUpdateCkycRef.current({
          verified: alreadyVerified,
          status: alreadyVerified
            ? "VERIFIED"
            : renewKycRes?.kyc_url || detailsRes?.record.ckyc.kyc_url
              ? "PENDING"
              : "NOT_STARTED",
          kyc_url:
            renewKycRes?.kyc_url || detailsRes?.record.ckyc.kyc_url || undefined,
          proposal_id:
            renewKycRes?.proposal_id ||
            detailsRes?.record.ckyc.proposal_id ||
            proposalId ||
            undefined,
          ckyc_number:
            renewKycRes?.ckyc_number || detailsRes?.record.ckyc.ckyc_number,
        });
      } finally {
        setIsInitializing(false);
      }
    };

    void initMount();
  }, [policyUuid, proposalId]);

  // Poll every 5s while KYC popup is open
  useEffect(() => {
    if (!kycOpened || kycCompleted) return;
    const interval = window.setInterval(() => {
      if (popupRef.current?.closed) {
        setKycOpened(false);
        void checkKycStatus(true);
        return;
      }
      void checkKycStatus(false);
    }, 5000);

    return () => window.clearInterval(interval);
  }, [kycOpened, kycCompleted, checkKycStatus]);

  // Listen for KYC_CALLBACK postMessage from popup
  useEffect(() => {
    const allowedOrigins = new Set<string>(
      typeof window !== "undefined" ? [window.location.origin] : []
    );
    if (kycUrl) {
      try {
        allowedOrigins.add(new URL(kycUrl).origin);
      } catch {
        // Ignore malformed URL
      }
    }

    const onMessage = (event: MessageEvent) => {
      if (event.origin && !allowedOrigins.has(event.origin)) return;
      const data = event.data;
      if (!data || typeof data !== "object") return;
      if (data.type === "KYC_CALLBACK") {
        if (popupRef.current && !popupRef.current.closed) {
          popupRef.current.close();
        }
        popupRef.current = null;
        setKycOpened(false);

        if (
          String(data.status || "").toLowerCase() === "success" ||
          data.is_kyc_done === true
        ) {
          onUpdateCkycRef.current({
            ...ckycState,
            verified: true,
            status: "VERIFIED",
          });
          toast.success("CKYC verification completed!");
        } else {
          void checkKycStatus(true);
        }
      }
    };

    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [kycUrl, ckycState, checkKycStatus]);

  // Open popup immediately on click, resolve KYC_URL if needed, and navigate popup
  const handleStartKyc = async () => {
    const w = 900;
    const h = 700;
    const left = Math.max(0, (window.screen.width - w) / 2);
    const top = Math.max(0, (window.screen.height - h) / 2);
    const popup = window.open(
      "about:blank",
      "generaliKycWindow",
      `width=${w},height=${h},left=${left},top=${top},scrollbars=yes,resizable=yes`
    );
    popupRef.current = popup;

    let resolvedUrl = kycUrl;
    if (!resolvedUrl) {
      setIsInitializing(true);
      try {
        const res = await getGcRenewKycUrlApi(policyUuid);
        onUpdateCkycRef.current({ ...res });
        if (res.verified) {
          popup?.close();
          toast.success("CKYC already verified!");
          return;
        }
        resolvedUrl = (res.kyc_url || "").trim();
      } catch (err: any) {
        popup?.close();
        toast.error(err?.message || "Failed to fetch CKYC link.");
        return;
      } finally {
        setIsInitializing(false);
      }
    }

    if (!resolvedUrl) {
      popup?.close();
      toast.error("KYC URL was not returned by the server.");
      return;
    }

    if (popup && !popup.closed) {
      popup.location.href = resolvedUrl;
      setKycOpened(true);
      toast.info("CKYC portal opened. Polling status every 5 seconds.");
    } else {
      window.location.href = resolvedUrl;
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <BrandLoaderOverlay
        open={isInitializing}
        text="Preparing CKYC Verification..."
        subtext="Fetching CKYC link and verifying proposal status"
      />

      <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
        <CardContent className="p-5 sm:p-8 space-y-6">
          {kycCompleted ? (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mx-auto max-w-xl flex flex-col items-center text-center space-y-3 py-4"
            >
              <AnimatedScallopedSuccessBadge isSuccess />
              <h3 className="text-xl font-extrabold text-[#A32937] dark:text-rose-300">
                CKYC Verification Completed!
              </h3>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                Your renewal customer identity verification is verified. Proceed to Payment to complete this renewal.
              </p>
              {ckycState.ckyc_number && (
                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-mono font-bold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/35 dark:text-emerald-300">
                  CKYC No: {ckycState.ckyc_number}
                </span>
              )}
            </motion.div>
          ) : (
            <div className="mx-auto max-w-2xl space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-2xl border border-[#C83E4D]/20 bg-[#FDF2F4]/60 p-4 sm:p-5 dark:border-rose-800/40 dark:bg-rose-950/20">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#C83E4D] text-white shadow-xs">
                  <ShieldCheck className="h-6 w-6" />
                </span>
                <div className="space-y-1">
                  <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                    Complete CKYC Verification
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                    Open the Generali Central CKYC portal in a secure popup to verify identity before payment.
                  </p>
                  {proposalId && (
                    <p className="text-[11px] font-mono font-semibold text-[#A32937] dark:text-rose-300">
                      Proposal ID: {proposalId}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {CKYC_ITEMS.map((item) => (
                  <div
                    key={item}
                    className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-xs font-semibold text-[var(--text-primary)]"
                  >
                    <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>

              {statusNote && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                  {statusNote}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <Button
                  type="button"
                  variant="crimson"
                  onClick={() => void handleStartKyc()}
                  disabled={isInitializing}
                  className="gap-2 font-semibold"
                >
                  <ExternalLink className="h-4 w-4" />
                  {kycOpened ? "Re-Open CKYC Portal" : "Start CKYC Verification"}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void checkKycStatus(true)}
                  disabled={isCheckingStatus}
                  className="gap-2"
                >
                  {isCheckingStatus ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <RefreshCw className="h-4 w-4" />
                  )}
                  Check Status
                </Button>
              </div>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-4 border-t border-[var(--border)]">
            <Button type="button" variant="outline" onClick={onBack} className="gap-1.5">
              <ArrowLeft className="h-4 w-4" />
              Previous Step
            </Button>

            <Button
              type="button"
              variant="crimson"
              disabled={!kycCompleted}
              onClick={onNext}
              className="gap-2 font-semibold"
            >
              Proceed to Payment
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
