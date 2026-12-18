"use client";

import React from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Clean bordered section box used inside Preview modals.
 */
export function PreviewSectionBox({
  title,
  icon: Icon,
  badge,
  children,
  className,
}: {
  title: string;
  icon: LucideIcon;
  badge?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]",
        className
      )}
    >
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border-light)] bg-[var(--surface-secondary)]/70 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[var(--section-teal)] text-[var(--teal-dark)]">
            <Icon className="h-3.5 w-3.5" />
          </span>
          <h4 className="text-xs font-semibold tracking-wide text-[var(--text-primary)]">
            {title}
          </h4>
        </div>
        {badge}
      </div>
      <div className="p-3.5">{children}</div>
    </section>
  );
}

/**
 * Compact boxed key-value tile inside a PreviewSectionBox.
 */
export function PreviewFieldBox({
  label,
  value,
  spanFull = false,
  children,
}: {
  label: string;
  value?: React.ReactNode;
  spanFull?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-lg border border-[var(--border-light)] bg-[var(--background)] px-3 py-2.5",
        spanFull && "sm:col-span-2"
      )}
    >
      <p className="text-[10px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
        {label}
      </p>
      <div className="mt-1 text-xs font-medium text-[var(--text-primary)] break-words">
        {children ?? (value || "—")}
      </div>
    </div>
  );
}
