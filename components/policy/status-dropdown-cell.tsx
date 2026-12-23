"use client";

import React from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  isPolicyCancelAllowed,
  isPolicyTerminallyCancelled,
} from "@/helpers/policy.helper";
import type { PolicyItem, PolicyStatusAction } from "@/types/policy";
import { Ban, Check, ChevronDown, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatusDropdownCellProps {
  policy: PolicyItem;
  isBusy?: boolean;
  canManageStatus?: boolean;
  preferTop?: boolean;
  onSelectStatus: (policy: PolicyItem, nextStatus: PolicyStatusAction) => void;
}

/**
 * Interactive policy status dropdown trigger:
 * - Renders a non-interactive red `Cancelled` pill when terminally cancelled.
 * - Renders a static read-only status pill for non-admin roles.
 * - Offers Active, Deactive, and (when eligible) `Cancel Policy` for authorized admins.
 */
export function StatusDropdownCell({
  policy,
  isBusy = false,
  canManageStatus = false,
  preferTop = false,
  onSelectStatus,
}: StatusDropdownCellProps) {
  const isCancelled = isPolicyTerminallyCancelled(policy);

  if (isCancelled) {
    return (
      <span
        onClick={(e) => e.stopPropagation()}
        className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-300 whitespace-nowrap select-none"
      >
        <span className="h-1.5 w-1.5 rounded-full bg-red-500 shrink-0" />
        Cancelled
      </span>
    );
  }

  const isActive = policy.status === "ACTIVE";
  const cancelAllowed = isPolicyCancelAllowed(policy);

  if (!canManageStatus) {
    return (
      <span
        onClick={(e) => e.stopPropagation()}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold whitespace-nowrap select-none",
          isActive
            ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300"
            : "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300"
        )}
      >
        <span
          className={cn(
            "h-1.5 w-1.5 rounded-full shrink-0",
            isActive ? "bg-emerald-500" : "bg-rose-500"
          )}
        />
        {isActive ? "Active" : "Deactive"}
      </span>
    );
  }

  return (
    <div onClick={(e) => e.stopPropagation()} className="inline-flex">
      <DropdownMenu>
        <DropdownMenuTrigger asChild disabled={isBusy}>
          <button
            type="button"
            disabled={isBusy}
            onClick={(e) => e.stopPropagation()}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--teal)]/40",
              isActive
                ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100/80 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-950/60"
                : "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100/80 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/60",
              isBusy && "opacity-65 cursor-not-allowed"
            )}
            aria-label={`Change policy status (currently ${isActive ? "Active" : "Deactive"})`}
          >
            {isBusy ? (
              <Loader2 className="h-3 w-3 animate-spin shrink-0" />
            ) : (
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full shrink-0",
                  isActive ? "bg-emerald-500" : "bg-rose-500"
                )}
              />
            )}
            <span>{isActive ? "Active" : "Deactive"}</span>
            <ChevronDown className="h-3 w-3 opacity-70 shrink-0" />
          </button>
        </DropdownMenuTrigger>

        <DropdownMenuContent
          side={preferTop ? "top" : "bottom"}
          align="center"
          sideOffset={4}
          onClick={(e) => e.stopPropagation()}
          className="z-[90] w-44 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-lg"
        >
          <DropdownMenuItem
            disabled={isActive}
            onClick={(e) => {
              e.stopPropagation();
              if (!isActive) onSelectStatus(policy, "ACTIVE");
            }}
            className="flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium"
          >
            <span className="inline-flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Active
            </span>
            {isActive && <Check className="h-3.5 w-3.5 text-emerald-600" />}
          </DropdownMenuItem>

          <DropdownMenuItem
            disabled={!isActive}
            onClick={(e) => {
              e.stopPropagation();
              if (isActive) onSelectStatus(policy, "DEACTIVE");
            }}
            className="flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium"
          >
            <span className="inline-flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-rose-500" />
              Deactive
            </span>
            {!isActive && <Check className="h-3.5 w-3.5 text-rose-600" />}
          </DropdownMenuItem>

          {cancelAllowed && (
            <>
              <DropdownMenuSeparator className="my-1 bg-[var(--border-light)]" />
              <DropdownMenuItem
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectStatus(policy, "CANCELLED");
                }}
                className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold text-red-600 focus:bg-red-50 focus:text-red-700 dark:text-red-400 dark:focus:bg-red-950/40 dark:focus:text-red-300"
              >
                <Ban className="h-3.5 w-3.5 shrink-0" />
                <span>Cancel Policy</span>
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
