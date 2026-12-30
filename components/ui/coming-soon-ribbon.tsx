"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface ComingSoonRibbonProps {
  label?: string;
  compact?: boolean;
  className?: string;
}

/**
 * Diagonal top-right corner banner ribbon for Coming Soon cards.
 * Parent container must have `relative overflow-hidden`.
 */
export function ComingSoonRibbon({
  label = "Coming Soon",
  compact = false,
  className,
}: ComingSoonRibbonProps) {
  return (
    <div
      className={cn(
        "pointer-events-none absolute z-10 rotate-45 select-none border-y border-amber-300/90 bg-amber-500 text-center font-extrabold uppercase tracking-[0.12em] text-white shadow-xs dark:border-amber-600/80 dark:bg-amber-600",
        compact
          ? "top-3.5 -right-10 w-36 py-0.5 text-[9px]"
          : "top-4 -right-9 w-36 py-1 text-[9.5px]",
        className
      )}
    >
      {label}
    </div>
  );
}
