"use client";

import React from "react";
import { FormFieldLabel, FormSectionCard } from "@/components/ui/form-primitives";
import {
  ErrMsg,
  TRAVEL_ERROR_BORDER_CLASS,
} from "@/components/quotation/travel/bajaj/TravelErrMsg";
import { TRAVEL_TOOLTIPS } from "@/components/quotation/travel/bajaj/travelConstants";
import { cn } from "@/lib/utils";
import type { TravelPolicyType } from "@/types/travel-quotation";
import { ShieldCheck, User, Users } from "lucide-react";

interface TravelPolicyTypeSelectorProps {
  value: string;
  onChange: (nextType: TravelPolicyType) => void;
  error?: string;
}

const POLICY_TYPE_OPTIONS: ReadonlyArray<{
  id: TravelPolicyType;
  title: string;
  desc: string;
  badge: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: "INDIVIDUAL",
    title: "Individual",
    desc: "Dedicated travel protection for 1 solo traveller",
    badge: "1 Traveller",
    icon: User,
  },
  {
    id: "FAMILY_FLOATER",
    title: "Family (Floater)",
    desc: "Shared travel coverage for 2 or more family members",
    badge: "2+ Travellers",
    icon: Users,
  },
];

/**
 * Policy coverage type selector (Individual vs Family Floater) with inline validation.
 */
export function TravelPolicyTypeSelector({
  value,
  onChange,
  error,
}: TravelPolicyTypeSelectorProps) {
  return (
    <FormSectionCard
      title="1. Policy Type Configuration"
      description="Choose whether this travel policy covers a single individual or a family under a floater sum insured."
      icon={ShieldCheck}
      brandTone="blue"
      className={cn(error && TRAVEL_ERROR_BORDER_CLASS)}
    >
      <div className="space-y-3">
        <div>
          <FormFieldLabel
            required
            tooltip={TRAVEL_TOOLTIPS.policyType}
            brandTone="blue"
          >
            Policy Coverage Type
          </FormFieldLabel>
          <p className="text-[11px] text-[var(--text-secondary)] -mt-0.5">
            Switching to Individual keeps only the primary traveller as Head of Family.
          </p>
          <ErrMsg msg={error} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {POLICY_TYPE_OPTIONS.map((opt) => {
            const active = value === opt.id;
            const Icon = opt.icon;
            return (
              <label
                key={opt.id}
                className={cn(
                  "flex items-start gap-3 rounded-xl border p-3.5 bg-[var(--surface)] transition-colors cursor-pointer select-none",
                  active
                    ? "border-[#205F99] bg-[#EAF3FA]/40 dark:border-sky-400 dark:bg-sky-950/30"
                    : error
                      ? "border-red-400 hover:border-red-500"
                      : "border-[var(--border)] hover:border-[#94A3B8]"
                )}
              >
                <input
                  type="radio"
                  name="bajaj_travel_policy_type"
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
                      : "border-[#CBD5E1] dark:border-slate-600"
                  )}
                >
                  {active && (
                    <span className="h-2 w-2 rounded-full bg-[#205F99] dark:bg-sky-400" />
                  )}
                </span>

                <span
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                    active
                      ? "bg-[#205F99] text-white"
                      : "bg-[#EAF3FA] text-[#205F99] dark:bg-sky-950/60 dark:text-sky-300"
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <p className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                      {opt.title}
                    </p>
                    <span className="rounded-full border border-[#BFDBFE] bg-[#EAF3FA] px-2 py-0.5 text-[10px] font-semibold text-[#205F99] dark:border-sky-800 dark:bg-sky-950/70 dark:text-sky-300">
                      {opt.badge}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 leading-snug">
                    {opt.desc}
                  </p>
                </div>
              </label>
            );
          })}
        </div>
      </div>
    </FormSectionCard>
  );
}

export { TravelPolicyTypeSelector as TravelPolicyType };
