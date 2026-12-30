"use client";

import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import { BajajFilePreviewDialog } from "@/components/policy/bajaj/steps/bajaj-file-upload-field";
import { ActiveRiderBadgesRow } from "@/components/policy/bajaj/steps/bajaj-active-rider-badges";
import { BajajMemberNonStpSummaryBox } from "@/components/policy/bajaj/steps/bajaj-nonstp-summary-box";
import { extractActiveRiders } from "@/components/policy/bajaj/bajaj-rider.utils";
import {
  computeBajajAge,
  detectIsBajajPlan9,
  extractPremiums,
  formatBajajDatePartsDmy,
  getBajajMemberFullName,
} from "@/components/policy/bajaj/bajaj-proposal.utils";
import { formatCurrency } from "@/lib/formatters/currency";
import { copyPolicyText } from "@/helpers/policy.helper";
import {
  checkQuoteExpiry,
  extractUpdatedAtFromPolicyPayload,
} from "@/helpers/quoteExpiryUtils";
import type { BajajProposalRecord } from "@/types/bajaj-proposal";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Edit3,
  Eye,
  FileCheck2,
  Shield,
  UserCheck,
  Users,
} from "lucide-react";

interface BajajStep7PreviewProps {
  proposal: BajajProposalRecord;
  onGoToStep4: () => void;
  onBack: () => void;
  onGenerateGateway: () => Promise<void>;
  isGenerating: boolean;
}

function inr(val: number): string {
  return formatCurrency(val, "INR", "en-IN", "₹0.00");
}

