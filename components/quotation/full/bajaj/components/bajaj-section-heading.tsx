"use client";

import React from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface BajajSectionHeadingProps {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  badge?: React.ReactNode;
  rightSlot?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

export function BajajSectionHeading({
  title,
  subtitle,
  icon: Icon,
  badge,
  rightSlot,
  children,
  className,
}: BajajSectionHeadingProps) {
  return (
    <section
      className={cn(
        "rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-2xs transition-shadow hover:shadow-xs overflow-hidden",
        className
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 border-b border-[var(--border)] bg-[var(--surface-secondary)]/40 px-4 py-3 sm:px-5 sm:py-3.5">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <span className="h-6 w-1 shrink-0 rounded-full bg-[#0b7ac0]" />
          {Icon && (
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0b7ac0]/10 dark:bg-[#0b7ac0]/25 text-[#0b7ac0] dark:text-sky-400">
              <Icon className="h-4 w-4" />
            </span>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm sm:text-base font-bold text-[var(--text-primary)] truncate">
                {title}
              </h2>
              {badge}
            </div>
            {subtitle && (
              <p className="text-[11px] sm:text-xs text-[var(--text-secondary)]">
                {subtitle}
              </p>
            )}
          </div>
        </div>
        {rightSlot && <div className="shrink-0">{rightSlot}</div>}
      </div>

      <div className="p-3.5 sm:p-5 2xl:p-6">{children}</div>
    </section>
  );
}
