"use client";

import React, { useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import { formatCurrency } from "@/lib/formatters/currency";
import type { GcPremiumBreakdown } from "@/types/gc-proposal";
import { ArrowLeft, ArrowRight, Calculator, RefreshCw } from "lucide-react";

interface Step5PremiumCalcProps {
  breakdown: GcPremiumBreakdown | null;
  isCalculating: boolean;
  ckycVerified: boolean;
  onCalculate: () => Promise<void>;
  onBackToStep4: () => void;
  onNext: () => void;
}

function inr(val: number): string {
  return formatCurrency(val, "INR", "en-IN", "₹0.00");
}

export function Step5PremiumCalc({
  breakdown,
  isCalculating,
  ckycVerified,
  onCalculate,
  onBackToStep4,
  onNext,
}: Step5PremiumCalcProps) {
  const autoTriggeredRef = useRef(false);

  useEffect(() => {
    if (!breakdown && !isCalculating && !autoTriggeredRef.current) {
      autoTriggeredRef.current = true;
      void onCalculate();
    }
  }, [breakdown, isCalculating, onCalculate]);

  const rows: Array<{
    label: string;
    value: number;
    tone?: "discount" | "loading" | "neutral";
    hideWhenZero?: boolean;
  }> = breakdown
    ? [
        { label: "Base Premium", value: breakdown.base_premium, tone: "neutral" },
        {
          label: "Long-Term Discount",
          value: -Math.abs(breakdown.long_term_discount),
          tone: "discount",
          hideWhenZero: true,
        },
        {
          label: "Co-pay Adjustment",
          value: breakdown.copay_adjustment,
          tone: breakdown.copay_adjustment < 0 ? "discount" : "neutral",
          hideWhenZero: true,
        },
        {
          label: "Medical Loading",
          value: breakdown.medical_loading,
          tone: "loading",
          hideWhenZero: true,
        },
        {
          label: "Smoking Loading",
          value: breakdown.smoking_loading,
          tone: "loading",
          hideWhenZero: true,
        },
        {
          label: "Tobacco / Gutkha Loading",
          value: breakdown.tobacco_loading,
          tone: "loading",
          hideWhenZero: true,
        },
        {
          label: "Family / Floater Discount",
          value: -Math.abs(breakdown.family_discount),
          tone: "discount",
          hideWhenZero: true,
        },
        {
          label: "Premium After Loading",
          value: breakdown.premium_after_loading,
          tone: "neutral",
        },
        {
          label: `GST (${breakdown.gst_rate}%)`,
          value: breakdown.gst_amount,
          tone: "neutral",
        },
      ]
    : [];

  return (
    <div className="space-y-4 sm:space-y-5">
      <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
        <CardHeader className="border-b border-[var(--border)] px-4 py-3 sm:px-5 sm:py-3.5 2xl:px-6 2xl:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-[var(--text-primary)]">
            <span className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg bg-[#FDF2F4] text-[#C83E4D] dark:bg-rose-950/40 dark:text-rose-300">
              <Calculator className="h-4 w-4" />
            </span>
            Step 5 — Premium Calculation
          </CardTitle>

          <Button
            type="button"
            variant="outline"
            size="sm"
            isLoading={isCalculating}
            onClick={() => void onCalculate()}
            className="w-full sm:w-auto gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Recalculate
          </Button>
        </CardHeader>

        <CardContent className="p-3.5 sm:p-5 2xl:p-6 space-y-4 sm:space-y-6">
          {isCalculating || !breakdown ? (
            <div className="space-y-3">
              <Skeleton className="h-10 w-full rounded-lg" />
              <Skeleton className="h-10 w-full rounded-lg" />
              <Skeleton className="h-16 w-full rounded-xl" />
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 2xl:gap-6">
                {/* Breakdown Card */}
                <div className="lg:col-span-5 rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 sm:p-5 space-y-3">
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

                  <div className="mt-4 rounded-xl border border-[#FECDD3] dark:border-rose-900/50 bg-[#FDF2F4] dark:bg-rose-950/30 p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-2.5">
                    <div>
                      <p className="text-xs font-extrabold uppercase tracking-wider text-[var(--text-primary)]">
                        Final Payable Premium
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        Inclusive of GST &amp; loadings
                      </p>
                    </div>
                    <span className="text-xl sm:text-2xl font-extrabold text-[#C83E4D] dark:text-rose-400 tabular-nums">
                      {inr(breakdown.final_premium)}
                    </span>
                  </div>
                </div>

                {/* Member Breakdown Table */}
                <div className="lg:col-span-7 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
                  <div className="border-b border-[var(--border)] px-3.5 py-2.5 sm:px-4 sm:py-3 flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                      Per-Insured Member Breakdown
                    </h3>
                    <TagBadge tone="teal">
                      {breakdown.members.length} Insured
                    </TagBadge>
                  </div>

                  {/* Mobile Card List */}
                  <div className="sm:hidden divide-y divide-[var(--border-light)]">
                    {breakdown.members.length === 0 ? (
                      <div className="py-8 text-center text-xs text-[var(--text-muted)]">
                        Insured member breakdown will appear here.
                      </div>
                    ) : (
                      breakdown.members.map((m) => (
                        <div key={m.id} className="p-3.5 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-[var(--text-primary)] truncate">
                              {m.name}
                            </span>
                            <TagBadge tone="neutral">{m.relation}</TagBadge>
                          </div>
                          <div className="grid grid-cols-3 gap-2 text-[11px]">
                            <div className="rounded-lg bg-[var(--background)] px-2.5 py-1.5">
                              <p className="text-[10px] text-[var(--text-muted)]">
                                Age
                              </p>
                              <p className="font-semibold text-[var(--text-primary)]">
                                {m.age}
                              </p>
                            </div>
                            <div className="rounded-lg bg-[var(--background)] px-2.5 py-1.5">
                              <p className="text-[10px] text-[var(--text-muted)]">
                                Sum Insured
                              </p>
                              <p className="font-semibold tabular-nums text-[var(--text-primary)]">
                                {inr(m.sum_insured)}
                              </p>
                            </div>
                            <div className="rounded-lg bg-[var(--background)] px-2.5 py-1.5">
                              <p className="text-[10px] text-[var(--text-muted)]">
                                Premium
                              </p>
                              <p className="font-bold tabular-nums text-[#C83E4D] dark:text-rose-300">
                                {inr(m.premium)}
                              </p>
                            </div>
                          </div>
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
                        {breakdown.members.length === 0 ? (
                          <TableRow>
                            <TableCell
                              colSpan={5}
                              className="py-8 text-center text-xs text-[var(--text-muted)]"
                            >
                              Insured member breakdown will appear here.
                            </TableCell>
                          </TableRow>
                        ) : (
                          breakdown.members.map((m) => (
                            <TableRow key={m.id}>
                              <TableCell className="font-medium text-[var(--text-primary)]">
                                {m.name}
                              </TableCell>
                              <TableCell>
                                <TagBadge tone="neutral">{m.relation}</TagBadge>
                              </TableCell>
                              <TableCell>{m.age}</TableCell>
                              <TableCell className="tabular-nums">
                                {inr(m.sum_insured)}
                              </TableCell>
                              <TableCell className="font-semibold text-[var(--text-primary)] tabular-nums">
                                {inr(m.premium)}
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              </div>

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
                  onClick={onNext}
                  className="w-full sm:w-auto gap-2 bg-[#C83E4D] text-white hover:bg-[#A32937]"
                >
                  {ckycVerified
                    ? "CKYC Verified — Skip to Preview"
                    : "Continue to CKYC"}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
