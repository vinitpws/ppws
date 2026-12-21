"use client";

import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export interface MobileRecordField {
  label: string;
  value: React.ReactNode;
}

interface MobileRecordCardProps {
  headerLeft?: React.ReactNode;
  headerRight?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  badges?: React.ReactNode;
  metrics?: MobileRecordField[];
  footerLeft?: React.ReactNode;
  footerRight?: React.ReactNode;
  onClick?: () => void;
  className?: string;
}

/**
 * Shared mobile-first record card used by dashboard tables on screens below `md`.
 */
export function MobileRecordCard({
  headerLeft,
  headerRight,
  title,
  subtitle,
  badges,
  metrics,
  footerLeft,
  footerRight,
  onClick,
  className,
}: MobileRecordCardProps) {
  return (
    <Card
      onClick={onClick}
      className={cn(
        "border border-[var(--border)] bg-[var(--surface)] transition-all",
        onClick &&
          "cursor-pointer hover:border-[var(--teal)]/45 active:scale-[0.995]",
        className
      )}
    >
      <CardContent className="p-3.5 space-y-2.5">
        {(headerLeft || headerRight) && (
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">{headerLeft}</div>
            {headerRight && (
              <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0">
                {headerRight}
              </div>
            )}
          </div>
        )}

        <div className="space-y-1 min-w-0">
          <div className="text-sm font-semibold text-[var(--text-primary)] leading-snug break-words">
            {title}
          </div>
          {subtitle && (
            <div className="text-xs text-[var(--text-secondary)] leading-relaxed break-words">
              {subtitle}
            </div>
          )}
          {badges && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {badges}
            </div>
          )}
        </div>

        {metrics && metrics.length > 0 && (
          <div className="grid grid-cols-2 gap-2 rounded-lg border border-[var(--border-light)] bg-[var(--background)] p-2.5">
            {metrics.map((metric) => (
              <div key={metric.label} className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)] truncate">
                  {metric.label}
                </p>
                <div className="mt-0.5 text-xs font-semibold text-[var(--text-primary)] truncate">
                  {metric.value}
                </div>
              </div>
            ))}
          </div>
        )}

        {(footerLeft || footerRight) && (
          <div
            className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-light)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2">{footerLeft}</div>
            <div className="flex items-center gap-1.5 ml-auto">
              {footerRight}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
