"use client";

import React from "react";
import { CreditCard, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function FibeBrandLogo({
  className = "h-14 sm:h-16 w-auto",
}: {
  className?: string;
}) {
  return (
    <svg viewBox="0 0 210 86" className={className} aria-label="Fibe">
      <circle cx="62" cy="14" r="4.2" fill="#C83E4D" />
      <circle cx="75" cy="23" r="5" fill="#14B8A6" />
      <circle cx="58" cy="29" r="5.4" fill="#F59E0B" />
      <text
        x="44"
        y="70"
        fontFamily="var(--font-poppins), Poppins, sans-serif"
        fontSize="48"
        fontWeight="700"
        letterSpacing="-1.8"
        className="fill-[var(--text-primary)]"
      >
        fibe
      </text>
      <text
        x="156"
        y="45"
        fontFamily="var(--font-poppins), Poppins, sans-serif"
        fontSize="10"
        fontWeight="600"
        className="fill-[var(--text-muted)]"
      >
        TM
      </text>
    </svg>
  );
}

interface FibeOptionCardProps {
  brand?: "gc" | "bajaj";
  selected: boolean;
  onSelect: () => void;
  onPayWithFibe: () => void;
  onCheckFibeStatus: () => void;
  isDisabled?: boolean;
  isCheckingStatus?: boolean;
}

export function FibeOptionCard({
  brand = "gc",
  selected,
  onSelect,
  onPayWithFibe,
  onCheckFibeStatus,
  isDisabled = false,
  isCheckingStatus = false,
}: FibeOptionCardProps) {
  const isBajaj = brand === "bajaj";

  const selectedCardCls = isBajaj
    ? "border-[#0277BD] bg-[var(--surface)] shadow-sm ring-2 ring-[#0277BD]/10 dark:border-sky-500/80"
    : "border-[#C83E4D] bg-[var(--surface)] shadow-sm ring-2 ring-[#C83E4D]/10 dark:border-rose-500/80";

  const unselectedCardCls = isBajaj
    ? "border-[var(--border)] bg-[var(--surface)] hover:border-[#0277BD]/45"
    : "border-[var(--border)] bg-[var(--surface)] hover:border-[#C83E4D]/45";

  const logoBgCls = selected
    ? isBajaj
      ? "border-[#0277BD]/25 bg-[#EAF3FA]/65 dark:border-sky-800/50 dark:bg-sky-950/20"
      : "border-[#C83E4D]/25 bg-[#FDF2F4]/60 dark:border-rose-800/50 dark:bg-rose-950/20"
    : isBajaj
      ? "border-[var(--border-light)] bg-[var(--background)]/75 group-hover:border-[#0277BD]/20"
      : "border-[var(--border-light)] bg-[var(--background)]/75 group-hover:border-[#C83E4D]/20";

  const primaryBtnCls = isBajaj
    ? selected
      ? "w-full h-9.5 gap-1.5 rounded-lg bg-[#0277BD] text-xs font-medium text-white hover:bg-[#01579B]"
      : "w-full h-9.5 gap-1.5 rounded-lg border-[#0277BD]/35 bg-[var(--surface)] text-xs font-medium text-[#0277BD] hover:bg-[#EAF3FA] hover:border-[#0277BD] dark:border-sky-800/50 dark:text-sky-300 dark:hover:bg-sky-950/30"
    : selected
      ? "w-full h-9.5 gap-1.5 rounded-lg bg-[#C83E4D] text-xs font-medium text-white hover:bg-[#A32937]"
      : "w-full h-9.5 gap-1.5 rounded-lg border-[#C83E4D]/35 bg-[var(--surface)] text-xs font-medium text-[#A32937] hover:bg-[#FDF2F4] hover:border-[#C83E4D] dark:border-rose-800/50 dark:text-rose-300 dark:hover:bg-rose-950/30";

  const secondaryBtnCls = isBajaj
    ? "w-full h-9 gap-1.5 rounded-lg border-[#0277BD]/35 bg-[var(--surface)] text-xs font-medium text-[#0277BD] hover:bg-[#EAF3FA] hover:border-[#0277BD] dark:border-sky-800/60 dark:text-sky-300 dark:hover:bg-sky-950/30"
    : "w-full h-9 gap-1.5 rounded-lg border-[#C83E4D]/35 bg-[var(--surface)] text-xs font-medium text-[#A32937] hover:bg-[#FDF2F4] hover:border-[#C83E4D] dark:border-rose-800/60 dark:text-rose-300 dark:hover:bg-rose-950/30";

  return (
    <div
      role="radio"
      tabIndex={0}
      aria-checked={selected}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      className={`group relative flex flex-col justify-between gap-4 rounded-2xl border-2 p-4 sm:p-5 transition-all cursor-pointer select-none font-[family-name:var(--font-poppins)] ${
        selected ? selectedCardCls : unselectedCardCls
      }`}
    >
      {/* Top Badge & Radio Selection Circle */}
      <div className="flex items-center justify-between gap-2 min-h-[24px]">
        <span
          className={`rounded-md px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white shadow-2xs ${
            isBajaj ? "bg-[#0277BD]" : "bg-[#C83E4D]"
          }`}
        >
          FIBE EMI
        </span>

        <span
          aria-hidden="true"
          className={`flex h-4.5 w-4.5 items-center justify-center rounded-full border-2 transition-colors ${
            selected
              ? isBajaj
                ? "border-[#0277BD]"
                : "border-[#C83E4D]"
              : isBajaj
                ? "border-[var(--input-border)] group-hover:border-[#0277BD]/60"
                : "border-[var(--input-border)] group-hover:border-[#C83E4D]/60"
          }`}
        >
          {selected && (
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                isBajaj ? "bg-[#0277BD]" : "bg-[#C83E4D]"
              }`}
            />
          )}
        </span>
      </div>

      {/* Centered Logo in Light Rounded Container */}
      <div className="flex flex-col items-center gap-3">
        <div
          className={`flex h-24 sm:h-28 w-full items-center justify-center rounded-xl border px-4 py-3 transition-colors ${logoBgCls}`}
        >
          <FibeBrandLogo />
        </div>

        <div className="flex flex-col items-center text-center gap-0.5">
          <h3
            className={`text-sm font-semibold ${
              selected
                ? isBajaj
                  ? "text-[#0277BD] dark:text-sky-300"
                  : "text-[#C83E4D] dark:text-rose-300"
                : "text-[var(--text-primary)]"
            }`}
          >
            FIBE Instant EMI
          </h3>
          <p className="text-[11px] font-normal text-[var(--text-muted)]">
            Flexible Monthly Installments
          </p>
        </div>
      </div>

      {/* Info Section */}
      <div className="rounded-xl border border-[var(--border-light)] bg-[var(--background)]/75 p-3 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-[var(--text-primary)]">
            Instant Approval
          </span>
          <span className="inline-flex items-center rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-700 dark:border-teal-800/60 dark:bg-teal-950/35 dark:text-teal-300">
            Paperless EMI
          </span>
        </div>
        <p className="text-[11px] font-normal text-[var(--text-muted)] leading-snug">
          Click below to configure applicant &amp; pay with Fibe.
        </p>
      </div>

      {/* Action Buttons */}
      <div
        className="pt-3 border-t border-[var(--border-light)] space-y-2"
        onClick={(e) => e.stopPropagation()}
      >
        <Button
          type="button"
          size="sm"
          disabled={isDisabled}
          variant={selected ? "default" : "outline"}
          onClick={onPayWithFibe}
          className={primaryBtnCls}
        >
          <CreditCard className="h-3.5 w-3.5 shrink-0" />
          Pay with Fibe
        </Button>

        <Button
          type="button"
          size="sm"
          variant="outline"
          isLoading={isCheckingStatus}
          onClick={onCheckFibeStatus}
          className={secondaryBtnCls}
        >
          <RefreshCw className="h-3.5 w-3.5 shrink-0" />
          Check Fibe Status
        </Button>
      </div>
    </div>
  );
}
