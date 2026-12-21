"use client";

import React from "react";
import type { ActiveRiderBadge } from "@/components/policy/bajaj/bajaj-rider.utils";
import { CheckCircle2, ShieldCheck, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const BADGE_THEMES = [
  {
    pill: "border-blue-200 bg-blue-50/85 text-blue-800 dark:border-blue-800/70 dark:bg-blue-950/45 dark:text-blue-200",
    dot: "bg-blue-500",
    val: "bg-blue-600/15 text-blue-900 dark:text-blue-100",
  },
  {
    pill: "border-purple-200 bg-purple-50/85 text-purple-800 dark:border-purple-800/70 dark:bg-purple-950/45 dark:text-purple-200",
    dot: "bg-purple-500",
    val: "bg-purple-600/15 text-purple-900 dark:text-purple-100",
  },
  {
    pill: "border-emerald-200 bg-emerald-50/85 text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/45 dark:text-emerald-200",
    dot: "bg-emerald-500",
    val: "bg-emerald-600/15 text-emerald-900 dark:text-emerald-100",
  },
  {
    pill: "border-amber-200 bg-amber-50/85 text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/45 dark:text-amber-200",
    dot: "bg-amber-500",
    val: "bg-amber-600/15 text-amber-900 dark:text-amber-100",
  },
  {
    pill: "border-pink-200 bg-pink-50/85 text-pink-800 dark:border-pink-800/70 dark:bg-pink-950/45 dark:text-pink-200",
    dot: "bg-pink-500",
    val: "bg-pink-600/15 text-pink-900 dark:text-pink-100",
  },
  {
    pill: "border-indigo-200 bg-indigo-50/85 text-indigo-800 dark:border-indigo-800/70 dark:bg-indigo-950/45 dark:text-indigo-200",
    dot: "bg-indigo-500",
    val: "bg-indigo-600/15 text-indigo-900 dark:text-indigo-100",
  },
  {
    pill: "border-cyan-200 bg-cyan-50/85 text-cyan-800 dark:border-cyan-800/70 dark:bg-cyan-950/45 dark:text-cyan-200",
    dot: "bg-cyan-500",
    val: "bg-cyan-600/15 text-cyan-900 dark:text-cyan-100",
  },
  {
    pill: "border-rose-200 bg-rose-50/85 text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/45 dark:text-rose-200",
    dot: "bg-rose-500",
    val: "bg-rose-600/15 text-rose-900 dark:text-rose-100",
  },
] as const;

export function ActiveRiderBadgesRow({
  badges,
  title = "Active Riders & Covers Summary",
  emptyText,
  compact = false,
}: {
  badges: ActiveRiderBadge[];
  title?: string;
  emptyText?: string;
  compact?: boolean;
}) {
  if (badges.length === 0) {
    if (!emptyText) return null;
    return (
      <p className="text-[11px] italic text-[var(--text-muted)]">
        {emptyText}
      </p>
    );
  }

  return (
    <div className={cn("space-y-2", compact && "space-y-1.5")}>
      {title && (
        <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0277BD] dark:text-sky-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          {title}
        </p>
      )}
      <div className="flex flex-wrap gap-1.5">
        {badges.map((badge, idx) => {
          const theme = BADGE_THEMES[idx % BADGE_THEMES.length];
          return (
            <span
              key={badge.key}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold backdrop-blur-xs shadow-2xs",
                theme.pill
              )}
            >
              <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", theme.dot)} />
              <span>{badge.label}</span>
              {badge.value && (
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.2 text-[10px] font-bold tabular-nums",
                    theme.val
                  )}
                >
                  {badge.value}
                </span>
              )}
            </span>
          );
        })}
      </div>
    </div>
  );
}

export function GlassyBlueAddonBadgesRow({
  badges,
}: {
  badges: ActiveRiderBadge[];
}) {
  return (
    <div className="space-y-2 pt-2 border-t border-[var(--border-light)]">
      <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0277BD] dark:text-sky-300">
        <Sparkles className="h-3.5 w-3.5" />
        Selected Add-ons, Riders &amp; Benefits ({badges.length})
      </p>

      {badges.length === 0 ? (
        <p className="text-[11px] italic text-[var(--text-muted)]">
          Standard base coverage (no optional add-on covers selected).
        </p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {badges.map((badge) => (
            <span
              key={badge.key}
              className="inline-flex items-center gap-1.5 rounded-full border border-blue-300/60 bg-blue-500/10 px-2.5 py-1 text-[11px] font-semibold text-[#0277BD] backdrop-blur-md dark:border-sky-700/60 dark:bg-sky-900/30 dark:text-sky-200"
            >
              <CheckCircle2 className="h-3 w-3 shrink-0" />
              <span>{badge.label}</span>
              {badge.value && (
                <span className="rounded-full bg-[#0277BD]/15 px-1.5 py-0.2 text-[10px] font-bold tabular-nums dark:bg-sky-400/20">
                  {badge.value}
                </span>
              )}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
