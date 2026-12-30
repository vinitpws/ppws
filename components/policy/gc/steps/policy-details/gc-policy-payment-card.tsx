"use client";

import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import { GcDocumentPreviewCard } from "@/components/policy/gc/steps/policy-details/gc-document-preview-card";
import { GcPaymentGatewayBadge } from "@/components/policy/gc/steps/policy-details/gc-payment-proof-modal";
import {
  DetailField,
  inr,
} from "@/components/policy/gc/steps/policy-details/gc-policy-shared";
import {
  copyPolicyText,
  extractFibeEsStatus,
  getPaymentGatewayStatusTone,
  resolvePaymentGatewayStatus,
} from "@/helpers/policy.helper";
import type {
  GcStep2AddressValues,
  GcStep41Values,
} from "@/types/gc-proposal";
import {
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  MapPin,
  ReceiptText,
} from "lucide-react";

interface GcPolicyPaymentAndAddressSectionProps {
  step2: GcStep2AddressValues;
  step41: GcStep41Values;
  raw: Record<string, any>;
  paymentMode: string;
  paymentStatus: string;
  paymentAmount: number;
  transactionId: string;
  paymentDate: string;
  paymentScreenshotUrl: string;
  onPreview: (url: string, title: string) => void;
  onOpenPaymentProof: () => void;
}

