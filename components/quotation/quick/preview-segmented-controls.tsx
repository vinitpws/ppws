"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { Check } from "lucide-react";

export interface SegmentedOptionItem {
  label: string;
  value: string;
  badgeText?: string;
  badgeTone?: "amber" | "emerald";
}

export function formatLakhsChip(rawValue: string | number): string {
  const num = Number(String(rawValue).replace(/[₹,\s]/g, ""));
  if (!Number.isFinite(num) || num <= 0) return String(rawValue);
  if (num >= 100000) {
    const lakhs = num / 100000;
    return `₹${lakhs.toFixed(2)}L`;
  }
  return `₹${num.toLocaleString("en-IN")}`;
}

export function SegmentedOptionGrid({
  label,
  helper,
  options,
  value,
  onChange,
  accentTone = "red",
  columns = 3,
  disabled = false,
}: {
  label: string;
  helper?: string;
  options: SegmentedOptionItem[];
  value: string;
  onChange: (val: string) => void;
  accentTone?: "teal" | "blue" | "red";
  columns?: 2 | 3;
  disabled?: boolean;
}) {
  const activeBg =
    accentTone === "blue"
      ? "bg-[#205F99] text-white shadow-xs"
      : accentTone === "red"
        ? "bg-[#C83E4D] text-white shadow-xs"
        : "bg-[#176B64] text-white shadow-xs";

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold text-[var(--text-primary)] tracking-tight">{label}</p>
        {helper && (
          <span className="text-[11px] text-[var(--text-secondary)]">{helper}</span>
        )}
      </div>
      <div
        className={cn(
          "grid gap-1.5 rounded-2xl bg-[var(--surface-secondary)] p-1.5 border border-[var(--border)]",
          columns === 2 ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-3"
        )}
      >
        {options.map((opt) => {
          const isActive = opt.value === value;
          return (
            <button
              key={opt.value}
              type="button"
              disabled={disabled}
              onClick={() => onChange(opt.value)}
              className={cn(
                "relative flex items-center justify-center rounded-xl px-3 py-2.5 text-xs sm:text-[13px] font-semibold transition-all cursor-pointer disabled:cursor-not-allowed",
                isActive
                  ? activeBg
                  : "text-[var(--text-body)] hover:bg-[var(--surface)] hover:text-[var(--text-primary)]"
              )}
            >
              {opt.badgeText && (
                <span
                  className={cn(
                    "absolute -top-2 right-2 rounded-full px-2 py-0.5 text-[9px] font-bold tracking-wide text-white shadow-2xs",
                    opt.badgeTone === "emerald"
                      ? "bg-[#16845B]"
                      : "bg-[#D97706]"
                  )}
                >
                  {opt.badgeText}
                </span>
              )}
              <span className="truncate">{opt.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function PreviewBenefitsCard({
  durationYears,
  totalSaved,
  extraLine,
}: {
  durationYears: string | number;
  totalSaved: number;
  extraLine?: string;
}) {
  const yearsNum = Number(durationYears) || 1;
  return (
    <div className="rounded-2xl border border-[#A7F3D0] dark:border-emerald-900/60 bg-[var(--section-teal)] px-5 py-4 space-y-2.5">
      <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--teal-dark)]">
        Key Plan Benefits &amp; Savings
      </p>
      <div className="flex items-center gap-2 text-xs font-semibold text-[var(--success)]">
        <Check className="h-3.5 w-3.5 shrink-0 stroke-[2.5]" />
        <span>
          Comprehensive coverage for {yearsNum}{" "}
          {yearsNum === 1 ? "year" : "years"}
        </span>
      </div>
      {totalSaved > 0 && (
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--success)]">
          <Check className="h-3.5 w-3.5 shrink-0 stroke-[2.5]" />
          <span>
            Total discount savings: ₹{Math.round(totalSaved).toLocaleString("en-IN")}
          </span>
        </div>
      )}
      <div className="flex items-center gap-2 text-xs font-semibold text-[var(--success)]">
        <Check className="h-3.5 w-3.5 shrink-0 stroke-[2.5]" />
        <span>Eligible for tax deduction under Section 80D</span>
      </div>
      {extraLine && (
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--success)]">
          <Check className="h-3.5 w-3.5 shrink-0 stroke-[2.5]" />
          <span>{extraLine}</span>
        </div>
      )}
    </div>
  );
}
