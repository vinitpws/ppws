"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PolicyAnimatedLogo } from "@/components/policy/gc/steps/policy-details/gc-policy-animated-logo";
import { inr } from "@/components/policy/gc/steps/policy-details/gc-policy-shared";
import {
  copyPolicyText,
  extractFibeEsStatus,
  getPaymentGatewayStatusTone,
  resolvePaymentGatewayStatus,
} from "@/helpers/policy.helper";
import { useGcProposalQuery } from "@/queries/policy/gc-proposal.queries";
import { getBajajProposalById } from "@/queries/policy/bajaj-proposal.queries";
import { getRiskManagerNameByUuid } from "@/queries/policy/policy.queries";
import type { GcProposalRecord } from "@/types/gc-proposal";
import type { BajajProposalRecord } from "@/types/bajaj-proposal";
import { isValidUuid } from "@/lib/regex";
import {
  CheckCircle2,
  Clock,
  Copy,
  Landmark,
  Loader2,
  ReceiptText,
  UserCheck,
  X,
} from "lucide-react";

function sanitizeDisplayValue(value: unknown): string {
  const s = String(value ?? "").trim();
  if (!s || isValidUuid(s)) return "";
  return s;
}

export function GcPaymentGatewayBadge({
  paymentType,
  brand = "gc",
}: {
  paymentType?: string | null;
  brand?: "gc" | "bajaj";
}) {
  const mode = String(paymentType || "PAYU").toUpperCase();
  const isBajaj = brand === "bajaj";
  const pillBorderBg = isBajaj
    ? "border-[#0277BD]/25 bg-[#EAF3FA] dark:border-sky-800/60 dark:bg-sky-950/35"
    : "border-[#C83E4D]/25 bg-[#FDF2F4] dark:border-rose-800/60 dark:bg-rose-950/35";
  const accentText = isBajaj
    ? "text-[#01579B] dark:text-sky-300"
    : "text-[#A32937] dark:text-rose-300";

  if (mode === "FIBE") {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold tracking-tight ${pillBorderBg} ${accentText}`}
      >
        <Landmark className="h-3 w-3" />
        fibe
      </span>
    );
  }

  if (mode === "PAYU") {
    return (
      <span
        className={`inline-flex items-center gap-0.5 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold tracking-tight text-[var(--text-primary)] ${pillBorderBg}`}
      >
        <span>Pay</span>
        <span className={isBajaj ? "text-[#0277BD] dark:text-sky-300" : "text-[#C83E4D] dark:text-rose-300"}>
          U
        </span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold tracking-tight ${pillBorderBg} ${accentText}`}
    >
      {mode}
    </span>
  );
}

function formatPaymentDateTime(raw?: string | null): string {
  if (!raw) return "—";
  const dt = new Date(String(raw).trim());
  if (Number.isNaN(dt.getTime())) return String(raw);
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
 * 12-point scalloped / starburst outer seal rotating smoothly around a centered
 * brand logo emblem (matching Step 9) with an animated verification checkmark.
 */
export function AnimatedScallopedSuccessBadge({
  isSuccess,
  brand = "gc",
}: {
  isSuccess: boolean;
  brand?: "gc" | "bajaj";
}) {
  const isBajaj = brand === "bajaj";

  if (isSuccess) {
    return (
      <PolicyAnimatedLogo
        accentColor={isBajaj ? "#0277BD" : "#C83E4D"}
        scallopColor={isBajaj ? "#BAE6FD" : "#FADCE0"}
        logoSrc={isBajaj ? "/icons/BAJAJ.jpeg" : "/icons/gc_logo.png"}
        logoAlt={isBajaj ? "Bajaj General" : "Generali Central"}
      />
    );
  }

  // Pending state: 12-point scalloped seal in amber
  const points: string[] = [];
  const spikes = 12;
  const outerR = 47;
  const innerR = 39.5;
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (Math.PI * i) / spikes - Math.PI / 2;
    const x = 50 + r * Math.cos(angle);
    const y = 50 + r * Math.sin(angle);
    points.push(`${x.toFixed(2)},${y.toFixed(2)}`);
  }

  return (
    <div className="relative flex h-24 w-24 items-center justify-center select-none">
      <motion.span
        aria-hidden="true"
        animate={{ scale: [0.95, 1.12, 0.95], opacity: [0.25, 0.06, 0.25] }}
        transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
        className="absolute inset-1 rounded-full bg-amber-500/25"
      />
      <motion.svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        initial={{ scale: 0.6, opacity: 0, rotate: -30 }}
        animate={{ scale: 1, opacity: 1, rotate: 360 }}
        transition={{
          scale: { type: "spring", stiffness: 240, damping: 18 },
          opacity: { duration: 0.25 },
          rotate: { duration: 18, repeat: Infinity, ease: "linear" },
        }}
        className="absolute inset-0 h-full w-full"
      >
        <polygon
          points={points.join(" ")}
          fill="#FEF3C7"
          strokeLinejoin="round"
        />
      </motion.svg>
      <motion.div
        initial={{ scale: 0.55, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: 0.08, type: "spring", stiffness: 280, damping: 18 }}
        className="relative z-10 flex h-14 w-14 items-center justify-center rounded-full border-2 border-amber-400/50 bg-white p-1.5 shadow-sm dark:bg-[var(--surface)]"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={isBajaj ? "/icons/BAJAJ.jpeg" : "/icons/gc_logo.png"}
          alt={isBajaj ? "Bajaj General" : "Generali Central"}
          className="h-9 w-9 rounded-full object-contain"
        />
        <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-amber-500 text-white shadow-xs dark:border-[var(--surface)]">
          <Clock className="h-3 w-3" />
        </span>
      </motion.div>
    </div>
  );
}

