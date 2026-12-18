"use client";

import React from "react";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

interface StatusToggleCellProps {
  isActive: boolean;
  isLoading?: boolean;
  disabled?: boolean;
  onToggle: (checked: boolean) => void;
  ariaLabel?: string;
}

export function StatusToggleCell({
  isActive,
  isLoading = false,
  disabled = false,
  onToggle,
  ariaLabel = "Toggle status",
}: StatusToggleCellProps) {
  return (
    <div className="flex items-center gap-2.5" onClick={(e) => e.stopPropagation()}>
      <Switch
        size="sm"
        checked={isActive}
        disabled={disabled || isLoading}
        onCheckedChange={onToggle}
        aria-label={ariaLabel}
      />
      <span
        className={cn(
          "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium tracking-tight select-none transition-all",
          isActive
            ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20"
            : "bg-slate-500/10 text-slate-600 dark:text-slate-400 border border-slate-500/20",
          isLoading && "opacity-60"
        )}
      >
        <span
          className={cn(
            "h-1.5 w-1.5 rounded-full transition-transform",
            isActive
              ? "bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.6)]"
              : "bg-slate-400",
            isLoading && "animate-ping"
          )}
        />
        {isLoading ? "Updating..." : isActive ? "Active" : "Inactive"}
      </span>
    </div>
  );
}
