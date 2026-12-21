"use client";

import React from "react";
import { formatCurrency } from "@/lib/formatters/currency";
import type { GcParsedRenewalQuote } from "@/components/policy/renew/gc/gc-renew.utils";
import {
  Calendar,
  CheckCircle2,
  ShieldCheck,
  User,
  Users,
} from "lucide-react";

interface GcRenewalFetchQuoteCardProps {
  quote: GcParsedRenewalQuote;
  zoneLabel?: string;
  fallbackPolicyNumber?: string;
  fallbackEndDate?: string;
}

function inr(value: number): string {
  return formatCurrency(value, "INR", "en-IN");
}

function genderText(code: string): string {
  if (code === "F") return "Female";
  if (code === "O") return "Other";
  if (code === "M") return "Male";
  return "—";
}

/**
 * Flat, unnested Generali Central renewal quote summary panel
 * using hairline dividers instead of stacked inner cards.
 */
export function GcRenewalFetchQuoteCard({
  quote,
  zoneLabel,
  fallbackPolicyNumber,
  fallbackEndDate,
}: GcRenewalFetchQuoteCardProps) {
  const policyNo = quote.expiringPolicyNumber || fallbackPolicyNumber || "—";
  const endDateDisplay = quote.policyEndDate || fallbackEndDate || "—";
  const payable = quote.grossPremium || quote.netPremium;
  const effectiveZone = zoneLabel || quote.zone || "Zone1";

  return (
    <div className="overflow-hidden rounded-xl border border-[#F3C8CE] bg-[var(--surface)] dark:border-rose-900/50">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-b border-[#F3C8CE]/80 bg-[#FDF2F4]/80 px-4 py-3 sm:px-5 dark:border-rose-900/40 dark:bg-rose-950/30">
        <div className="flex items-center gap-3 min-w-0">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#C83E4D] text-white">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                Generali Central Renewal Quote
              </p>
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10.5px] font-bold text-[#A32937] dark:bg-rose-950/60 dark:text-rose-300">
                <CheckCircle2 className="h-3 w-3 text-[#C83E4D]" />
                Fetched
              </span>
            </div>
            <p className="mt-0.5 text-[11px] font-mono text-[var(--text-secondary)] truncate">
              Policy:{" "}
              <strong className="text-[var(--text-primary)]">{policyNo}</strong>
              {quote.applicationNo ? ` • App No: ${quote.applicationNo}` : ""}
              {quote.clientCode ? ` • Client: ${quote.clientCode}` : ""}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {quote.duration && (
            <span className="inline-flex items-center rounded-md bg-white px-2.5 py-1 text-[11px] font-bold text-[#A32937] dark:bg-slate-900 dark:text-rose-300">
              {quote.duration} {Number(quote.duration) === 1 ? "Year" : "Years"}
            </span>
          )}
          <span className="inline-flex items-center rounded-md bg-[#C83E4D]/10 px-2.5 py-1 text-[11px] font-bold text-[#C83E4D] dark:bg-rose-950/60 dark:text-rose-300">
            {effectiveZone}
          </span>
        </div>
      </div>

      {/* Flat Hairline-Divided Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)] border-b border-[var(--border)]">
        <div className="px-4 py-3 sm:px-5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Sum Insured
          </p>
          <p className="mt-1 text-sm font-extrabold text-[var(--text-primary)] tabular-nums">
            {quote.totalSumInsured > 0 ? inr(quote.totalSumInsured) : "—"}
          </p>
        </div>

        <div className="px-4 py-3 sm:px-5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Renewal Period
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)] tabular-nums">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-[#C83E4D]" />
            <span className="truncate">
              {quote.policyStartDate
                ? `${quote.policyStartDate} → ${endDateDisplay}`
                : endDateDisplay}
            </span>
          </p>
        </div>

        <div className="px-4 py-3 sm:px-5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Net Premium
          </p>
          <p className="mt-1 text-sm font-extrabold text-[var(--text-primary)] tabular-nums">
            {quote.netPremium > 0 ? inr(quote.netPremium) : "—"}
          </p>
        </div>

        <div className="px-4 py-3 sm:px-5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            GST / Tax
          </p>
          <p className="mt-1 text-sm font-bold text-[var(--text-primary)] tabular-nums">
            {quote.serviceTax === 0 ? "₹0 (Exempt)" : inr(quote.serviceTax)}
          </p>
        </div>

        <div className="col-span-2 sm:col-span-3 lg:col-span-1 bg-[#FDF2F4]/60 px-4 py-3 sm:px-5 dark:bg-rose-950/25">
          <p className="text-[10px] font-bold uppercase tracking-wider text-[#A32937] dark:text-rose-300">
            Total Payable
          </p>
          <p className="mt-1 text-base font-black text-[#C83E4D] dark:text-rose-300 tabular-nums">
            {payable > 0 ? inr(payable) : "—"}
          </p>
        </div>
      </div>

      {/* Flat Insured Member Rows (No Inner Boxes) */}
      {quote.members.length > 0 && (
        <div className="divide-y divide-[var(--border)]">
          <div className="flex items-center gap-2 bg-[var(--background)]/40 px-4 py-2 sm:px-5">
            <Users className="h-3.5 w-3.5 text-[#C83E4D]" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Renewal Insured Members ({quote.members.length})
            </span>
          </div>

          {quote.members.map((m, idx) => (
            <div
              key={`${m.memberCode || idx}-${m.memberName}`}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-4 py-3 sm:px-5 text-xs"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FDF2F4] text-[#C83E4D] dark:bg-rose-950/40 dark:text-rose-300">
                  <User className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs sm:text-sm font-bold text-[var(--text-primary)] uppercase truncate">
                      {m.memberName || `Member ${idx + 1}`}
                    </span>
                    <span className="rounded bg-[#FDF2F4] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#A32937] dark:bg-rose-950/40 dark:text-rose-300">
                      {m.relation}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[var(--text-muted)] tabular-nums">
                    {genderText(m.gender)}
                    {m.dob ? ` • DOB: ${m.dob}` : ""}
                    {m.memberCode ? ` • Code: ${m.memberCode}` : ""}
                    {m.abhaNo ? ` • ABHA: ${m.abhaNo}` : ""}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap sm:flex-nowrap items-center justify-between sm:justify-end gap-5 shrink-0 pl-11 sm:pl-0">
                <div className="text-left sm:text-right">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Sum Insured
                  </p>
                  <p className="text-xs font-bold text-[var(--text-primary)] tabular-nums">
                    {m.sumInsured > 0 ? inr(m.sumInsured) : "—"}
                  </p>
                </div>

                {m.basePremium > 0 && (
                  <div className="text-left sm:text-right">
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Base Premium
                    </p>
                    <p className="text-xs font-semibold text-[var(--text-secondary)] tabular-nums">
                      {inr(m.basePremium)}
                    </p>
                  </div>
                )}

                <div className="text-right">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#A32937] dark:text-rose-300">
                    Net Premium
                  </p>
                  <p className="text-xs font-extrabold text-[#C83E4D] dark:text-rose-300 tabular-nums">
                    {m.netPremium > 0 ? inr(m.netPremium) : "—"}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
