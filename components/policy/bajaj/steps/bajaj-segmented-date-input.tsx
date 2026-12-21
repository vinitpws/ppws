"use client";

import React, { useMemo } from "react";
import { AppSelect } from "@/components/ui/app-select";
import {
  buildYearOptions,
  DAY_OPTIONS,
  MONTH_OPTIONS,
  YEAR_OPTIONS,
} from "@/components/policy/gc/gc-proposal.utils";
import type { BajajDateParts } from "@/types/bajaj-proposal";
import { cn } from "@/lib/utils";

interface BajajDatePartsInputProps {
  idPrefix: string;
  value: BajajDateParts;
  onChange: (next: BajajDateParts) => void;
  error?: boolean;
  disabled?: boolean;
  allowFutureYears?: number;
  className?: string;
}

/**
 * Compact three-dropdown Day / Month / Year date selector matching Nominee DOB UI.
 */
export function BajajSegmentedDateInput({
  idPrefix,
  value,
  onChange,
  error = false,
  disabled = false,
  allowFutureYears = 0,
  className,
}: BajajDatePartsInputProps) {
  const yearOptions = useMemo(() => {
    if (!allowFutureYears || allowFutureYears <= 0) return YEAR_OPTIONS;
    const base = buildYearOptions(1920);
    const currentYear = new Date().getFullYear();
    const future: typeof YEAR_OPTIONS = [];
    for (let y = currentYear + allowFutureYears; y > currentYear; y--) {
      future.push({ label: String(y), value: String(y) });
    }
    return [...future, ...base];
  }, [allowFutureYears]);

  return (
    <div
      className={cn(
        "grid w-full sm:max-w-[348px] grid-cols-[minmax(58px,0.9fr)_minmax(108px,1.5fr)_minmax(74px,1.1fr)] gap-1.5",
        className
      )}
    >
      <AppSelect
        id={`${idPrefix}-day`}
        size="sm"
        options={DAY_OPTIONS}
        value={value.day}
        onChange={(day) => onChange({ ...value, day })}
        placeholder="DD"
        searchable={false}
        error={error}
        disabled={disabled}
        className="px-2 sm:px-2.5"
      />
      <AppSelect
        id={`${idPrefix}-month`}
        size="sm"
        options={MONTH_OPTIONS}
        value={value.month}
        onChange={(month) => onChange({ ...value, month })}
        placeholder="Month"
        searchable={false}
        error={error}
        disabled={disabled}
        className="px-2 sm:px-2.5"
      />
      <AppSelect
        id={`${idPrefix}-year`}
        size="sm"
        options={yearOptions}
        value={value.year}
        onChange={(year) => onChange({ ...value, year })}
        placeholder="YYYY"
        searchPlaceholder="Year..."
        error={error}
        disabled={disabled}
        className="px-2 sm:px-2.5"
      />
    </div>
  );
}
