"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { DobInput } from "@/components/ui/dob-input";

function isoToDdMmYyyy(iso?: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec((iso || "").trim());
  if (!match) return "";
  return `${match[3]}-${match[2]}-${match[1]}`;
}

function ddMmYyyyToIso(dmy?: string): string | null {
  const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec((dmy || "").trim());
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const d = new Date(year, month - 1, day);
  if (
    d.getFullYear() !== year ||
    d.getMonth() !== month - 1 ||
    d.getDate() !== day
  ) {
    return null;
  }
  return `${match[3]}-${match[2]}-${match[1]}`;
}

interface DatePickerProps {
  id?: string;
  value: string;
  onChange: (isoDate: string) => void;
  minDate?: string;
  placeholder?: string;
  error?: boolean;
  disabled?: boolean;
  allowFutureDates?: boolean;
  className?: string;
}

/**
 * ISO (YYYY-MM-DD) DatePicker rendered with the unified DD-MM-YYYY type-in & calendar DobInput UI.
 */
export function DatePicker({
  id,
  value,
  onChange,
  minDate,
  placeholder = "DD-MM-YYYY",
  error = false,
  disabled = false,
  allowFutureDates = true,
  className,
}: DatePickerProps) {
  const externalDmy = useMemo(() => isoToDdMmYyyy(value), [value]);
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
        onChange("");
      }
      return;
    }
    const iso = ddMmYyyyToIso(nextDmy);
    if (iso) {
      lastCommittedRef.current = nextDmy;
      onChange(iso);
    } else if (lastCommittedRef.current !== "") {
      lastCommittedRef.current = "";
      onChange("");
    }
  };

  return (
    <DobInput
      id={id}
      value={textValue}
      onChange={handleChange}
      placeholder={placeholder}
      error={error}
      disabled={disabled}
      allowFutureDates={allowFutureDates}
      minDate={minDate}
      minYear={1900}
      className={className}
    />
  );
}
