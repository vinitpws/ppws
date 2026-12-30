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
  Columns3,
  Download,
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
 * Clean centered column header label (sorting arrow removed across all tables).
 */
export function SortableHeader({
  label,
}: {
  label: string;
  onClick?: () => void;
}) {
  return (
    <span className="mx-auto inline-flex items-center justify-center font-[family-name:var(--font-poppins)] font-semibold text-[11.5px] tracking-[0.04em] text-[var(--text-primary)] select-none">
      {label}
    </span>
  );
}

/**
 * Interactive ACTIVE / DEACTIVE status toggle pill with sleek Switch & indicator dot.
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
        "inline-flex items-center justify-center gap-2.5 px-1 py-0.5 font-[family-name:var(--font-poppins)] transition-opacity",
        isActive
          ? "text-emerald-700 dark:text-emerald-300"
          : "text-rose-700 dark:text-rose-300",
        isBusy && "opacity-60"
      )}
      title={isActive ? "Active — click to deactivate" : "Deactive — click to activate"}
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
          className={cn(
            isActive
              ? "data-[state=checked]:bg-emerald-600 dark:data-[state=checked]:bg-emerald-500"
              : "data-[state=unchecked]:bg-rose-200 dark:data-[state=unchecked]:bg-rose-900/70"
          )}
          aria-label={`Status ${status}`}
        />
      )}
      <button
        type="button"
        disabled={isBusy}
        onClick={() => {
          if (!isBusy) onToggle(isActive ? "DEACTIVE" : "ACTIVE");
        }}
        className={cn(
          "inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide min-w-[58px] text-left select-none",
          isBusy ? "cursor-not-allowed" : "cursor-pointer"
        )}
      >
        <span
          className={cn(
            "h-2 w-2 rounded-full shrink-0",
            isActive ? "bg-emerald-500" : "bg-rose-500"
          )}
        />
        <span>{isActive ? "Active" : "Deactive"}</span>
      </button>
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
  onDownloadPdf,
  isDownloadingPdf = false,
  previewLabel = "Preview",
  editLabel = "Edit",
  downloadLabel = "PDF",
}: {
  onPreview?: () => void;
  onEdit?: () => void;
  onEditHover?: () => void;
  onDownloadPdf?: () => void;
  isDownloadingPdf?: boolean;
  previewLabel?: string;
  editLabel?: string;
  downloadLabel?: string;
}) {
  return (
    <div
      className="flex items-center justify-center gap-1 xl:gap-1.5"
      onClick={(e) => e.stopPropagation()}
    >
      {onPreview && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onPreview}
          title={previewLabel}
          className="h-7 lg:h-8 gap-1 xl:gap-1.5 rounded-lg border-[var(--border)] bg-[var(--surface)] px-2 xl:px-2.5 text-[11px] xl:text-xs font-medium text-[var(--teal-dark)] hover:border-[var(--teal)]/50 hover:bg-[var(--section-teal)]"
        >
          <Eye className="h-3.5 w-3.5 shrink-0" />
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
          className="h-7 lg:h-8 gap-1 xl:gap-1.5 rounded-lg px-2 xl:px-2.5 text-[11px] xl:text-xs font-medium"
        >
          <Pencil className="h-3.5 w-3.5 shrink-0" />
          <span>{editLabel}</span>
        </Button>
      )}
      {onDownloadPdf && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isDownloadingPdf}
          onClick={onDownloadPdf}
          title="Download Official Profile PDF"
          className="h-8 gap-1.5 rounded-lg border-[var(--teal)]/40 bg-[var(--section-teal)]/50 px-2.5 text-xs font-semibold text-[var(--teal-dark)] hover:bg-[var(--section-teal)]"
        >
          {isDownloadingPdf ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Download className="h-3.5 w-3.5" />
          )}
          <span>{downloadLabel}</span>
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

  const isStringVal = typeof value === "string";
  const valueSizeClass = !isStringVal
    ? "text-xl sm:text-2xl"
    : value.length > 14
      ? "text-sm sm:text-base"
      : value.length > 8
        ? "text-base sm:text-lg"
        : "text-xl sm:text-2xl";

  return (
    <Card
      data-kpi-card=""
      className={cn(
        "border border-[var(--border)] bg-[var(--surface)] shadow-2xs",
        className
      )}
    >
      <CardContent className="p-3 sm:p-3.5 lg:p-4 flex items-center justify-between gap-2 sm:gap-2.5">
        <div className="min-w-0 flex-1">
          <p className="text-[10px] sm:text-[11px] lg:text-xs font-semibold uppercase tracking-wide lg:tracking-wider text-[var(--text-secondary)] leading-snug break-words">
            {label}
          </p>
          <p
            className={cn(
              "mt-1 sm:mt-1.5 font-bold tabular-nums truncate",
              valueSizeClass,
              valueColor
            )}
            title={isStringVal ? value : undefined}
          >
            {typeof value === "number" ? value.toLocaleString("en-IN") : value}
          </p>
        </div>
        <div
          data-kpi-icon=""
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
