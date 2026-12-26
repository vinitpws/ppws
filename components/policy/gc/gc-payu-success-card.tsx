"use client";

import React from "react";
import { motion } from "motion/react";
import { CheckCircle2, Copy, UserCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { isValidUuid } from "@/lib/regex";
import { AnimatedScallopedSuccessBadge } from "@/components/policy/gc/steps/policy-details/gc-payment-proof-modal";
import { GcFirecrackerCelebration } from "@/components/policy/gc/steps/policy-details/gc-firecracker-celebration";
import { copyPolicyText } from "@/helpers/policy.helper";

export interface GcSuccessReceiptDisplay {
  customerName: string;
  amount: string | number;
  transactionId: string;
  gatewayId: string;
  proposalNumber?: string;
  paidAt: string;
  riskManager?: string;
  statusLabel?: string;
  pillText?: string;
}

interface GcPayuSuccessCardProps {
  receipt: GcSuccessReceiptDisplay;
  brand?: "gc" | "bajaj";
  celebrationKey?: number;
  title?: string;
  headerActions?: React.ReactNode;
  footer?: React.ReactNode;
  bottomNotice?: string;
}

function formatInrWholeOrDecimal(value: string | number): string {
  const num =
    typeof value === "number" ? value : Number(String(value).replace(/,/g, ""));
  if (!Number.isFinite(num)) return "₹0";
  const hasDecimals = Math.abs(num % 1) > 0.001;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(num);
}

function formatDisplayDateTime(raw?: string): string {
  if (!raw) return "—";
  const dt = new Date(raw);
  if (Number.isNaN(dt.getTime())) return raw;
  const datePart = dt.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const timePart = dt
    .toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    })
    .toLowerCase();
  return `${datePart}, ${timePart}`;
}

/**
 * Celebratory Payment Successful card + itemized PAYMENT RECEIPT summary
 * using the animated 12-point scalloped brand seal & verification badge,
 * styled brand-wise for Generali Central (#C83E4D) or Bajaj General (#0277BD).
 */
