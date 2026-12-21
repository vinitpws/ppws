"use client";

import * as React from "react";
import { Input, type InputProps } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface MobileNumberInputProps extends InputProps {
  prefixText?: string;
}

/**
 * Reusable 10-digit Indian mobile number input with a static disabled-style `+91` prefix addon.
 */
export const MobileNumberInput = React.forwardRef<
  HTMLInputElement,
  MobileNumberInputProps
>(
  (
    {
      className,
      error,
      disabled,
      prefixText = "+91",
      type = "tel",
      inputMode = "numeric",
      maxLength = 10,
      ...props
    },
    ref
  ) => {
    return (
      <div className="flex w-full items-stretch">
        <span
          aria-hidden="true"
          className={cn(
            "inline-flex shrink-0 items-center justify-center rounded-l-lg border border-r-0 px-3 text-xs font-semibold tabular-nums select-none cursor-not-allowed transition-colors",
            "bg-[var(--surface-muted)] text-[var(--text-muted)] dark:bg-slate-800/80 dark:text-slate-400",
            error ? "border-[var(--error)]" : "border-[var(--input-border)]",
            disabled && "opacity-50"
          )}
        >
          {prefixText}
        </span>
        <Input
          ref={ref}
          type={type}
          inputMode={inputMode}
          maxLength={maxLength}
          disabled={disabled}
          error={error}
          className={cn("rounded-l-none", className)}
          {...props}
        />
      </div>
    );
  }
);
MobileNumberInput.displayName = "MobileNumberInput";
