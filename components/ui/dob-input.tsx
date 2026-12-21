"use client";

import * as React from "react";
import * as Popover from "@radix-ui/react-popover";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { AppSelect, type AppSelectOption } from "@/components/ui/app-select";

export interface DobInputProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  error?: boolean;
  disabled?: boolean;
  className?: string;
  minYear?: number;
  maxYear?: number;
  allowFutureDates?: boolean;
  minDate?: string;
}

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

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Formats continuous digit entry into `DD-MM-YYYY` without trailing hyphens
 * so users can backspace naturally across separators.
 */
export function formatDobDigits(raw: string): string {
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec((raw || "").trim());
  if (isoMatch) {
    return `${isoMatch[3]}-${isoMatch[2]}-${isoMatch[1]}`;
  }
  const digits = (raw || "").replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}-${digits.slice(2)}`;
  return `${digits.slice(0, 2)}-${digits.slice(2, 4)}-${digits.slice(4)}`;
}

function parseFlexibleDate(
  val: string,
  minYear: number,
  maxYear: number
): { year: number; month: number; day: number } | null {
  const trimmed = (val || "").trim();
  const dmy = /^(\d{2})[-\/](\d{2})[-\/](\d{4})$/.exec(trimmed);
  const ymd = !dmy ? /^(\d{4})[-\/](\d{2})[-\/](\d{2})/.exec(trimmed) : null;

  let day = 0;
  let month = 0;
  let year = 0;

  if (dmy) {
    day = Number(dmy[1]);
    month = Number(dmy[2]);
    year = Number(dmy[3]);
  } else if (ymd) {
    year = Number(ymd[1]);
    month = Number(ymd[2]);
    day = Number(ymd[3]);
  } else {
    return null;
  }

  if (year < minYear || year > maxYear) return null;
  const d = new Date(year, month - 1, day);
  if (
    d.getFullYear() !== year ||
    d.getMonth() !== month - 1 ||
    d.getDate() !== day
  ) {
    return null;
  }
  return { year, month: month - 1, day };
}

function formatPartsToDob(
  year: number,
  monthIndex: number,
  day: number
): string {
  return `${pad(day)}-${pad(monthIndex + 1)}-${year}`;
}

export function DobInput({
  id,
  value,
  onChange,
  placeholder = "DD-MM-YYYY",
  error = false,
  disabled = false,
  className,
  minYear = 1900,
  maxYear,
  allowFutureDates = false,
  minDate,
}: DobInputProps) {
  const today = React.useMemo(() => {
    const t = new Date();
    t.setHours(23, 59, 59, 999);
    return t;
  }, []);

  const effectiveMaxYear =
    maxYear ?? (allowFutureDates ? today.getFullYear() + 20 : today.getFullYear());

  const defaultViewYear = React.useMemo(() => {
    if (allowFutureDates) {
      return Math.min(effectiveMaxYear, Math.max(minYear, today.getFullYear()));
    }
    return Math.min(effectiveMaxYear, Math.max(minYear, today.getFullYear() - 25));
  }, [allowFutureDates, effectiveMaxYear, minYear, today]);

  const parsed = React.useMemo(
    () => parseFlexibleDate(value, minYear, effectiveMaxYear),
    [value, minYear, effectiveMaxYear]
  );

  const minDateObj = React.useMemo(() => {
    if (!minDate) return null;
    const p = parseFlexibleDate(minDate, 1900, 2100);
    if (!p) return null;
    const dt = new Date(p.year, p.month, p.day);
    dt.setHours(0, 0, 0, 0);
    return dt;
  }, [minDate]);

  const [open, setOpen] = React.useState(false);
  const [viewYear, setViewYear] = React.useState(
    () => parsed?.year ?? defaultViewYear
  );
  const [viewMonth, setViewMonth] = React.useState(
    () => parsed?.month ?? today.getMonth()
  );

  React.useEffect(() => {
    if (parsed) {
      setViewYear(parsed.year);
      setViewMonth(parsed.month);
    } else if (!value) {
      setViewYear(defaultViewYear);
      setViewMonth(today.getMonth());
    }
  }, [parsed, value, defaultViewYear, today]);

  const handleOpenChange = (nextOpen: boolean) => {
    if (disabled) return;
    if (nextOpen) {
      if (parsed) {
        setViewYear(parsed.year);
        setViewMonth(parsed.month);
      } else if (!value) {
        setViewYear(defaultViewYear);
        setViewMonth(today.getMonth());
      }
    }
    setOpen(nextOpen);
  };

  const monthOptions: AppSelectOption[] = React.useMemo(
    () => MONTHS.map((m, i) => ({ value: String(i), label: m })),
    []
  );

  const yearOptions: AppSelectOption[] = React.useMemo(() => {
    const years: AppSelectOption[] = [];
    for (let y = effectiveMaxYear; y >= minYear; y--) {
      years.push({ value: String(y), label: String(y) });
    }
    return years;
  }, [effectiveMaxYear, minYear]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatDobDigits(e.target.value);
    onChange(formatted);
  };

  const prevMonth = () => {
    if (viewMonth === 0) {
      if (viewYear > minYear) {
        setViewMonth(11);
        setViewYear((y) => y - 1);
      }
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      if (viewYear < effectiveMaxYear) {
        setViewMonth(0);
        setViewYear((y) => y + 1);
      }
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();

  const isSelectedDay = (day: number) =>
    parsed?.year === viewYear &&
    parsed?.month === viewMonth &&
    parsed?.day === day;

  const isTodayDay = (day: number) =>
    today.getFullYear() === viewYear &&
    today.getMonth() === viewMonth &&
    today.getDate() === day;

  const isDisabledDay = (day: number) => {
    const d = new Date(viewYear, viewMonth, day);
    if (!allowFutureDates && d.getTime() > today.getTime()) return true;
    if (minDateObj && d.getTime() < minDateObj.getTime()) return true;
    return false;
  };

  const selectDay = (day: number) => {
    if (isDisabledDay(day)) return;
    onChange(formatPartsToDob(viewYear, viewMonth, day));
    setOpen(false);
  };

  const displayValue = formatDobDigits(value || "");

  return (
    <Popover.Root open={open} onOpenChange={handleOpenChange}>
      <Popover.Anchor asChild>
        <div className="relative w-full">
          <Input
            id={id}
            type="text"
            inputMode="numeric"
            maxLength={10}
            disabled={disabled}
            value={displayValue}
            onChange={handleInputChange}
            placeholder={placeholder}
            className={cn(
              "h-11 w-full rounded-lg border-[var(--input-border)] pr-10 tabular-nums",
              error &&
                "border-[var(--error)] focus-visible:border-[var(--error)] focus-visible:ring-[var(--error)]/25",
              className
            )}
          />

          <Popover.Trigger asChild>
            <button
              type="button"
              disabled={disabled}
              aria-label="Open calendar"
              className={cn(
                "absolute right-1.5 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-md text-[#64748B] transition-colors cursor-pointer",
                !disabled &&
                  "hover:bg-[#E8F1FA] hover:text-[#205F99] dark:hover:bg-slate-800 dark:hover:text-sky-300",
                open &&
                  "bg-[#E8F1FA] text-[#205F99] dark:bg-slate-800 dark:text-sky-300",
                disabled && "cursor-not-allowed opacity-50"
              )}
            >
              <CalendarIcon className="h-4 w-4" />
            </button>
          </Popover.Trigger>
        </div>
      </Popover.Anchor>

      <Popover.Portal>
        <Popover.Content
          side="bottom"
          align="start"
          sideOffset={6}
          collisionPadding={12}
          className="z-[99999] w-[296px] rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2.5 shadow-lg outline-none"
        >
          {/* Month / Year Navigation */}
          <div className="mb-2 flex items-center gap-1.5">
            <button
              type="button"
              onClick={prevMonth}
              aria-label="Previous month"
              className="flex h-8 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="grid flex-1 grid-cols-[1.25fr_0.95fr] gap-1.5">
              <AppSelect
                size="sm"
                searchable={false}
                value={String(viewMonth)}
                onChange={(val) => setViewMonth(Number(val))}
                options={monthOptions}
                placeholder="Month"
                className="h-8 px-2 text-xs"
              />
              <AppSelect
                size="sm"
                searchable
                searchPlaceholder="Year..."
                value={String(viewYear)}
                onChange={(val) => setViewYear(Number(val))}
                options={yearOptions}
                placeholder="Year"
                className="h-8 px-2 text-xs"
              />
            </div>

            <button
              type="button"
              onClick={nextMonth}
              aria-label="Next month"
              className="flex h-8 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Weekday Headers */}
          <div className="mb-1 grid grid-cols-7 text-center">
            {WEEKDAYS.map((wd) => (
              <span
                key={wd}
                className="py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]"
              >
                {wd}
              </span>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-0.5 text-center">
            {Array.from({ length: firstDayOfWeek }).map((_, i) => (
              <span key={`empty-${i}`} />
            ))}
            {Array.from({ length: daysInMonth }, (_, idx) => idx + 1).map(
              (day) => {
                const selected = isSelectedDay(day);
                const isTod = isTodayDay(day);
                const dayDisabled = isDisabledDay(day);
                return (
                  <button
                    key={day}
                    type="button"
                    disabled={dayDisabled}
                    onClick={() => selectDay(day)}
                    className={cn(
                      "mx-auto flex h-7 w-7 items-center justify-center rounded-md text-xs font-medium transition-colors",
                      selected
                        ? "bg-[#205F99] font-semibold text-white cursor-pointer"
                        : dayDisabled
                          ? "cursor-not-allowed text-[var(--text-muted)]/40"
                          : isTod
                            ? "border border-[#205F99]/50 font-semibold text-[#205F99] hover:bg-[#E8F1FA] cursor-pointer dark:text-sky-300 dark:hover:bg-slate-800"
                            : "text-[var(--text-primary)] hover:bg-[#E8F1FA] hover:text-[#205F99] cursor-pointer dark:hover:bg-slate-800 dark:hover:text-sky-300"
                    )}
                  >
                    {day}
                  </button>
                );
              }
            )}
          </div>

          {/* Clear Footer */}
          {displayValue && (
            <div className="mt-2.5 flex items-center justify-between border-t border-[var(--border)] pt-2">
              <span className="text-[11px] font-medium text-[var(--text-muted)]">
                Selected:{" "}
                <span className="text-[var(--text-primary)]">
                  {displayValue}
                </span>
              </span>
              <button
                type="button"
                onClick={() => {
                  onChange("");
                  setOpen(false);
                }}
                className="text-xs font-semibold text-[#C83E4D] hover:underline cursor-pointer"
              >
                Clear
              </button>
            </div>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
