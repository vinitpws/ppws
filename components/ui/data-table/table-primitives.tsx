"use client";

import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  ArrowUpDown,
  Columns3,
  Eye,
  Loader2,
  type LucideIcon,
  Pencil,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type TagBadgeTone =
  | "teal"
  | "blue"
  | "success"
  | "warning"
  | "error"
  | "neutral";

const TONE_CLASSES: Record<TagBadgeTone, string> = {
  teal: "bg-[#E8F5F2] text-[#176B64] border-[#BBE5DC] dark:bg-teal-950/40 dark:text-teal-300 dark:border-teal-800/60",
  blue: "bg-[#EAF3FA] text-[#174875] border-[#C7E0F3] dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/60",
  success:
    "bg-emerald-50 text-[#16845B] border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60",
  warning:
    "bg-amber-50 text-[#B76E12] border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60",
  error:
    "bg-rose-50 text-[#C83E4D] border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/60",
  neutral:
    "bg-slate-100 text-[#475569] border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
};

/**
 * Clean, subtle flat tag badge for codes, stages, types, and statuses.
 */
export function TagBadge({
  children,
  tone = "teal",
  mono = false,
  dot = false,
  className,
}: {
  children: React.ReactNode;
  tone?: TagBadgeTone;
  mono?: boolean;
  dot?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-md border px-2.5 py-0.5 text-[11px] font-medium tracking-wide whitespace-nowrap",
        mono && "font-mono",
        TONE_CLASSES[tone],
        className
      )}
    >
      {dot && (
        <span
          className={cn(
            "h-1.5 w-1.5 rounded-full shrink-0",
            tone === "success" || tone === "teal"
              ? "bg-[var(--success)]"
              : tone === "error"
                ? "bg-[var(--error)]"
                : tone === "warning"
                  ? "bg-[var(--warning)]"
                  : "bg-current"
          )}
        />
      )}
      {children}
    </span>
  );
}

/**
 * Centered sortable column header button for TanStack Table columns.
 */
export function SortableHeader({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mx-auto inline-flex items-center justify-center gap-1.5 font-semibold hover:text-[var(--teal-dark)] cursor-pointer"
    >
      <span>{label}</span>
      <ArrowUpDown className="h-3.5 w-3.5 text-[var(--text-muted)]" />
    </button>
  );
}

/**
 * Interactive ACTIVE / DEACTIVE status toggle pill with Switch inside table cell.
 */
export function StatusToggleCell({
  status,
  isBusy = false,
  onToggle,
}: {
  status: "ACTIVE" | "DEACTIVE";
  isBusy?: boolean;
  onToggle: (nextStatus: "ACTIVE" | "DEACTIVE") => void;
}) {
  const isActive = status === "ACTIVE";

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-2.5 py-1 transition-all",
        isActive
          ? "border-emerald-200 bg-emerald-50/80 text-[#16845B] dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300"
          : "border-rose-200 bg-rose-50/80 text-[#C83E4D] dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300",
        isBusy && "opacity-60"
      )}
      title={isActive ? "Click to deactivate" : "Click to activate"}
    >
      {isBusy ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" />
      ) : (
        <Switch
          size="sm"
          checked={isActive}
          disabled={isBusy}
          onCheckedChange={(checked) =>
            onToggle(checked ? "ACTIVE" : "DEACTIVE")
          }
          aria-label={`Status ${status}`}
        />
      )}
      <span
        onClick={() => {
          if (!isBusy) onToggle(isActive ? "DEACTIVE" : "ACTIVE");
        }}
        className={cn(
          "text-[11px] font-medium tracking-wide min-w-[54px] text-left select-none",
          isBusy ? "cursor-not-allowed" : "cursor-pointer"
        )}
      >
        {status}
      </span>
    </div>
  );
}

/**
 * Uniform compact Preview + Edit action buttons for all table rows.
 */
export function TableActionButtons({
  onPreview,
  onEdit,
  onEditHover,
  previewLabel = "Preview",
  editLabel = "Edit",
}: {
  onPreview?: () => void;
  onEdit?: () => void;
  onEditHover?: () => void;
  previewLabel?: string;
  editLabel?: string;
}) {
  return (
    <div
      className="flex items-center justify-center gap-1.5"
      onClick={(e) => e.stopPropagation()}
    >
      {onPreview && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onPreview}
          title={previewLabel}
          className="h-8 gap-1.5 rounded-lg border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--teal-dark)] hover:border-[var(--teal)]/50 hover:bg-[var(--section-teal)]"
        >
          <Eye className="h-3.5 w-3.5" />
          <span>{previewLabel}</span>
        </Button>
      )}
      {onEdit && (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onMouseEnter={onEditHover}
          onClick={onEdit}
          title={editLabel}
          className="h-8 gap-1.5 rounded-lg px-2.5 text-xs font-medium"
        >
          <Pencil className="h-3.5 w-3.5" />
          <span>{editLabel}</span>
        </Button>
      )}
    </div>
  );
}

/**
 * Reusable flat KPI metric card for management dashboards.
 */
export function SummaryMetricCard({
  label,
  value,
  icon: Icon,
  tone = "teal",
  className,
}: {
  label: string;
  value: number | string;
  icon: LucideIcon;
  tone?: "teal" | "success" | "error";
  className?: string;
}) {
  const toneBox =
    tone === "error"
      ? "bg-rose-50 text-[var(--error)] dark:bg-rose-950/30"
      : tone === "success"
        ? "bg-[var(--section-teal)] text-[var(--success)]"
        : "bg-[var(--section-teal)] text-[var(--teal-dark)]";

  const valueColor =
    tone === "error"
      ? "text-[var(--error)]"
      : tone === "success"
        ? "text-[var(--success)]"
        : "text-[var(--text-primary)]";

  return (
    <Card
      className={cn(
        "border border-[var(--border)] bg-[var(--surface)] shadow-2xs",
        className
      )}
    >
      <CardContent className="p-3.5 sm:p-4 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10.5px] sm:text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] truncate">
            {label}
          </p>
          <p className={cn("mt-1 sm:mt-1.5 text-xl sm:text-2xl font-bold tabular-nums", valueColor)}>
            {typeof value === "number" ? value.toLocaleString("en-IN") : value}
          </p>
        </div>
        <div
          className={cn(
            "flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl",
            toneBox
          )}
        >
          <Icon className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Reusable Column Visibility Popover for TanStack tables.
 */
export function ColumnVisibilityPopover({
  columns,
  getColumn,
  title = "Visible & Detail Columns",
}: {
  columns: { id: string; label: string }[];
  getColumn: (id: string) =>
    | { getIsVisible: () => boolean; toggleVisibility: (v: boolean) => void }
    | undefined;
  title?: string;
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" size="sm" className="gap-1.5">
          <Columns3 className="h-4 w-4 text-[var(--teal-dark)]" />
          Columns
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-60 p-3">
        <p className="text-xs font-bold text-[var(--text-primary)] mb-2.5">
          {title}
        </p>
        <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
          {columns.map((colDef) => {
            const col = getColumn(colDef.id);
            if (!col) return null;
            return (
              <label
                key={colDef.id}
                className="flex items-center gap-2.5 text-xs text-[var(--text-primary)] cursor-pointer select-none"
              >
                <Checkbox
                  checked={col.getIsVisible()}
                  onCheckedChange={(checked) =>
                    col.toggleVisibility(Boolean(checked))
                  }
                />
                <span>{colDef.label}</span>
              </label>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
