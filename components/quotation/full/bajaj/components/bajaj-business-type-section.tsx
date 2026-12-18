"use client";

import React from "react";
import { FormFieldError, FormFieldLabel } from "@/components/ui/form-primitives";
import { cn } from "@/lib/utils";
import type { BajajFullBusinessType } from "@/types/full-quotation";
import { Briefcase } from "lucide-react";

interface BajajBusinessTypeSectionProps {
  value: BajajFullBusinessType;
  error?: string;
  onChange: (nextType: BajajFullBusinessType) => void;
}

const BUSINESS_OPTIONS: Array<{
  id: BajajFullBusinessType;
  title: string;
  desc: string;
}> = [
  {
    id: "NEW",
    title: "New",
    desc: "Fresh policy issuance (12m disease wait)",
  },
  {
    id: "PORT",
    title: "Port",
    desc: "Port existing health policy (24m wait)",
  },
];

export function BajajBusinessTypeSection({
  value,
  error,
  onChange,
}: BajajBusinessTypeSectionProps) {
  return (
    <div
      data-error-key="business_type"
      className={cn(
        "flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-secondary)]/45 p-4 sm:p-5 space-y-3.5 transition-all",
        error && "ring-2 ring-red-400 bg-red-50/50 dark:bg-red-950/20"
      )}
    >
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EAF3FA] dark:bg-sky-950/60 text-[#205F99] dark:text-sky-400">
          <Briefcase className="h-4 w-4" />
        </span>
        <div>
          <FormFieldLabel required>Business Type</FormFieldLabel>
          <p className="text-[11px] text-[var(--text-secondary)]">
            Choose fresh policy issuance or existing policy portability.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 shadow-2xs">
        {BUSINESS_OPTIONS.map((opt) => {
          const active = value === opt.id;
          return (
            <label
              key={opt.id}
              className="inline-flex items-start gap-3 cursor-pointer select-none"
            >
              <input
                type="radio"
                name="bajaj_full_business_type"
                checked={active}
                onChange={() => onChange(opt.id)}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={cn(
                  "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                  active
                    ? "border-[#205F99] dark:border-sky-400"
                    : "border-[#CBD5E1] dark:border-slate-600 hover:border-[#94A3B8]"
                )}
              >
                {active && (
                  <span className="h-2.5 w-2.5 rounded-full bg-[#205F99] dark:bg-sky-400" />
                )}
              </span>
              <div>
                <p className="text-xs font-bold text-[var(--text-primary)]">
                  {opt.title}
                </p>
                <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                  {opt.desc}
                </p>
              </div>
            </label>
          );
        })}
      </div>

      <FormFieldError message={error} />
    </div>
  );
}
