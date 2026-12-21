"use client";

import React from "react";
import { FormFieldError, FormFieldLabel } from "@/components/ui/form-primitives";
import { BAJAJ_PRODUCT_CODES } from "@/components/quotation/full/bajaj/bajaj-full.constants";
import { cn } from "@/lib/utils";
import type { BajajFullFamilyType } from "@/types/full-quotation";
import { Users } from "lucide-react";

interface BajajFamilyTypeSectionProps {
  value: BajajFullFamilyType;
  error?: string;
  onChange: (nextType: BajajFullFamilyType) => void;
}

const FAMILY_OPTIONS: Array<{
  id: BajajFullFamilyType;
  title: string;
  desc: string;
  code: string;
}> = [
  {
    id: "FAMILY",
    title: "Family Floater",
    desc: "Shared sum insured across members",
    code: BAJAJ_PRODUCT_CODES.FAMILY,
  },
  {
    id: "INDIVIDUAL",
    title: "Individual Coverage",
    desc: "Dedicated cover & riders per member",
    code: BAJAJ_PRODUCT_CODES.INDIVIDUAL,
  },
];

export function BajajFamilyTypeSection({
  value,
  error,
  onChange,
}: BajajFamilyTypeSectionProps) {
  return (
    <div
      data-error-key="family_type"
      className="flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 sm:p-4 space-y-2.5 transition-all"
    >
      <div className="flex items-center gap-2.5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAF3FA] dark:bg-sky-950/60 text-[#205F99] dark:text-sky-400">
          <Users className="h-4 w-4" />
        </span>
        <div>
          <FormFieldLabel required>Family Type</FormFieldLabel>
          <p className="text-[11px] text-[var(--text-secondary)] -mt-0.5">
            Choose shared family floater or individual cover per member.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {FAMILY_OPTIONS.map((opt) => {
          const active = value === opt.id;
          return (
            <label
              key={opt.id}
              className={cn(
                "inline-flex items-start gap-2.5 rounded-xl border px-3 py-2.5 bg-[var(--surface)] transition-colors cursor-pointer select-none",
                active
                  ? "border-[#205F99] dark:border-sky-400"
                  : "border-[var(--border)] hover:border-[#94A3B8]"
              )}
            >
              <input
                type="radio"
                name="bajaj_full_family_type"
                checked={active}
                onChange={() => onChange(opt.id)}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={cn(
                  "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                  active
                    ? "border-[#205F99] dark:border-sky-400"
                    : "border-[#CBD5E1] dark:border-slate-600 hover:border-[#94A3B8]"
                )}
              >
                {active && (
                  <span className="h-2 w-2 rounded-full bg-[#205F99] dark:bg-sky-400" />
                )}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                  <span>{opt.title}</span>
                  <span className="rounded bg-[#EAF3FA] dark:bg-sky-950/70 px-1.5 py-0.5 text-[9px] font-bold text-[#205F99] dark:text-sky-300">
                    #{opt.code}
                  </span>
                </p>
                <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 leading-snug">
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
