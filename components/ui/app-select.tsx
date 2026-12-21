"use client";

import React from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface AppSelectOption {
  label: string;
  value: string;
  disabled?: boolean;
}

interface AppSelectProps {
  id?: string;
  options: AppSelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  searchable?: boolean;
  isLoading?: boolean;
  disabled?: boolean;
  error?: boolean;
  size?: "sm" | "default" | "lg";
  className?: string;
}

/**
 * Reusable searchable AppSelect built atop the design-system Select component.
 */
export function AppSelect({
  id,
  options,
  value,
  onChange,
  placeholder = "Select an option...",
  searchPlaceholder = "Search option...",
  searchable = true,
  isLoading = false,
  disabled = false,
  error = false,
  size = "default",
  className,
}: AppSelectProps) {
  const uniqueOptions = React.useMemo(() => {
    const seen = new Set<string>();
    const result: AppSelectOption[] = [];
    for (const opt of options) {
      if (seen.has(opt.value)) continue;
      seen.add(opt.value);
      result.push(opt);
    }
    return result;
  }, [options]);

  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger
        id={id}
        size={size}
        disabled={disabled || isLoading}
        className={cn(
          error &&
            "border-[var(--error)] focus:border-[var(--error)] focus:ring-[var(--error)]/20",
          className
        )}
      >
        {isLoading ? (
          <span className="inline-flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--teal)]" />
            Loading options...
          </span>
        ) : (
          <SelectValue placeholder={placeholder} />
        )}
      </SelectTrigger>
      <SelectContent
        searchable={searchable}
        searchPlaceholder={searchPlaceholder}
        className="max-h-72"
      >
        {uniqueOptions.length === 0 ? (
          <div className="px-3 py-4 text-center text-xs text-[var(--text-muted)]">
            No options available
          </div>
        ) : (
          uniqueOptions.map((opt) => (
            <SelectItem
              key={opt.value}
              value={opt.value}
              disabled={opt.disabled}
            >
              {opt.label}
            </SelectItem>
          ))
        )}
      </SelectContent>
    </Select>
  );
}
