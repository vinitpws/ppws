"use client";

import React, { useEffect, useId } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ArrowLeft, CalendarClock, X } from "lucide-react";

export interface QuoteExpiredModalProps {
  open: boolean;
  onClose: () => void;
  onMoveToStep4: () => void;
  generatedDateLabel: string;
  currentDateLabel: string;
  quoteNo?: string;
  brandTheme?: "bajaj" | "gc" | "default";
}

export function QuoteExpiredModal({
  open,
  onClose,
  onMoveToStep4,
  generatedDateLabel,
  currentDateLabel,
  quoteNo,
  brandTheme = "default",
}: QuoteExpiredModalProps) {
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const cleanQuoteNo =
    quoteNo && quoteNo.trim() !== "" && quoteNo.trim() !== "—"
      ? quoteNo.trim()
      : undefined;

  const paymentDateColor =
    brandTheme === "bajaj"
      ? "text-[#0277BD] dark:text-sky-400"
      : brandTheme === "gc"
        ? "text-[#C83E4D] dark:text-rose-400"
        : "text-[var(--primary)]";

  const primaryButtonClass =
    brandTheme === "bajaj"
      ? "bg-[#0277BD] text-white hover:bg-[#01579B]"
      : brandTheme === "gc"
        ? "bg-[#C83E4D] text-white hover:bg-[#A32937]"
        : "bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)]";

  const handleMoveToStep4 = () => {
    onClose();
    onMoveToStep4();
    if (typeof window !== "undefined") {
      requestAnimationFrame(() => {
        const mainEl = document.getElementById("main-content");
        if (mainEl && typeof mainEl.scrollTo === "function") {
          mainEl.scrollTo({ top: 0, behavior: "smooth" });
        }
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
      onClick={onClose}
      data-testid="quote-expired-backdrop"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 shadow-xl"
      >
        {/* Top-right Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close quotation expired dialog"
          className="absolute right-3.5 top-3.5 inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Centered Amber Badge & Header */}
        <div className="flex flex-col items-center text-center space-y-2.5 pt-1">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-amber-200 bg-amber-50 text-amber-600 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-400">
            <CalendarClock className="h-6 w-6" />
          </div>

          <div className="space-y-1">
            <h2
              id={titleId}
              className="text-lg font-bold text-[var(--text-primary)]"
            >
              Quotation Expired
            </h2>
            <p className="text-xs font-medium text-[var(--text-secondary)]">
              Please recreate your quotation to continue payment
            </p>
          </div>
        </div>

        {/* 2-Column Date Comparison Card */}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-center dark:border-slate-800 dark:bg-slate-900/70">
            <p className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Generated On
            </p>
            <p className="mt-1 text-xs sm:text-sm font-bold text-[var(--text-primary)]">
              {generatedDateLabel}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-center dark:border-slate-800 dark:bg-slate-900/70">
            <p className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Payment Date
            </p>
            <p
              className={cn(
                "mt-1 text-xs sm:text-sm font-bold",
                paymentDateColor
              )}
            >
              {currentDateLabel}
            </p>
          </div>
        </div>

        {/* Explanatory Message */}
        <p
          id={descriptionId}
          className="mt-4 text-xs leading-relaxed text-[var(--text-secondary)] text-center"
        >
          Your quotation was generated on{" "}
          <span className="font-semibold text-[var(--text-primary)]">
            {generatedDateLabel}
          </span>
          , and you are trying to make payment on{" "}
          <span className="font-semibold text-[var(--text-primary)]">
            {currentDateLabel}
          </span>
          . Please move to Step 4 and recreate the quotation number to continue
          your payment journey.
        </p>

        {/* Optional Monospace Quotation No */}
        {cleanQuoteNo && (
          <div className="mt-3 flex justify-center">
            <span className="inline-flex items-center rounded-lg border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-1 font-mono text-[11px] font-semibold text-[var(--text-primary)]">
              Quotation No: {cleanQuoteNo}
            </span>
          </div>
        )}

        {/* Footer Actions */}
        <div className="mt-5 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="w-full sm:w-auto"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleMoveToStep4}
            className={cn("w-full sm:w-auto gap-1.5 font-semibold", primaryButtonClass)}
          >
            <ArrowLeft className="h-4 w-4" />
            Move to Step 4
          </Button>
        </div>
      </div>
    </div>
  );
}
