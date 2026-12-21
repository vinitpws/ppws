"use client";

import React, { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import { ActiveRiderBadgesRow } from "@/components/policy/bajaj/steps/bajaj-active-rider-badges";
import { BajajMemberNonStpSummaryBox } from "@/components/policy/bajaj/steps/bajaj-nonstp-summary-box";
import { extractActiveRiders } from "@/components/policy/bajaj/bajaj-rider.utils";
import {
  computeBajajAge,
  detectIsBajajPlan9,
  extractPremiums,
  getBajajMemberFullName,
} from "@/components/policy/bajaj/bajaj-proposal.utils";
import { formatCurrency } from "@/lib/formatters/currency";
import { copyPolicyText } from "@/helpers/policy.helper";
import type {
  BajajProposalRecord,
  BajajStep5PremiumBreakdown,
} from "@/types/bajaj-proposal";
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  Check,
  Copy,
  Shield,
} from "lucide-react";

interface BajajStep5PremiumCalculationProps {
  proposal: BajajProposalRecord;
  onBackToStep4: () => void;
  onNext: () => Promise<void>;
  isLoading: boolean;
}

function inr(val: number): string {
  return formatCurrency(val, "INR", "en-IN", "₹0.00");
}

export function BajajStep5PremiumCalculation({
  proposal,
  onBackToStep4,
  onNext,
  isLoading,
}: BajajStep5PremiumCalculationProps) {
  const [copiedQno, setCopiedQno] = useState(false);
  const [cachedBreakdown, setCachedBreakdown] =
    useState<BajajStep5PremiumBreakdown | null>(null);

  useEffect(() => {
    if (proposal.step5_data) {
      setCachedBreakdown(proposal.step5_data);
      return;
    }
    if (typeof window !== "undefined") {
      try {
        const raw = sessionStorage.getItem(
          `bajaj_step5_data_${proposal.policy_uuid}`
        );
        if (raw) {
          const parsed = JSON.parse(raw);
          setCachedBreakdown(
            extractPremiums(parsed, {
              termYears: proposal.step3.pre_installment,
              sumInsured: proposal.members[0]?.sum_insured,
              subProductName: proposal.step3.sub_product_name,
            })
          );
          return;
        }
      } catch {
        // Ignore storage read errors
      }
    }
    setCachedBreakdown(
      extractPremiums(proposal.raw, {
        termYears: proposal.step3.pre_installment,
        sumInsured: proposal.members[0]?.sum_insured,
        subProductName: proposal.step3.sub_product_name,
      })
    );
  }, [proposal]);

  const breakdown =
    proposal.step5_data ??
    cachedBreakdown ??
    extractPremiums(proposal.raw, {
      termYears: proposal.step3.pre_installment,
      sumInsured: proposal.members[0]?.sum_insured,
      subProductName: proposal.step3.sub_product_name,
    });

  const quotationNo =
    breakdown.quotationNo ||
    proposal.bajaj_qno ||
    proposal.step3.bajaj_qno ||
    proposal.proposal_number ||
    "—";
  const termYears = breakdown.termYears || proposal.step3.pre_installment || "1";
  const isPlan9 =
    breakdown.isPlanNine ||
    detectIsBajajPlan9(
      proposal.step3.sub_product_name,
      proposal.step3.sub_product_uuid
    );

  const insuredMembers = proposal.members.filter(
    (m) => proposal.self_covered || !m.is_proposer_only
  );

  const handleCopyQno = async () => {
    if (!quotationNo || quotationNo === "—") return;
    const ok = await copyPolicyText(quotationNo, "Quotation No");
    if (ok) {
      setCopiedQno(true);
      setTimeout(() => setCopiedQno(false), 1500);
    }
  };

  const rows: Array<{
    label: string;
    value: number;
    tone?: "discount" | "loading" | "neutral";
    hideWhenZero?: boolean;
  }> = [
    { label: "Base Premium", value: breakdown.basePremium, tone: "neutral" },
    {
      label:
        breakdown.discountPct > 0
          ? `Discount (${breakdown.discountPct}%)`
          : "Discount",
      value: -Math.abs(breakdown.discountAmount),
      tone: "discount",
      hideWhenZero: true,
    },
    {
      label: "Medical / Risk Loading",
      value: breakdown.loadingAmount,
      tone: "loading",
      hideWhenZero: true,
    },
    {
      label: "Net Premium",
      value: breakdown.netPremium,
      tone: "neutral",
    },
    {
      label: "GST / Tax",
      value: breakdown.taxAmount,
      tone: "neutral",
    },
  ];

  const memberRowsWithMeta = insuredMembers.map((m, idx) => {
    const premRow = breakdown.members[idx];
    const age =
      premRow?.age && premRow.age !== "—"
        ? premRow.age
        : computeBajajAge(m.dob);
    const siNum =
      Number(m.sum_insured || premRow?.sumInsured || 0) || 0;
    const premNum =
      Number(m.premium || premRow?.premium || 0) || 0;
    const origMember = proposal.raw?.members?.find(
      (rm: any) =>
        (m.uuid &&
          (rm?.uuid === m.uuid || rm?.client_member_uuid === m.uuid)) ||
        rm?.relation === m.relation
    );
    const riderBadges = extractActiveRiders(
      m,
      origMember,
      [],
      proposal.step3.sub_product_name
    );
    return {
      id: m.id,
      member: m,
      name: getBajajMemberFullName(m) || premRow?.name || `Member ${idx + 1}`,
      relation: m.relation || premRow?.relation || "SELF",
      age,
      sumInsured: siNum,
      premium: premNum,
      riderBadges,
    };
  });

  return (
    <div className="space-y-4 sm:space-y-5">
      <Card className="border-[var(--border)] border-t-4 border-t-[#0277BD] bg-[var(--surface)] shadow-2xs">
        <CardHeader className="border-b border-[var(--border)] bg-gradient-to-r from-[#EAF3FA]/65 to-transparent px-4 py-3 sm:px-5 sm:py-3.5 2xl:px-6 2xl:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 dark:from-sky-950/25">
          <div className="flex flex-wrap items-center gap-2.5">
            <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-[#0277BD] dark:text-sky-300">
              <span className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAF3FA] border border-[#BFDBFE] text-[#0277BD] dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-300">
                <Calculator className="h-4 w-4" />
              </span>
              Step 5 — Premium Calculation
            </CardTitle>

            {quotationNo !== "—" && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BFDBFE] bg-[#EAF3FA] px-2.5 py-0.5 text-[11px] font-mono font-bold text-[#0277BD] dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-300">
                <span>QNO: {quotationNo}</span>
                <button
                  type="button"
                  onClick={() => void handleCopyQno()}
                  className="rounded p-0.5 hover:bg-[#0277BD]/15 cursor-pointer"
                  title="Copy Quotation Number"
                >
                  {copiedQno ? (
                    <Check className="h-3 w-3 text-[#16845B]" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                </button>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <TagBadge tone="blue">{termYears} Year(s)</TagBadge>
            <TagBadge tone={isPlan9 ? "blue" : "neutral"}>
              {isPlan9 ? "Plan 9 (MHCP)" : "Plan 1"}
            </TagBadge>
          </div>
        </CardHeader>

        <CardContent className="p-3.5 sm:p-5 2xl:p-6 space-y-4 sm:space-y-6">
          {/* 2-Column GC-Style Layout: Left Breakdown Card + Right Member Table */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 2xl:gap-6">
            {/* Left: Premium Breakdown Card */}
            <div className="lg:col-span-5 rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 sm:p-5 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                  Premium Breakdown
                </h3>

                <div className="space-y-2.5 text-xs sm:text-sm">
                  {rows
                    .filter((r) => !(r.hideWhenZero && r.value === 0))
                    .map((r) => (
                      <div
                        key={r.label}
                        className="flex items-center justify-between gap-3"
                      >
                        <span
                          className={
                            r.tone === "discount"
                              ? "text-[var(--success)] font-medium"
                              : r.tone === "loading"
                                ? "text-amber-700 dark:text-amber-400 font-medium"
                                : "text-[var(--text-body)]"
                          }
                        >
                          {r.label}
                        </span>
                        <span
                          className={
                            r.tone === "discount"
                              ? "font-bold text-[var(--success)] tabular-nums"
                              : r.tone === "loading"
                                ? "font-bold text-amber-700 dark:text-amber-400 tabular-nums"
                                : "font-semibold text-[var(--text-primary)] tabular-nums"
                          }
                        >
                          {r.value < 0
                            ? `- ${inr(Math.abs(r.value))}`
                            : inr(r.value)}
                        </span>
                      </div>
                    ))}
                </div>
              </div>

              <div className="rounded-xl border border-[#BFDBFE] dark:border-sky-900/50 bg-[#EAF3FA] dark:bg-sky-950/35 p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-2.5">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-primary)]">
                    Final Payable Premium
                  </p>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Inclusive of GST &amp; loadings
                  </p>
                </div>
                <span className="text-xl sm:text-2xl font-extrabold text-[#0277BD] dark:text-sky-300 tabular-nums">
                  {inr(breakdown.finalPremium)}
                </span>
              </div>
            </div>

            {/* Right: Per-Insured Member Breakdown Table */}
            <div className="lg:col-span-7 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
              <div className="border-b border-[var(--border)] px-3.5 py-2.5 sm:px-4 sm:py-3 flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                  Per-Insured Member Breakdown
                </h3>
                <TagBadge tone="blue">{memberRowsWithMeta.length} Insured</TagBadge>
              </div>

              {/* Mobile Card List */}
              <div className="sm:hidden divide-y divide-[var(--border-light)]">
                {memberRowsWithMeta.length === 0 ? (
                  <div className="py-8 text-center text-xs text-[var(--text-muted)]">
                    Insured member breakdown will appear here.
                  </div>
                ) : (
                  memberRowsWithMeta.map((row) => (
                    <div key={row.id} className="p-3.5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                          {row.name}
                        </span>
                        <TagBadge tone="neutral">{row.relation}</TagBadge>
                      </div>
                      <div className="grid grid-cols-3 gap-2 text-[11px]">
                        <div className="rounded-lg bg-[var(--background)] px-2.5 py-1.5">
                          <p className="text-[10px] text-[var(--text-muted)]">
                            Age
                          </p>
                          <p className="font-semibold text-[var(--text-primary)]">
                            {row.age}
                          </p>
                        </div>
                        <div className="rounded-lg bg-[var(--background)] px-2.5 py-1.5">
                          <p className="text-[10px] text-[var(--text-muted)]">
                            Sum Insured
                          </p>
                          <p className="font-semibold tabular-nums text-[var(--text-primary)]">
                            {inr(row.sumInsured)}
                          </p>
                        </div>
                        <div className="rounded-lg bg-[var(--background)] px-2.5 py-1.5">
                          <p className="text-[10px] text-[var(--text-muted)]">
                            Premium
                          </p>
                          <p className="font-bold tabular-nums text-[#0277BD] dark:text-sky-300">
                            {row.premium > 0 ? inr(row.premium) : "Included"}
                          </p>
                        </div>
                      </div>
                      <ActiveRiderBadgesRow
                        badges={row.riderBadges}
                        title="Riders & Covers:"
                        emptyText="No add-on riders selected"
                        compact
                      />
                      <BajajMemberNonStpSummaryBox member={row.member} />
                    </div>
                  ))
                )}
              </div>

              {/* Tablet / Desktop Table */}
              <div className="hidden sm:block overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Relation</TableHead>
                      <TableHead>Age</TableHead>
                      <TableHead>Sum Insured</TableHead>
                      <TableHead>Premium</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {memberRowsWithMeta.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={5}
                          className="py-8 text-center text-xs text-[var(--text-muted)]"
                        >
                          Insured member breakdown will appear here.
                        </TableCell>
                      </TableRow>
                    ) : (
                      memberRowsWithMeta.map((row) => (
                        <React.Fragment key={row.id}>
                          <TableRow>
                            <TableCell className="font-medium text-[var(--text-primary)]">
                              {row.name}
                            </TableCell>
                            <TableCell>
                              <TagBadge tone="neutral">{row.relation}</TagBadge>
                            </TableCell>
                            <TableCell>{row.age}</TableCell>
                            <TableCell className="tabular-nums">
                              {inr(row.sumInsured)}
                            </TableCell>
                            <TableCell className="font-semibold text-[#0277BD] dark:text-sky-300 tabular-nums">
                              {row.premium > 0 ? inr(row.premium) : "Included"}
                            </TableCell>
                          </TableRow>
                          {(row.riderBadges.length > 0 ||
                            row.member.has_pre_existing_disease === "Y") && (
                            <TableRow className="bg-[var(--background)]/40 hover:bg-[var(--background)]/40">
                              <TableCell colSpan={5} className="py-2.5 px-4">
                                <div className="space-y-2">
                                  {row.riderBadges.length > 0 && (
                                    <ActiveRiderBadgesRow
                                      badges={row.riderBadges}
                                      title="Riders & Covers:"
                                      compact
                                    />
                                  )}
                                  <BajajMemberNonStpSummaryBox member={row.member} />
                                </div>
                              </TableCell>
                            </TableRow>
                          )}
                        </React.Fragment>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
          </div>

          {/* Policy Coverage Specifications Strip */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 space-y-3">
            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0277BD] dark:text-sky-300">
              <Shield className="h-3.5 w-3.5" />
              Policy Coverage Specifications
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
              <div>
                <p className="text-[var(--text-muted)]">Sum Insured</p>
                <p className="font-semibold text-[var(--text-primary)] tabular-nums">
                  ₹
                  {Number(
                    breakdown.sumInsured ||
                      insuredMembers[0]?.sum_insured ||
                      0
                  ).toLocaleString("en-IN")}
                </p>
              </div>
              <div>
                <p className="text-[var(--text-muted)]">Tenure</p>
                <p className="font-semibold text-[var(--text-primary)]">
                  {termYears} Year(s)
                </p>
              </div>
              <div>
                <p className="text-[var(--text-muted)]">Plan Variant</p>
                <p className="font-semibold text-[#0277BD] dark:text-sky-300">
                  {isPlan9 ? "Plan 9 (MHCP)" : "Plan 1"}
                </p>
              </div>
              <div>
                <p className="text-[var(--text-muted)]">PED Waiting</p>
                <p className="font-semibold text-[var(--text-primary)]">
                  {proposal.step3.ped_waiting_period} Months
                </p>
              </div>
              <div>
                <p className="text-[var(--text-muted)]">Specific Disease</p>
                <p className="font-semibold text-[var(--text-primary)]">
                  {proposal.step3.specific_disease_waiting || "12"} Months
                </p>
              </div>
              <div>
                <p className="text-[var(--text-muted)]">Pre / Post Hosp.</p>
                <p className="font-semibold text-[var(--text-primary)]">
                  {proposal.step3.pre_hospitalization || "60"} /{" "}
                  {proposal.step3.post_hospitalization || "90"} Days
                </p>
              </div>
            </div>
          </div>

          {/* Bottom Footer Matching GC Step 5 */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5 pt-3 border-t border-[var(--border)]">
            <Button
              type="button"
              variant="outline"
              onClick={onBackToStep4}
              className="w-full sm:w-auto gap-1.5"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Family
            </Button>

            <Button
              type="button"
              disabled={isLoading}
              onClick={() => void onNext()}
              className="w-full sm:w-auto gap-2 bg-gradient-to-r from-[#0277BD] to-[#01579B] text-white hover:from-[#0266A4] hover:to-[#014C86] shadow-xs"
            >
              {proposal.is_kyc_done
                ? "CKYC Verified — Skip to Preview"
                : "Continue to CKYC"}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
