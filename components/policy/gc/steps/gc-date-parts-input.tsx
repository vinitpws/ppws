"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { DobInput } from "@/components/ui/dob-input";
import type { GcDateParts } from "@/types/gc-proposal";
import { cn } from "@/lib/utils";

function partsToDmy(parts?: GcDateParts): string {
  const d = (parts?.day || "").trim();
  const m = (parts?.month || "").trim();
  const y = (parts?.year || "").trim();
  if (d.length === 2 && m.length === 2 && y.length === 4) {
    return `${d}-${m}-${y}`;
  }
  return "";
}

function dmyToParts(dmy: string): GcDateParts | null {
  const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec((dmy || "").trim());
  if (!match) return null;
  return {
    day: match[1],
    month: match[2],
    year: match[3],
  };
}

interface GcDatePartsInputProps {
  idPrefix: string;
  value: GcDateParts;
  onChange: (next: GcDateParts) => void;
  error?: boolean;
  disabled?: boolean;
  allowFutureYears?: boolean;
  className?: string;
}

/**
 * Unified DD-MM-YYYY date input with calendar picker backed by GcDateParts.
 */
export function GcDatePartsInput({
  idPrefix,
  value,
  onChange,
  error = false,
  disabled = false,
  allowFutureYears = false,
  className,
}: GcDatePartsInputProps) {
  const externalDmy = useMemo(() => partsToDmy(value), [value]);
  const [textValue, setTextValue] = useState(externalDmy);
  const lastCommittedRef = useRef(externalDmy);

  useEffect(() => {
    if (externalDmy !== lastCommittedRef.current) {
      lastCommittedRef.current = externalDmy;
      setTextValue(externalDmy);
    }
  }, [externalDmy]);

  const handleChange = (nextDmy: string) => {
    setTextValue(nextDmy);
    if (!nextDmy) {
      if (lastCommittedRef.current !== "") {
        lastCommittedRef.current = "";
        onChange({ day: "", month: "", year: "" });
      }
      return;
    }

    const parsed = dmyToParts(nextDmy);
    if (parsed) {
      lastCommittedRef.current = nextDmy;
      onChange(parsed);
    } else if (lastCommittedRef.current !== "") {
      lastCommittedRef.current = "";
      onChange({ day: "", month: "", year: "" });
    }
  };

  return (
    <DobInput
      id={idPrefix}
      value={textValue}
      onChange={handleChange}
      placeholder="DD-MM-YYYY"
      error={error}
      disabled={disabled}
      allowFutureDates={allowFutureYears}
      maxYear={
        allowFutureYears ? new Date().getFullYear() + 10 : new Date().getFullYear()
      }
      className={cn("h-10", className)}
    />
  );
}
