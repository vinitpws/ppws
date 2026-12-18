"use client";

import React, { useEffect, useMemo, useState } from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { AppSelect } from "@/components/ui/app-select";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function parseIsoDate(iso?: string): Date | null {
  if (!iso) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso.trim());
  if (!match) return null;
  const d = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return isNaN(d.getTime()) ? null : d;
}

function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDdMmYyyy(iso?: string): string {
  const d = parseIsoDate(iso);
  if (!d) return "";
  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

interface DatePickerProps {
  id?: string;
  value: string;
  onChange: (isoDate: string) => void;
  minDate?: string;
  placeholder?: string;
  error?: boolean;
  disabled?: boolean;
}

/**
 * Popover calendar DatePicker displaying dd/MM/yyyy format with month & year dropdowns.
 */
export function DatePicker({
  id,
  value,
  onChange,
  minDate,
  placeholder = "dd/MM/yyyy",
  error = false,
  disabled = false,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);

  const selectedDate = useMemo(() => parseIsoDate(value), [value]);
  const minParsed = useMemo(() => parseIsoDate(minDate), [minDate]);

  const initialCursor = selectedDate || minParsed || new Date();
  const [viewYear, setViewYear] = useState(initialCursor.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialCursor.getMonth());

  useEffect(() => {
    if (open) {
      const target = selectedDate || minParsed || new Date();
      setViewYear(target.getFullYear());
      setViewMonth(target.getMonth());
    }
  }, [open, selectedDate, minParsed]);

  const yearOptions = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const list: { label: string; value: string }[] = [];
    for (let y = currentYear - 30; y <= currentYear + 30; y++) {
      list.push({ label: String(y), value: String(y) });
    }
    return list;
  }, []);

  const monthOptions = useMemo(
    () => MONTHS.map((m, idx) => ({ label: m, value: String(idx) })),
    []
  );

  const calendarCells = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: Array<number | null> = [];
    for (let i = 0; i < firstDayOfMonth; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    return cells;
  }, [viewYear, viewMonth]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const displayText = formatDdMmYyyy(value);

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      <PopoverPrimitive.Trigger asChild>
        <button
          id={id}
          type="button"
          disabled={disabled}
          className={cn(
            "flex h-11 w-full items-center justify-between rounded-lg border bg-[var(--surface)] px-3.5 text-sm transition-all cursor-pointer select-none",
            "hover:border-[var(--teal)]/60 focus:outline-none focus:ring-2 focus:ring-[var(--teal)]/20 focus:border-[var(--teal)]",
            error
              ? "border-[var(--error)] focus:border-[var(--error)] focus:ring-[var(--error)]/20"
              : "border-[var(--input-border)]",
            disabled && "cursor-not-allowed opacity-50"
          )}
        >
          <span className="inline-flex items-center gap-2.5 truncate">
            <CalendarIcon className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
            <span
              className={
                displayText
                  ? "text-[var(--text-primary)] font-medium"
                  : "text-[var(--text-muted)]"
              }
            >
              {displayText || placeholder}
            </span>
          </span>
          {value && !disabled && (
            <span
              role="button"
              tabIndex={-1}
              aria-label="Clear date"
              onClick={(e) => {
                e.stopPropagation();
                onChange("");
              }}
              className="rounded p-0.5 text-[var(--text-muted)] hover:bg-[var(--section-teal)] hover:text-[var(--teal-dark)]"
            >
              <X className="h-3.5 w-3.5" />
            </span>
          )}
        </button>
      </PopoverPrimitive.Trigger>

      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="start"
          sideOffset={6}
          className="z-[99999] w-80 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 shadow-xl outline-none"
        >
          {/* Month & Year Controls */}
          <div className="flex items-center justify-between gap-1.5 mb-3">
            <button
              type="button"
              onClick={goPrevMonth}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-primary)] hover:bg-[var(--section-teal)] hover:text-[var(--teal-dark)] cursor-pointer"
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="flex flex-1 items-center gap-1.5">
              <AppSelect
                size="sm"
                searchable={false}
                value={String(viewMonth)}
                options={monthOptions}
                onChange={(val) => setViewMonth(Number(val))}
                className="h-8 text-xs px-2"
              />
              <AppSelect
                size="sm"
                searchable={false}
                value={String(viewYear)}
                options={yearOptions}
                onChange={(val) => setViewYear(Number(val))}
                className="h-8 w-[84px] text-xs px-2"
              />
            </div>

            <button
              type="button"
              onClick={goNextMonth}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-primary)] hover:bg-[var(--section-teal)] hover:text-[var(--teal-dark)] cursor-pointer"
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1 mb-1.5 text-center">
            {WEEKDAYS.map((w) => (
              <span
                key={w}
                className="text-[11px] font-semibold text-[var(--text-secondary)] py-1"
              >
                {w}
              </span>
            ))}
          </div>

          {/* Day Grid */}
          <div className="grid grid-cols-7 gap-1">
            {calendarCells.map((day, idx) => {
              if (!day) return <div key={`empty-${idx}`} />;
              const cellDate = new Date(viewYear, viewMonth, day);
              const cellIso = toIsoDate(cellDate);
              const isSelected = value === cellIso;
              const isDisabled = Boolean(
                minParsed &&
                  cellDate <
                    new Date(
                      minParsed.getFullYear(),
                      minParsed.getMonth(),
                      minParsed.getDate()
                    )
              );

              return (
                <button
                  key={cellIso}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => {
                    onChange(cellIso);
                    setOpen(false);
                  }}
                  className={cn(
                    "h-8 w-full rounded-lg text-xs font-medium transition-colors cursor-pointer",
                    isSelected
                      ? "bg-[var(--teal-dark)] text-white font-semibold"
                      : "text-[var(--text-primary)] hover:bg-[var(--section-teal)] hover:text-[var(--teal-dark)]",
                    isDisabled &&
                      "opacity-35 pointer-events-none hover:bg-transparent"
                  )}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