export function GcPayuSuccessCard({
  receipt,
  brand = "gc",
  celebrationKey = 0,
  title = "Payment Successful!",
  headerActions,
  footer,
  bottomNotice,
}: GcPayuSuccessCardProps) {
  const isBajaj = brand === "bajaj";
  const formattedAmount = formatInrWholeOrDecimal(receipt.amount);
  const formattedDate = formatDisplayDateTime(receipt.paidAt);
  const rawTxn = String(receipt.transactionId || "").trim();
  const cleanTxn =
    rawTxn && rawTxn !== "—" && !isValidUuid(rawTxn) ? rawTxn : "—";
  const rawPgId = String(receipt.gatewayId || "").trim();
  const cleanPgId =
    rawPgId && rawPgId !== "0" && !isValidUuid(rawPgId) ? rawPgId : "—";
  const rawProposalNo = String(receipt.proposalNumber || "").trim();
  const cleanProposalNo =
    rawProposalNo && rawProposalNo !== "—" && !isValidUuid(rawProposalNo)
      ? rawProposalNo
      : "";
  const rawRm = String(receipt.riskManager || "").trim();
  const cleanRiskManager =
    rawRm && rawRm !== "—" && !isValidUuid(rawRm) ? rawRm : "";

  return (
    <>
      {celebrationKey > 0 && (
        <GcFirecrackerCelebration triggerKey={celebrationKey} />
      )}
      <Card
        className={`overflow-hidden rounded-2xl border border-[var(--border)] border-t-4 bg-[var(--surface)] shadow-sm ${
          isBajaj ? "border-t-[#0277BD]" : "border-t-[#C83E4D]"
        }`}
      >
        {headerActions && (
          <div
            className={`flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-6 ${
              isBajaj
                ? "border-[#0277BD]/15 bg-[#EAF3FA]/45 dark:border-sky-900/40 dark:bg-sky-950/20"
                : "border-[#C83E4D]/15 bg-[#FDF2F4]/45 dark:border-rose-900/40 dark:bg-rose-950/20"
            }`}
          >
            {headerActions}
          </div>
        )}

        <CardContent className="px-4 py-7 sm:px-8 sm:py-9 space-y-7">
          {/* Centered Animated Hero Status matching Payment Proof */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="mx-auto max-w-2xl flex flex-col items-center text-center space-y-2.5"
          >
            <AnimatedScallopedSuccessBadge isSuccess brand={brand} />

            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.14, duration: 0.3 }}
              className="space-y-1"
            >
              <h2
                className={`text-xl sm:text-2xl font-extrabold tracking-tight ${
                  isBajaj
                    ? "text-[#01579B] dark:text-sky-300"
                    : "text-[#A32937] dark:text-rose-300"
                }`}
              >
                {title}
              </h2>
              <p className="text-2xl sm:text-3xl font-black tracking-tight text-[var(--text-primary)] tabular-nums">
                {formattedAmount}
              </p>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                Payment for client{" "}
                <span className="font-bold uppercase text-[var(--text-primary)]">
                  {receipt.customerName || "—"}
                </span>
              </p>

              <div className="mt-1 inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-light)] bg-[var(--surface-muted)]/70 px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)]">
                <UserCheck
                  className={`h-3.5 w-3.5 shrink-0 ${
                    isBajaj
                      ? "text-[#0277BD] dark:text-sky-400"
                      : "text-[#C83E4D] dark:text-rose-400"
                  }`}
                />
                <span>Risk Manager:</span>
                <span className="font-bold text-[var(--text-primary)]">
                  {cleanRiskManager || "—"}
                </span>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.22, duration: 0.25 }}
              className="pt-0.5"
            >
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-bold ${
                  isBajaj
                    ? "border-[#0277BD]/25 bg-[#EAF3FA] text-[#01579B] dark:border-sky-800/50 dark:bg-sky-950/40 dark:text-sky-300"
                    : "border-[#C83E4D]/25 bg-[#FDF2F4] text-[#A32937] dark:border-rose-800/50 dark:bg-rose-950/40 dark:text-rose-300"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 animate-pulse rounded-full ${
                    isBajaj ? "bg-[#0277BD]" : "bg-[#C83E4D]"
                  }`}
                />
                {receipt.pillText || "Payment already done"}
              </span>
            </motion.div>
          </motion.div>

          {/* Clean Bordered Receipt Table */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.24, duration: 0.35, ease: "easeOut" }}
            className={`mx-auto w-full max-w-2xl overflow-hidden rounded-xl border bg-[var(--surface)] shadow-2xs ${
              isBajaj
                ? "border-[#0277BD]/20 dark:border-sky-900/50"
                : "border-[#C83E4D]/20 dark:border-rose-900/50"
            }`}
          >
            {/* Receipt Table Header Strip */}
            <div
              className={`flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5 sm:px-5 ${
                isBajaj
                  ? "border-[#0277BD]/15 bg-[#EAF3FA]/85 dark:border-sky-900/40 dark:bg-sky-950/30"
                  : "border-[#C83E4D]/15 bg-[#FDF2F4]/85 dark:border-rose-900/40 dark:bg-rose-950/30"
              }`}
            >
              <span
                className={`text-[11px] sm:text-xs font-extrabold uppercase tracking-wider ${
                  isBajaj
                    ? "text-[#01579B] dark:text-sky-300"
                    : "text-[#A32937] dark:text-rose-300"
                }`}
              >
                PAYMENT RECEIPT
              </span>
              {cleanTxn !== "—" && (
                <span
                  className={`font-mono text-[11px] font-semibold ${
                    isBajaj
                      ? "text-[#01579B]/80 dark:text-sky-300/80"
                      : "text-[#A32937]/80 dark:text-rose-300/80"
                  }`}
                >
                  TXN#{cleanTxn}
                </span>
              )}
            </div>

            {/* Receipt Rows */}
            <div className="text-xs sm:text-sm">
              <div className="flex items-center justify-between gap-4 border-b border-[var(--border-light)] px-4 py-3 sm:px-5">
                <span className="text-[var(--text-secondary)]">Status</span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                    isBajaj
                      ? "border-[#0277BD]/25 bg-[#EAF3FA] text-[#01579B] dark:border-sky-800/50 dark:bg-sky-950/40 dark:text-sky-300"
                      : "border-[#C83E4D]/25 bg-[#FDF2F4] text-[#A32937] dark:border-rose-800/50 dark:bg-rose-950/40 dark:text-rose-300"
                  }`}
                >
                  <CheckCircle2
                    className={`h-3.5 w-3.5 ${
                      isBajaj ? "text-[#0277BD]" : "text-[#C83E4D]"
                    }`}
                  />
                  {receipt.statusLabel || "Success"}
                </span>
              </div>

              <div className="flex items-center justify-between gap-4 border-b border-dashed border-[var(--border)] px-4 py-3 sm:px-5">
                <span className="text-[var(--text-secondary)]">Transaction ID</span>
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="font-mono font-semibold text-[var(--text-primary)] text-right break-all">
                    {cleanTxn}
                  </span>
                  {cleanTxn !== "—" && (
                    <button
                      type="button"
                      onClick={() => void copyPolicyText(cleanTxn, "Transaction ID")}
                      className={`shrink-0 rounded p-0.5 text-[var(--text-muted)] hover:bg-[var(--background)] cursor-pointer ${
                        isBajaj ? "hover:text-[#0277BD]" : "hover:text-[#C83E4D]"
                      }`}
                      title="Copy Transaction ID"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 border-b border-[var(--border-light)] px-4 py-3 sm:px-5">
                <span className="text-[var(--text-secondary)]">Amount Paid</span>
                <span
                  className={`font-extrabold tabular-nums text-right ${
                    isBajaj
                      ? "text-[#0277BD] dark:text-sky-300"
                      : "text-[#C83E4D] dark:text-rose-300"
                  }`}
                >
                  {formattedAmount}
                </span>
              </div>

              <div className="flex items-center justify-between gap-4 border-b border-[var(--border-light)] px-4 py-3 sm:px-5">
                <span className="text-[var(--text-secondary)]">PG / Ref ID</span>
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="font-mono font-semibold text-[var(--text-primary)] text-right break-all">
                    {cleanPgId}
                  </span>
                  {cleanPgId !== "—" && (
                    <button
                      type="button"
                      onClick={() => void copyPolicyText(cleanPgId, "PG / Ref ID")}
                      className={`shrink-0 rounded p-0.5 text-[var(--text-muted)] hover:bg-[var(--background)] cursor-pointer ${
                        isBajaj ? "hover:text-[#0277BD]" : "hover:text-[#C83E4D]"
                      }`}
                      title="Copy PG / Ref ID"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {cleanProposalNo && (
                <div className="flex items-center justify-between gap-4 border-b border-[var(--border-light)] px-4 py-3 sm:px-5">
                  <span className="text-[var(--text-secondary)]">
                    Proposal Number
                  </span>
                  <span className="font-mono font-semibold text-[var(--text-primary)] text-right break-all">
                    {cleanProposalNo}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-5">
                <span className="text-[var(--text-secondary)]">Date &amp; Time</span>
                <span className="font-medium text-[var(--text-primary)] text-right">
                  {formattedDate}
                </span>
              </div>
            </div>
          </motion.div>

          {bottomNotice && (
            <div
              className={`mx-auto w-full max-w-2xl rounded-xl border px-4 py-3 text-center text-xs font-medium ${
                isBajaj
                  ? "border-[#0277BD]/20 bg-[#EAF3FA]/70 text-[#01579B] dark:border-sky-900/40 dark:bg-sky-950/30 dark:text-sky-300"
                  : "border-[#C83E4D]/20 bg-[#FDF2F4]/70 text-[#A32937] dark:border-rose-900/40 dark:bg-rose-950/30 dark:text-rose-300"
              }`}
            >
              {bottomNotice}
            </div>
          )}

          {footer && (
            <div className="pt-5 border-t border-[var(--border-light)]">
              {footer}
            </div>
          )}
        </CardContent>
      </Card>
    </>
  );
}