function ReceiptRow({
  label,
  value,
  mono = false,
  highlight = false,
  copyable = false,
  dashed = false,
  customValue,
  brand = "gc",
}: {
  label: string;
  value?: string | null;
  mono?: boolean;
  highlight?: boolean;
  copyable?: boolean;
  dashed?: boolean;
  customValue?: React.ReactNode;
  brand?: "gc" | "bajaj";
}) {
  const display = value && value.trim() ? value.trim() : "—";
  const isBajaj = brand === "bajaj";

  return (
    <div
      className={`flex items-center justify-between gap-3 py-3 text-xs ${dashed
        ? "border-b border-dashed border-[var(--border)]"
        : "border-b border-[var(--border-light)] last:border-b-0"
        }`}
    >
      <span className="text-[var(--text-secondary)] shrink-0">{label}</span>
      <div className="flex items-center gap-1.5 min-w-0 text-right">
        {customValue ? (
          customValue
        ) : (
          <span
            className={
              highlight
                ? isBajaj
                  ? "text-sm font-extrabold text-[#0277BD] dark:text-sky-300 tabular-nums"
                  : "text-sm font-extrabold text-[#C83E4D] dark:text-rose-300 tabular-nums"
                : mono
                  ? "font-mono font-semibold text-[var(--text-primary)] break-all"
                  : "font-semibold text-[var(--text-primary)] break-words"
            }
          >
            {display}
          </span>
        )}
        {copyable && display !== "—" && (
          <button
            type="button"
            onClick={() => void copyPolicyText(display, label)}
            className={`shrink-0 rounded p-0.5 text-[var(--text-muted)] hover:bg-[var(--background)] cursor-pointer ${
              isBajaj ? "hover:text-[#0277BD]" : "hover:text-[#C83E4D]"
            }`}
            title={`Copy ${label}`}
          >
            <Copy className="h-3 w-3" />
          </button>
        )}
      </div>
    </div>
  );
}

export interface GcPaymentProofModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  proposal?: GcProposalRecord | null;
  bajajProposal?: BajajProposalRecord | null;
  brand?: "gc" | "bajaj";
  policyUuid?: string;
  riskManagerName?: string;
  isLoading?: boolean;
}

function extractRiskManagerText(val: unknown): string {
  if (!val) return "";
  if (typeof val === "string") return sanitizeDisplayValue(val.replace(/\s+/g, " "));
  if (typeof val === "object") {
    const obj = val as Record<string, unknown>;
    const combined = [obj.first_name, obj.middle_name, obj.last_name]
      .filter((p) => typeof p === "string" && p.trim())
      .join(" ");
    if (combined) return sanitizeDisplayValue(combined.replace(/\s+/g, " "));
    return sanitizeDisplayValue(
      String(obj.name || obj.full_name || obj.rm_name || "").replace(/\s+/g, " ")
    );
  }
  return "";
}

