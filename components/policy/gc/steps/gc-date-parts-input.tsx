"use client";

import React from "react";
import { AppSelect } from "@/components/ui/app-select";
import {
  DAY_OPTIONS,
  MONTH_OPTIONS,
  YEAR_OPTIONS,
} from "@/components/policy/gc/gc-proposal.utils";
import type { GcDateParts } from "@/types/gc-proposal";
import { cn } from "@/lib/utils";

interface GcDatePartsInputProps {
  idPrefix: string;
  value: GcDateParts;
  onChange: (next: GcDateParts) => void;
  error?: boolean;
  disabled?: boolean;
  className?: string;
}

/**
 * Compact three-dropdown Day / Month / Year date selector using design-system AppSelect.
 */
export function GcDatePartsInput({
  idPrefix,
  value,
  onChange,
  error = false,
  disabled = false,
  className,
}: GcDatePartsInputProps) {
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
        options={YEAR_OPTIONS}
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
