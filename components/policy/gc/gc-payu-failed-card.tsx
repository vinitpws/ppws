"use client";

import React from "react";
import { AlertTriangle, RefreshCw, XCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/lib/formatters/currency";
import type { GcPayuFailureDetails } from "@/types/gc-proposal";

interface GcPayuFailedCardProps {
  details: GcPayuFailureDetails;
  onRetry: () => void;
  retryLabel?: string;
  compact?: boolean;
}

/**
 * Shared Payment Failed card displaying PayU / FG gateway callback parameters
 * (TID, PGID/WS_P_ID, ProposalNumber, Amount, Date & Time, Risk Manager) and
 * a Try Again reset button.
 */
export function GcPayuFailedCard({
  details,
  onRetry,
  retryLabel = "Try Again",
  compact = false,
}: GcPayuFailedCardProps) {
  const formattedAmount = formatCurrency(
    details.amount || 0,
    "INR",
    "en-IN",
    "₹0.00"
  );

  const showZeroRefHint =
    details.pgId === "—" &&
    (details.wsPId === "0" || details.responseStatus.toLowerCase() === "error");

  return (
    <Card className="overflow-hidden rounded-2xl border border-rose-200 bg-[var(--surface)] shadow-md dark:border-rose-900/60">
      <div className="h-1.5 w-full bg-gradient-to-r from-[#A32937] via-red-600 to-[#C83E4D]" />

      <CardContent className={compact ? "p-4 sm:p-5 space-y-4" : "p-5 sm:p-7 space-y-5"}>
        {/* Header with status badges */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-red-200 bg-red-50 text-red-600 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-400">
              <XCircle className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base sm:text-lg font-extrabold text-[var(--text-primary)]">
                  Payment Failed
                </h3>
                <Badge className="bg-red-600 hover:bg-red-600 text-white border-0 text-[11px] font-bold px-2.5 py-0.5">
                  Failed
                </Badge>
                {details.responseStatus && (
                  <Badge
                    variant="outline"
                    className="border-rose-300 bg-rose-50 text-[#9F2432] font-mono text-[11px] font-semibold dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
                  >
                    Response: {details.responseStatus}
                  </Badge>
                )}
              </div>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                {details.reason ||
                  "Gateway returned an error (Response=Error). Please try again."}
              </p>
            </div>
          </div>
        </div>

        {/* Gateway returned details grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 rounded-xl border border-[var(--border-light)] bg-[var(--background)]/80 p-3.5 sm:p-4 text-xs">
          <div>
            <p className="text-[11px] text-[var(--text-muted)]">
              Transaction ID (TID)
            </p>
            <p className="mt-0.5 font-mono font-bold text-[var(--text-primary)] break-all">
              {details.transactionId || "—"}
            </p>
          </div>

          <div>
            <p className="text-[11px] text-[var(--text-muted)]">
              PG / Ref ID (PGID / WS_P_ID)
            </p>
            <p className="mt-0.5 font-mono font-semibold text-[var(--text-primary)] break-all">
              {details.pgId || "—"}
              {showZeroRefHint && (
                <span className="ml-1.5 text-[10px] font-normal text-[var(--text-muted)]">
                  (Not confirmed by gateway)
                </span>
              )}
            </p>
          </div>

          <div>
            <p className="text-[11px] text-[var(--text-muted)]">Proposal Number</p>
            <p className="mt-0.5 font-mono font-semibold text-[var(--text-primary)] break-all">
              {details.proposalNumber || "—"}
            </p>
          </div>

          <div>
            <p className="text-[11px] text-[var(--text-muted)]">Amount</p>
            <p className="mt-0.5 font-bold text-[#C83E4D] dark:text-rose-300 tabular-nums">
              {formattedAmount}
            </p>
          </div>

          <div>
            <p className="text-[11px] text-[var(--text-muted)]">Date &amp; Time</p>
            <p className="mt-0.5 font-medium text-[var(--text-primary)]">
              {details.occurredAt || "—"}
            </p>
          </div>

          {details.riskManager && (
            <div>
              <p className="text-[11px] text-[var(--text-muted)]">Risk Manager</p>
              <p className="mt-0.5 font-semibold text-[var(--text-primary)] truncate">
                {details.riskManager}
              </p>
            </div>
          )}
        </div>

        {/* Helpful notice + Retry action */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/80 px-3 py-2 text-[11.5px] text-amber-800 dark:border-amber-800/50 dark:bg-amber-950/30 dark:text-amber-300">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
            <span>
              No valid PG confirmation was received. Click Try Again to generate a fresh Transaction ID and retry checkout.
            </span>
          </div>

          <Button
            type="button"
            onClick={onRetry}
            className="w-full sm:w-auto shrink-0 gap-2 bg-gradient-to-r from-[#A32937] to-[#C83E4D] text-white font-semibold hover:from-[#8F212E] hover:to-[#B53240]"
          >
            <RefreshCw className="h-4 w-4" />
            {retryLabel}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