export function GcPaymentProofModal({
  open,
  onOpenChange,
  proposal: propProposal,
  bajajProposal,
  brand: explicitBrand,
  policyUuid,
  riskManagerName: explicitRiskManagerName,
  isLoading: externalLoading = false,
}: GcPaymentProofModalProps) {
  const pathname = usePathname() || "";

  const isBajajIntent =
    explicitBrand === "bajaj" ||
    Boolean(bajajProposal) ||
    /bajaj/i.test(pathname);
  const shouldFetchGc = Boolean(
    open && !propProposal && !bajajProposal && policyUuid && !isBajajIntent
  );
  const shouldFetchBajaj = Boolean(
    open && !propProposal && !bajajProposal && policyUuid && isBajajIntent
  );

  const query = useGcProposalQuery(policyUuid || "", shouldFetchGc);
  const bajajQuery = useQuery({
    queryKey: ["bajaj-proposal", policyUuid || ""],
    queryFn: () => getBajajProposalById(policyUuid || ""),
    enabled: shouldFetchBajaj,
    staleTime: 30_000,
  });

  const gcProposal = propProposal ?? query.data ?? null;
  const resolvedBajajProposal = bajajProposal ?? bajajQuery.data ?? null;
  const activeProposal = resolvedBajajProposal || gcProposal;
  const isLoading =
    externalLoading ||
    (shouldFetchGc && query.isLoading) ||
    (shouldFetchBajaj && bajajQuery.isLoading);

  const raw = activeProposal?.raw || {};
  const step1 = gcProposal?.step1 || resolvedBajajProposal?.step1;
  const step3 = gcProposal?.step3 || resolvedBajajProposal?.step3;
  const step41 = gcProposal?.step41 || resolvedBajajProposal?.step41;
  const receipt = gcProposal?.payment_receipt;
  const issuance = gcProposal?.issuance;

  const isBajaj =
    isBajajIntent ||
    /bajaj/i.test(`${raw?.insurance_company_name || ""} ${step3?.company_name || ""} ${pathname}`);
  const activeBrand: "gc" | "bajaj" = isBajaj ? "bajaj" : "gc";

  const insuranceCompanyName =
    String(
      raw?.insurance_company_name ||
      step3?.company_name ||
      (isBajaj ? "Bajaj General Insurance" : "Generali Central")
    ).trim() || (isBajaj ? "Bajaj General Insurance" : "Generali Central");

  const isGeneraliCentral =
    !isBajaj &&
    /generali|gc|fg\s*health|future/i.test(
      `${insuranceCompanyName} ${raw?.company_type || ""} ${step3?.product_name || ""
      } ${pathname}`
    );

  const paymentType = String(
    raw?.payment_type ||
    step41?.payment_type ||
    receipt?.payment_mode ||
    (isBajaj ? "BAGIC" : "PAYU")
  ).toUpperCase();
  const isFibe = paymentType === "FIBE";

  const fibeEsStatus = extractFibeEsStatus(
    raw,
    step41,
    receipt as Record<string, any> | undefined,
    activeProposal as Record<string, any> | undefined
  );
  const paymentStatus = resolvePaymentGatewayStatus(
    paymentType,
    raw?.payment_status || activeProposal?.payment_status,
    "SUCCESS",
    fibeEsStatus
  );
  const isSuccess = getPaymentGatewayStatusTone(paymentStatus) !== "warning";

  const customerName =
    String(
      raw?.customer_name ||
      receipt?.customer_name ||
      issuance?.client_name ||
      [step1?.first_name, step1?.middle_name, step1?.last_name]
        .filter(Boolean)
        .join(" ") ||
      "—"
    ).trim() || "—";

  const paidAmount =
    Number(
      raw?.payment_amount ??
      receipt?.amount ??
      (gcProposal
        ? gcProposal.step41?.premium_amount
        : resolvedBajajProposal?.step41?.premium_amount) ??
      raw?.total_payable_premium ??
      raw?.basic_premium ??
      0
    ) || 0;

  const basicPremium = Number(raw?.basic_premium ?? paidAmount) || 0;

  const transactionId = sanitizeDisplayValue(
    raw?.transaction_id ||
      step41?.transaction_id ||
      receipt?.transaction_id ||
      resolvedBajajProposal?.bajaj_qno ||
      ""
  );

  const pgRefId = sanitizeDisplayValue(
    raw?.pg_transaction_id ||
      raw?.fg_transaction_id ||
      receipt?.gateway_id ||
      raw?.bajaj_json_policy?.bajaj_qno ||
      ""
  );

  const proposalOrPolicyNo = sanitizeDisplayValue(
    issuance?.policy_number ||
      resolvedBajajProposal?.policy_number ||
      raw?.policy_number ||
      step41?.policy_number ||
      activeProposal?.proposal_number ||
      raw?.proposal_id ||
      receipt?.proposal_number ||
      ""
  );

  const paymentDateFormatted = formatPaymentDateTime(
    raw?.payment_date || receipt?.paid_at
  );

  const directRiskManager =
    extractRiskManagerText(raw?.risk_manager) ||
    extractRiskManagerText(raw?.risk_manager_name) ||
    extractRiskManagerText(raw?.rm_name) ||
    extractRiskManagerText(raw?.assigned_rm) ||
    extractRiskManagerText(raw?.proposer?.risk_manager) ||
    extractRiskManagerText(gcProposal?.step1?.rm_name) ||
    extractRiskManagerText(resolvedBajajProposal?.step1?.risk_manager_name) ||
    extractRiskManagerText(
      explicitRiskManagerName && explicitRiskManagerName !== "—"
        ? explicitRiskManagerName
        : ""
    );

  const resolvedRmUuid = String(
    raw?.risk_manager_uuid ||
      raw?.rm_uuid ||
      raw?.proposer?.risk_manager_uuid ||
      gcProposal?.step1?.rm_uuid ||
      resolvedBajajProposal?.step1?.risk_manager_uuid ||
      ""
  ).trim();

  const rmLookupQuery = useQuery({
    queryKey: ["leader", "risk-manager-detail", resolvedRmUuid],
    enabled: Boolean(open && !directRiskManager && resolvedRmUuid),
    staleTime: 10 * 60 * 1000,
    retry: false,
    queryFn: () => getRiskManagerNameByUuid(resolvedRmUuid),
  });

  const riskManager = sanitizeDisplayValue(
    directRiskManager || String(rmLookupQuery.data || "").trim()
  );

  const fibeIsDisbursed =
    String(fibeEsStatus || "").toUpperCase() === "ES_DISBURSED" ||
    String(raw?.fibe_order_status || "").toUpperCase() === "DISBURSED";
  const fibeOrderStatus = fibeIsDisbursed
    ? "DISBURSED"
    : "Disbursement Pending";
  const fibeLoanId = sanitizeDisplayValue(
    raw?.fibe_loan_id ||
      gcProposal?.step41?.loan_id ||
      resolvedBajajProposal?.step41?.customer_ref_id ||
      ""
  );
  const fibeTxnId = sanitizeDisplayValue(
    raw?.fibe_transaction_id || transactionId || ""
  );
  const fibeOrderId = sanitizeDisplayValue(
    raw?.fibe_order_id ||
      raw?.fibe_application_no ||
      gcProposal?.step41?.order_id ||
      ""
  );
  const fibeCustomerRefId = sanitizeDisplayValue(
    raw?.fibe_customer_refid || raw?.customer_ref_id || ""
  );
  const fibeEmiAmount =
    raw?.fibe_emi_amount || step41?.emi_amount || "";
  const fibeEmiTenure =
    raw?.fibe_emi_tenure || step41?.emi_tenure || "";
  const fibeDownPayment =
    raw?.fibe_downpayment_amount || step41?.downpayment_amount || "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        hideCloseButton
        className="sm:max-w-[600px] p-0 overflow-visible bg-[var(--surface)]"
      >
        <DialogClose
          aria-label="Close"
          className="absolute -top-3 -right-3 z-20 flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] shadow-md transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </DialogClose>

        <DialogHeader className="sr-only">
          <DialogTitle>Proof of Payment</DialogTitle>
          <DialogDescription>
            Payment receipt and uploaded screenshot verification
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl py-16 px-6">
            <Loader2
              className={`h-8 w-8 animate-spin ${
                isBajaj ? "text-[#0277BD]" : "text-[#C83E4D]"
              }`}
            />
            <p className="text-sm font-semibold text-[var(--text-secondary)]">
              Loading payment details...
            </p>
          </div>
        ) : (
          <div className="max-h-[88dvh] sm:max-h-[85vh] overflow-y-auto rounded-2xl">
            {/* Centered Clean White Receipt Header */}
            <div className="border-b border-[var(--border-light)] bg-[var(--surface)] px-4 sm:px-6 pt-6 pb-5 sm:pb-6 text-center">
              {/* Centered Brand Logo Pill */}
              <div className="flex justify-center mb-4">
                {isGeneraliCentral ? (
                  <div className="inline-flex items-center gap-2 rounded-xl border border-[#C83E4D]/25 bg-[var(--surface)] px-3 py-1.5 shadow-2xs">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/icons/gc_logo.png"
                      alt="Generali Central"
                      className="h-6 w-auto object-contain"
                    />
                    <span className="text-xs font-bold text-[#A32937] dark:text-rose-300">
                      {insuranceCompanyName}
                    </span>
                  </div>
                ) : isBajaj ? (
                  <div className="inline-flex items-center gap-2 rounded-xl border border-[#0277BD]/25 bg-[var(--surface)] px-3 py-1.5 shadow-2xs">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/icons/BAJAJ.jpeg"
                      alt="Bajaj General"
                      className="h-6 w-auto rounded object-contain"
                    />
                    <span className="text-xs font-bold text-[#01579B] dark:text-sky-300">
                      {insuranceCompanyName}
                    </span>
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] shadow-2xs">
                    <ReceiptText className="h-4 w-4 text-[#C83E4D]" />
                    <span>{insuranceCompanyName}</span>
                  </div>
                )}
              </div>

              {/* Rotating Scalloped Success Emblem + Amount + Client */}
              <div className="flex flex-col items-center space-y-2">
                <AnimatedScallopedSuccessBadge
                  isSuccess={isSuccess}
                  brand={activeBrand}
                />

                <h2
                  className={`text-lg font-extrabold tracking-tight ${
                    isBajaj
                      ? "text-[#0277BD] dark:text-sky-300"
                      : "text-[#C83E4D] dark:text-rose-300"
                  }`}
                >
                  {isSuccess ? "Payment Successful!" : "Payment Pending"}
                </h2>

                <p className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)] tabular-nums">
                  {inr(paidAmount)}
                </p>

                <p className="text-xs text-[var(--text-secondary)]">
                  Payment for client{" "}
                  <span className="font-bold text-[var(--text-primary)] uppercase">
                    {customerName}
                  </span>
                </p>

                <div className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-light)] bg-[var(--surface-muted)]/70 px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)]">
                  <UserCheck
                    className={`h-3.5 w-3.5 shrink-0 ${
                      isBajaj
                        ? "text-[#0277BD] dark:text-sky-400"
                        : "text-[#C83E4D] dark:text-rose-400"
                    }`}
                  />
                  <span>Risk Manager:</span>
                  <span className="font-bold text-[var(--text-primary)]">
                    {riskManager || "—"}
                  </span>
                </div>

                <span
                  className={`mt-1 inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold ${
                    isFibe && !fibeIsDisbursed
                      ? "border-amber-200 bg-amber-50 text-[#B76E12] dark:border-amber-800/60 dark:bg-amber-950/35 dark:text-amber-300"
                      : !isSuccess
                        ? "border-amber-200 bg-amber-50 text-[#B76E12] dark:border-amber-800/60 dark:bg-amber-950/35 dark:text-amber-300"
                        : isBajaj
                          ? "bg-[#EAF3FA] border-[#0277BD]/20 text-[#01579B] dark:border-sky-800/60 dark:bg-sky-950/35 dark:text-sky-300"
                          : "bg-[#FDF2F4] border-[#C83E4D]/20 text-[#C83E4D] dark:border-rose-800/60 dark:bg-rose-950/35 dark:text-rose-300"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      (isFibe && !fibeIsDisbursed) || !isSuccess
                        ? "bg-amber-500"
                        : isBajaj
                          ? "bg-[#0277BD]"
                          : "bg-[#C83E4D]"
                    }`}
                  />
                  {isFibe
                    ? fibeOrderStatus
                    : isSuccess
                      ? "Payment Completed Successfully"
                      : paymentStatus}
                </span>
              </div>
            </div>

            {/* Clean Divider-Separated Receipt Details */}
            <div className="px-4 sm:px-6 py-4 space-y-4">
              {isFibe ? (
                <>
                  {/* 4-Column Fibe EMI Summary Strip */}
                  <div
                    className={`grid grid-cols-2 sm:grid-cols-4 gap-2.5 rounded-xl border p-3 text-center ${
                      isBajaj
                        ? "border-[#0277BD]/20 bg-[#EAF3FA]/50 dark:border-sky-800/50 dark:bg-sky-950/20"
                        : "border-[#C83E4D]/20 bg-[#FDF2F4]/50 dark:border-rose-800/50 dark:bg-rose-950/20"
                    }`}
                  >
                    <div>
                      <p className="text-[10px] font-semibold uppercase text-[var(--text-muted)]">
                        PREMIUM AMOUNT
                      </p>
                      <p className="mt-0.5 text-xs font-extrabold text-[var(--text-primary)] tabular-nums">
                        {inr(basicPremium)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase text-[var(--text-muted)]">
                        MONTHLY EMI
                      </p>
                      <p
                        className={`mt-0.5 text-xs font-extrabold tabular-nums ${
                          isBajaj
                            ? "text-[#0277BD] dark:text-sky-300"
                            : "text-[#C83E4D] dark:text-rose-300"
                        }`}
                      >
                        {fibeEmiAmount ? inr(fibeEmiAmount) : "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase text-[var(--text-muted)]">
                        TENURE
                      </p>
                      <p className="mt-0.5 text-xs font-extrabold text-[var(--text-primary)] tabular-nums">
                        {fibeEmiTenure ? `${fibeEmiTenure}mo` : "—"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold uppercase text-[var(--text-muted)]">
                        DOWN PAYMENT
                      </p>
                      <p className="mt-0.5 text-xs font-extrabold text-[var(--text-primary)] tabular-nums">
                        {fibeDownPayment !== ""
                          ? inr(fibeDownPayment)
                          : "₹0.00"}
                      </p>
                    </div>
                  </div>

                  {/* Fibe Detail Rows */}
                  <div>
                    <ReceiptRow
                      brand={activeBrand}
                      label="Insurance Company"
                      value={insuranceCompanyName}
                    />
                    <ReceiptRow
                      brand={activeBrand}
                      label="Loan ID"
                      value={fibeLoanId}
                      mono
                      copyable
                    />
                    <ReceiptRow
                      brand={activeBrand}
                      label="Transaction ID"
                      value={fibeTxnId}
                      mono
                      copyable
                      dashed
                    />
                    <ReceiptRow
                      brand={activeBrand}
                      label="Order ID"
                      value={fibeOrderId}
                      mono
                      copyable
                    />
                    <ReceiptRow
                      brand={activeBrand}
                      label="Customer Ref ID"
                      value={fibeCustomerRefId}
                      mono
                      copyable
                      dashed
                    />
                    <ReceiptRow
                      brand={activeBrand}
                      label="Approved On"
                      value={paymentDateFormatted}
                    />
                    <ReceiptRow
                      brand={activeBrand}
                      label="Risk Manager"
                      value={riskManager}
                    />
                  </div>
                </>
              ) : (
                /* Standard / PayU / BAGIC Detail Rows */
                <div>
                  <ReceiptRow
                    brand={activeBrand}
                    label="Status"
                    customValue={
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                          !isSuccess
                            ? "border-amber-200 bg-amber-50 text-[#B76E12] dark:border-amber-800/60 dark:bg-amber-950/35 dark:text-amber-300"
                            : isBajaj
                              ? "bg-[#EAF3FA] border-[#0277BD]/20 text-[#01579B] dark:border-sky-800/60 dark:bg-sky-950/35 dark:text-sky-300"
                              : "bg-[#FDF2F4] border-[#C83E4D]/20 text-[#C83E4D] dark:border-rose-800/60 dark:bg-rose-950/35 dark:text-rose-300"
                        }`}
                      >
                        {!isSuccess ? (
                          <Clock className="h-3 w-3" />
                        ) : (
                          <CheckCircle2 className="h-3 w-3" />
                        )}
                        {isSuccess ? "Success" : paymentStatus}
                      </span>
                    }
                  />
                  <ReceiptRow
                    brand={activeBrand}
                    label="Insurance Company"
                    value={insuranceCompanyName}
                  />
                  <ReceiptRow
                    brand={activeBrand}
                    label="Transaction ID"
                    value={transactionId}
                    mono
                    copyable
                    dashed
                  />
                  <ReceiptRow
                    brand={activeBrand}
                    label="Amount Paid"
                    value={inr(paidAmount)}
                    highlight
                  />
                  <ReceiptRow
                    brand={activeBrand}
                    label="PG / Ref ID"
                    value={pgRefId}
                    mono
                    copyable
                  />
                  <ReceiptRow
                    brand={activeBrand}
                    label="Proposal / Policy No."
                    value={proposalOrPolicyNo}
                    mono
                    copyable
                  />
                  <ReceiptRow
                    brand={activeBrand}
                    label="Date & Time"
                    value={paymentDateFormatted}
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