export function GcPolicyPaymentAndAddressSection({
  step2,
  step41,
  raw,
  paymentMode,
  paymentStatus,
  paymentAmount,
  transactionId,
  paymentDate,
  paymentScreenshotUrl,
  onPreview,
  onOpenPaymentProof,
}: GcPolicyPaymentAndAddressSectionProps) {
  const fibeEsStatus = extractFibeEsStatus(raw, step41);
  const resolvedPaymentStatus = resolvePaymentGatewayStatus(
    paymentMode,
    paymentStatus,
    "SUCCESS",
    fibeEsStatus
  );
  const paymentStatusTone = getPaymentGatewayStatusTone(resolvedPaymentStatus);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
      {/* Address Card */}
      <Card className="lg:col-span-5 border-[var(--border)] bg-[var(--surface)] shadow-2xs">
        <CardHeader className="border-b border-[var(--border)] px-4 py-3 sm:px-5 sm:py-3.5">
          <CardTitle className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FDF2F4] text-[#C83E4D] dark:bg-rose-950/40 dark:text-rose-300">
              <MapPin className="h-4 w-4" />
            </span>
            Residential &amp; Work Address
          </CardTitle>
        </CardHeader>
        <CardContent className="p-3.5 sm:p-5 space-y-3.5 sm:space-y-4">
          <div className="rounded-xl border border-[#C83E4D]/20 bg-[#FDF2F4]/40 p-3.5 space-y-1 dark:border-rose-800/40 dark:bg-rose-950/15">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#C83E4D]">
              Residential Address
            </p>
            <p className="text-xs font-semibold text-[var(--text-primary)]">
              {[step2.home.flat_house_no, step2.home.area, step2.home.landmark]
                .filter(Boolean)
                .join(", ") || "—"}
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              {[step2.home.city, step2.home.state, step2.home.pincode]
                .filter(Boolean)
                .join(", ") || "—"}
            </p>
          </div>

          <div className="rounded-xl border border-[var(--border-light)] bg-[var(--background)] p-3.5 space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Work Address
            </p>
            <p className="text-xs font-semibold text-[var(--text-primary)]">
              {[step2.work.flat_house_no, step2.work.area, step2.work.landmark]
                .filter(Boolean)
                .join(", ") || "—"}
            </p>
            <p className="text-xs text-[var(--text-secondary)]">
              {[step2.work.city, step2.work.state, step2.work.pincode]
                .filter(Boolean)
                .join(", ") || "—"}
            </p>
          </div>

          {(step2.reference_name || step2.reference_mobile) && (
            <div className="rounded-xl border border-[var(--border-light)] bg-[var(--background)] p-3.5 grid grid-cols-2 gap-3">
              <DetailField
                label="Reference Name"
                value={step2.reference_name}
              />
              <DetailField
                label="Reference Mobile"
                value={step2.reference_mobile}
                mono
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Payment & Payment Proof Card */}
      <Card className="lg:col-span-7 border-[var(--border)] bg-[var(--surface)] shadow-2xs">
        <CardHeader className="border-b border-[var(--border)] px-4 py-3 sm:px-5 sm:py-3.5 flex flex-wrap flex-row items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FDF2F4] text-[#C83E4D] dark:bg-rose-950/40 dark:text-rose-300">
              <CreditCard className="h-4 w-4" />
            </span>
            Payment Details
          </CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <GcPaymentGatewayBadge paymentType={paymentMode} />
            <TagBadge tone={paymentStatusTone}>
              {paymentStatusTone === "warning" ? (
                <Clock className="h-3 w-3 mr-1" />
              ) : (
                <CheckCircle2 className="h-3 w-3 mr-1" />
              )}
              {resolvedPaymentStatus}
            </TagBadge>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onOpenPaymentProof}
              className="h-7 gap-1.5 border-[#C83E4D]/35 bg-[#FDF2F4] px-2.5 text-[11px] font-bold text-[#C83E4D] hover:bg-[#FDE8EB] dark:border-rose-800/60 dark:bg-rose-950/35 dark:text-rose-300"
            >
              <ReceiptText className="h-3 w-3" />
              Payment Proof
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-3.5 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
          {/* Payment Details Grid */}
          <div className="md:col-span-7 rounded-xl border border-[var(--border-light)] bg-[var(--background)] p-4 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border-light)]">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Paid Amount
                </p>
                <p className="mt-0.5 text-2xl font-extrabold text-[#A32937] dark:text-rose-300 tabular-nums">
                  {inr(paymentAmount)}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C83E4D]/25 bg-[#FDF2F4] px-3 py-1 text-xs font-bold text-[#A32937] dark:border-rose-800/60 dark:bg-rose-950/35 dark:text-rose-300">
                <ReceiptText className="h-3.5 w-3.5" />
                {paymentMode}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div className="col-span-2">
                <p className="text-[11px] font-medium text-[var(--text-muted)]">
                  Transaction ID
                </p>
                <div className="mt-1 flex items-center justify-between gap-2 rounded-lg border border-[var(--border-light)] bg-[var(--surface)] px-2.5 py-1.5">
                  <span className="font-mono text-xs font-bold text-[var(--text-primary)] truncate">
                    {transactionId || "—"}
                  </span>
                  {transactionId && (
                    <button
                      type="button"
                      onClick={() =>
                        void copyPolicyText(transactionId, "Transaction ID")
                      }
                      className="shrink-0 rounded p-1 text-[var(--text-muted)] hover:bg-[var(--background)] hover:text-[#C83E4D] cursor-pointer"
                      title="Copy Transaction ID"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <DetailField label="Payment Date" value={paymentDate} />
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[var(--text-muted)]">
                  Payment Gateway Status
                </p>
                <div className="mt-1">
                  <TagBadge tone={paymentStatusTone} dot>
                    {resolvedPaymentStatus}
                  </TagBadge>
                </div>
              </div>
              <DetailField
                label="Risk Manager"
                value={
                  (typeof raw?.risk_manager === "string"
                    ? raw.risk_manager
                    : raw?.risk_manager?.name) ||
                  raw?.risk_manager_name ||
                  raw?.rm_name ||
                  "—"
                }
              />

              {paymentMode === "FIBE" && (
                <>
                  <DetailField
                    label="Fibe Order ID"
                    value={step41.order_id || raw?.fibe_order_id}
                    mono
                  />
                  <DetailField
                    label="Fibe Loan ID"
                    value={step41.loan_id || raw?.fibe_loan_id}
                    mono
                  />
                  <DetailField
                    label="EMI / Tenure"
                    value={
                      step41.emi_amount || raw?.fibe_emi_amount
                        ? `${inr(step41.emi_amount || raw?.fibe_emi_amount)} × ${step41.emi_tenure || raw?.fibe_emi_tenure || "—"
                        }m`
                        : "—"
                    }
                  />
                  <DetailField
                    label="Down Payment"
                    value={
                      step41.downpayment_amount || raw?.fibe_downpayment_amount
                        ? inr(
                          step41.downpayment_amount ||
                          raw?.fibe_downpayment_amount
                        )
                        : "—"
                    }
                  />
                </>
              )}
            </div>
          </div>

          {/* Visual Payment Proof Card */}
          <div className="md:col-span-5 flex flex-col">
            <GcDocumentPreviewCard
              title="Payment Proof"
              badge={paymentMode}
              iconType="check"
              numberLabel="TXN ID"
              numberValue={transactionId || "—"}
              copyLabel="Transaction ID"
              imageUrl={paymentScreenshotUrl}
              onPreview={onPreview}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