export function BajajStep7Preview({
  proposal,
  onGoToStep4,
  onBack,
  onGenerateGateway,
  isGenerating,
}: BajajStep7PreviewProps) {
  const [openSections, setOpenSections] = useState({
    proposer: true,
    plan: true,
    members: true,
  });
  const [copiedId, setCopiedId] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<{
    url: string;
    title: string;
  } | null>(null);

  const breakdown =
    proposal.step5_data ??
    extractPremiums(proposal.raw, {
      termYears: proposal.step3.pre_installment,
      sumInsured: proposal.members[0]?.sum_insured,
      subProductName: proposal.step3.sub_product_name,
    });

  const quotationNo =
    breakdown.quotationNo || proposal.bajaj_qno || proposal.step3.bajaj_qno || "—";
  const isPlan9 = detectIsBajajPlan9(proposal.step3.sub_product_name);
  const quoteExpiry = checkQuoteExpiry(
    extractUpdatedAtFromPolicyPayload(proposal)
  );

  const toggle = (key: keyof typeof openSections) =>
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Status Header Banner */}
      <Card className="overflow-hidden border-[#BFDBFE] bg-[var(--surface)] shadow-2xs dark:border-sky-900/50">
        <CardContent className="bg-gradient-to-br from-[#0277BD] via-[#0266A4] to-[#01579B] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 text-white">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <FileCheck2 className="h-5 w-5 text-white" />
              <h2 className="text-base font-bold text-white">
                Step 7 — Bajaj Proposal Preview
              </h2>
              <span
                className={
                  proposal.is_kyc_done || proposal.step6.verified
                    ? "rounded-full bg-[#16845B] px-2.5 py-0.5 text-[11px] font-bold text-white"
                    : "rounded-full bg-[#FACC15] px-2.5 py-0.5 text-[11px] font-bold text-[#173F5F]"
                }
              >
                {proposal.is_kyc_done || proposal.step6.verified ? "KYC Verified" : "KYC Pending"}
              </span>
              {isPlan9 && (
                <span className="rounded-full bg-[#FACC15] px-2.5 py-0.5 text-[11px] font-bold text-[#173F5F]">
                  Plan 9
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-sky-100">
              <span>
                Quotation:{" "}
                <strong className="font-mono text-white">{quotationNo}</strong>
              </span>
              {quotationNo !== "—" && (
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await copyPolicyText(quotationNo, "Quotation No");
                    if (ok) {
                      setCopiedId(true);
                      setTimeout(() => setCopiedId(false), 1500);
                    }
                  }}
                  className="text-white hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  {copiedId ? <Check className="h-3 w-3 text-[#FACC15]" /> : <Copy className="h-3 w-3" />}
                  Copy
                </button>
              )}
              <span>• Sub-Product: {proposal.step3.sub_product_name || "—"}</span>
            </div>
          </div>

          <Button
            type="button"
            size="sm"
            onClick={onGoToStep4}
            className="gap-1.5 bg-white text-[#0277BD] hover:bg-[#EAF3FA] font-semibold"
          >
            <Edit3 className="h-3.5 w-3.5" />
            GO TO STEP 4
          </Button>
        </CardContent>
      </Card>

      {quoteExpiry.isExpired && (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3.5 sm:p-4 text-xs text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <AlertTriangle className="h-4.5 w-4.5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
            <div className="space-y-0.5">
              <p className="font-bold text-amber-950 dark:text-amber-100">
                Quotation Expired (Generated on {quoteExpiry.generatedDateLabel})
              </p>
              <p className="text-amber-800 dark:text-amber-300">
                Today is {quoteExpiry.currentDateLabel}. Please move to Step 4 and recreate the quotation before proceeding to payment.
              </p>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={onGoToStep4}
            className="shrink-0 gap-1.5 bg-[#0277BD] text-white hover:bg-[#01579B] font-semibold"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Move to Step 4
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Collapsible Summary Cards */}
        <div className="lg:col-span-8 space-y-4">
          {/* Proposer & Address */}
          <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
            <CardHeader
              onClick={() => toggle("proposer")}
              className="border-b border-[var(--border)] px-4 py-3 flex flex-row items-center justify-between cursor-pointer"
            >
              <CardTitle className="flex items-center gap-2 text-sm font-bold">
                <UserCheck className="h-4 w-4 text-[#0277BD]" />
                Proposer, Address &amp; KYC Documents
              </CardTitle>
              {openSections.proposer ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </CardHeader>
            {openSections.proposer && (
              <CardContent className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <p className="text-[var(--text-muted)]">Proposer Name</p>
                  <p className="font-semibold">
                    {[
                      proposal.step1.first_name,
                      proposal.step1.middle_name,
                      proposal.step1.last_name,
                    ]
                      .filter(Boolean)
                      .join(" ") || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-[var(--text-muted)]">Mobile &amp; Email</p>
                  <p className="font-semibold">
                    +91 {proposal.step1.mobile} • {proposal.step1.company_email}
                  </p>
                </div>
                <div>
                  <p className="text-[var(--text-muted)]">Zone &amp; Pincode</p>
                  <p className="font-semibold">
                    Zone {proposal.step2.zone || "2"} • {proposal.step2.home_pincode}
                  </p>
                </div>
                <div className="sm:col-span-3">
                  <p className="text-[var(--text-muted)]">Home Address</p>
                  <p className="font-medium">
                    {[
                      proposal.step2.home_flat_no,
                      proposal.step2.home_area,
                      proposal.step2.home_landmark,
                      proposal.step2.home_city,
                      proposal.step2.home_state,
                      proposal.step2.home_pincode,
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                </div>

                {proposal.members[0] && (
                  <div className="sm:col-span-3 flex flex-wrap gap-2 pt-2 border-t border-[var(--border-light)]">
                    {proposal.members[0].aadhaar_front_url && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setPreviewDoc({
                            url: proposal.members[0].aadhaar_front_url,
                            title: "Aadhaar Front",
                          })
                        }
                        className="h-7 text-xs gap-1"
                      >
                        <Eye className="h-3 w-3" />
                        Aadhaar Front
                      </Button>
                    )}
                    {proposal.members[0].aadhaar_back_url && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setPreviewDoc({
                            url: proposal.members[0].aadhaar_back_url,
                            title: "Aadhaar Back",
                          })
                        }
                        className="h-7 text-xs gap-1"
                      >
                        <Eye className="h-3 w-3" />
                        Aadhaar Back
                      </Button>
                    )}
                    {proposal.members[0].pan_url && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setPreviewDoc({
                            url: proposal.members[0].pan_url,
                            title: "PAN Card",
                          })
                        }
                        className="h-7 text-xs gap-1"
                      >
                        <Eye className="h-3 w-3" />
                        PAN Card
                      </Button>
                    )}
                  </div>
                )}
              </CardContent>
            )}
          </Card>

          {/* Plan Specs */}
          <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
            <CardHeader
              onClick={() => toggle("plan")}
              className="border-b border-[var(--border)] px-4 py-3 flex flex-row items-center justify-between cursor-pointer"
            >
              <CardTitle className="flex items-center gap-2 text-sm font-bold">
                <Shield className="h-4 w-4 text-[#0277BD]" />
                Policy &amp; Coverage Specifications
              </CardTitle>
              {openSections.plan ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </CardHeader>
            {openSections.plan && (
              <CardContent className="p-4 space-y-3 text-xs">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <p className="text-[var(--text-muted)]">Plan Type</p>
                    <p className="font-semibold">{proposal.step1.plan_type}</p>
                  </div>
                  <div>
                    <p className="text-[var(--text-muted)]">Room Rent</p>
                    <p className="font-semibold">
                      {proposal.step3.roomRent || "Actual"}
                    </p>
                  </div>
                  <div>
                    <p className="text-[var(--text-muted)]">PED Waiting</p>
                    <p className="font-semibold">
                      {proposal.step3.ped_waiting_period} Months
                    </p>
                  </div>
                  <div>
                    <p className="text-[var(--text-muted)]">Specific Disease</p>
                    <p className="font-semibold">
                      {proposal.step3.specific_disease_waiting || "12"} Months
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-[var(--border-light)]">
                  <div>
                    <p className="text-[var(--text-muted)]">Consumables</p>
                    <p className="font-semibold">
                      {proposal.step3.consumable === "Y"
                        ? "Included"
                        : "Standard"}
                    </p>
                  </div>
                  <div>
                    <p className="text-[var(--text-muted)]">Pre / Post Hosp.</p>
                    <p className="font-semibold">
                      {proposal.step3.pre_hospitalization || "60"} /{" "}
                      {proposal.step3.post_hospitalization || "90"} Days
                    </p>
                  </div>
                  <div>
                    <p className="text-[var(--text-muted)]">Voluntary Copay</p>
                    <p className="font-semibold">
                      {proposal.step3.voluntary_co_pay
                        ? `${proposal.step3.voluntary_co_pay}%`
                        : "0%"}
                    </p>
                  </div>
                  <div>
                    <p className="text-[var(--text-muted)]">Self Covered</p>
                    <p className="font-semibold">
                      {proposal.self_covered ? "Yes" : "No (Proposer Only)"}
                    </p>
                  </div>
                </div>
              </CardContent>
            )}
          </Card>

          {/* Members */}
          <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
            <CardHeader
              onClick={() => toggle("members")}
              className="border-b border-[var(--border)] px-4 py-3 flex flex-row items-center justify-between cursor-pointer"
            >
              <CardTitle className="flex items-center gap-2 text-sm font-bold">
                <Users className="h-4 w-4 text-[#0277BD]" />
                Insured Members ({proposal.members.length})
              </CardTitle>
              {openSections.members ? (
                <ChevronUp className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </CardHeader>
            {openSections.members && (
              <CardContent className="p-4 divide-y divide-[var(--border-light)] text-xs">
                {proposal.members.map((m) => {
                  const riderBadges = m.is_proposer_only
                    ? []
                    : extractActiveRiders(
                        m,
                        proposal.raw?.members?.find(
                          (rm: any) =>
                            rm?.uuid === m.uuid ||
                            rm?.client_member_uuid === m.uuid
                        ),
                        [],
                        proposal.step3.sub_product_name
                      );
                  return (
                    <div key={m.id} className="py-3 first:pt-0 last:pb-0 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-bold text-[var(--text-primary)]">
                          {getBajajMemberFullName(m)} ({m.relation})
                        </span>
                        <div className="flex items-center gap-1.5">
                          <TagBadge tone="neutral">
                            DOB: {formatBajajDatePartsDmy(m.dob)} ({computeBajajAge(m.dob)}y)
                          </TagBadge>
                          {m.is_proposer_only ? (
                            <TagBadge tone="warning">Proposer Only</TagBadge>
                          ) : (
                            <TagBadge tone="blue">
                              SI: ₹{Number(m.sum_insured || 0).toLocaleString("en-IN")}
                            </TagBadge>
                          )}
                        </div>
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        Nominee: {m.nominee_name || "—"} ({m.nominee_relation || "—"})
                      </p>

                      {!m.is_proposer_only && (
                        <>
                          <ActiveRiderBadgesRow
                            badges={riderBadges}
                            title="Riders & Covers:"
                            compact
                          />
                          <BajajMemberNonStpSummaryBox
                            member={m}
                            rawMember={proposal.raw?.members?.find(
                              (rm: any) =>
                                rm?.uuid === m.uuid ||
                                rm?.client_member_uuid === m.uuid
                            )}
                          />
                        </>
                      )}
                    </div>
                  );
                })}
              </CardContent>
            )}
          </Card>
        </div>

        {/* Sticky Premium Summary Card */}
        <div className="lg:col-span-4">
          <div className="sticky top-4 rounded-xl border border-[#BFDBFE] bg-gradient-to-b from-[#EAF3FA]/65 to-white p-4 sm:p-5 space-y-4 dark:border-sky-900/50 dark:from-sky-950/25 dark:to-[var(--surface)]">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#0277BD] dark:text-sky-300">
              Premium Summary
            </h3>
            <div className="space-y-2 text-xs sm:text-sm">
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">Base Premium</span>
                <span className="font-semibold tabular-nums">
                  {inr(breakdown.basePremium)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-secondary)]">GST / Tax</span>
                <span className="font-semibold tabular-nums">
                  {inr(breakdown.taxAmount)}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#BFDBFE] pt-2.5 dark:border-sky-800/60">
                <span className="font-bold">Total Payable</span>
                <span className="text-lg font-black text-[#0277BD] dark:text-sky-300 tabular-nums">
                  {inr(breakdown.finalPremium)}
                </span>
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={onBack}
                className="w-full sm:w-auto gap-1.5"
              >
                <ArrowLeft className="h-4 w-4" />
                PREVIOUS
              </Button>
              <Button
                type="button"
                disabled={isGenerating}
                onClick={() => void onGenerateGateway()}
                className="w-full flex-1 gap-2 bg-gradient-to-r from-[#0277BD] to-[#01579B] text-white hover:from-[#0266A4] hover:to-[#014C86] shadow-xs"
              >
                NEXT STEP
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      <BajajFilePreviewDialog
        preview={previewDoc}
        onClose={() => setPreviewDoc(null)}
      />
    </div>
  );
}
