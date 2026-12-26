"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { preventMobilePopoverOpenAutoFocus } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FormFieldError, FormFieldLabel } from "@/components/ui/form-primitives";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import {
  deleteLeaderS3File,
  uploadLeaderS3File,
} from "@/queries/leader/leader.queries";
import { getInitials } from "@/lib/formatters/string";
import { cn } from "@/lib/utils";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  Download,
  ExternalLink,
  Eye,
  FileText,
  FileUp,
  Loader2,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";

export function isPdfUrl(url: string): boolean {
  return /\.pdf($|\?)/i.test((url || "").trim());
}

/**
 * Circular profile avatar with image fallback to name initials.
 */
export function ProfileAvatar({
  src,
  name,
  size = "md",
  className,
}: {
  src?: string;
  name: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [src]);

  const sizeClass =
    size === "sm"
      ? "h-9 w-9 text-[11px]"
      : size === "lg"
        ? "h-20 w-20 text-xl"
        : "h-11 w-11 text-xs";

  const cleanSrc = (src || "").trim();
  const showImage = Boolean(cleanSrc) && !imgError;

  return (
    <div
      className={cn(
        sizeClass,
        "relative flex aspect-square shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[var(--border)] bg-[var(--section-teal)] shadow-2xs select-none",
        className
      )}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={cleanSrc}
          alt={name || "Profile"}
          onError={() => setImgError(true)}
          className="h-full w-full rounded-full object-cover object-top"
        />
      ) : (
        <span className="font-[family-name:var(--font-poppins)] font-bold text-[var(--teal-dark)]">
          {getInitials(name, "LD")}
        </span>
      )}
    </div>
  );
}

/**
 * Multi-branch pill badges with `+N` overflow badge.
 */
export function BranchPills({
  branches,
  maxVisible = 2,
}: {
  branches: string[];
  maxVisible?: number;
}) {
  const clean = branches.filter(Boolean);
  if (clean.length === 0) {
    return <span className="text-xs text-[var(--text-muted)]">—</span>;
  }

  const visible = clean.slice(0, maxVisible);
  const overflow = clean.length - visible.length;
  const remainingTitle = clean.slice(maxVisible).join(", ");

  return (
    <div className="flex flex-wrap items-center justify-center gap-1.5 font-[family-name:var(--font-poppins)]">
      {visible.map((b, idx) => (
        <TagBadge key={`${b}-${idx}`} tone="teal" className="font-medium">
          {b}
        </TagBadge>
      ))}
      {overflow > 0 && (
        <span title={remainingTitle} className="inline-flex">
          <TagBadge tone="blue" className="cursor-default font-semibold tabular-nums">
            +{overflow}
          </TagBadge>
        </span>
      )}
    </div>
  );
}

export interface MultiSelectOption {
  label: string;
  value: string;
  sublabel?: string;
}

/**
 * Design-system searchable Multi-Select Popover built with Radix Popover & Checkbox.
 */
export function AppMultiSelect({
  id,
  options,
  value,
  onChange,
  placeholder = "Select options...",
  searchPlaceholder = "Search...",
  isLoading = false,
  disabled = false,
  error = false,
}: {
  id?: string;
  options: MultiSelectOption[];
  value: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  isLoading?: boolean;
  disabled?: boolean;
  error?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (!open) setSearch("");
  }, [open]);

  const labelMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const opt of options) {
      map.set(opt.value, opt.label);
    }
    return map;
  }, [options]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        opt.value.toLowerCase().includes(q) ||
        (opt.sublabel && opt.sublabel.toLowerCase().includes(q))
    );
  }, [options, search]);

  const toggleValue = (val: string) => {
    if (value.includes(val)) {
      onChange(value.filter((v) => v !== val));
    } else {
      onChange([...value, val]);
    }
  };

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      <PopoverPrimitive.Trigger asChild>
        <button
          id={id}
          type="button"
          disabled={disabled || isLoading}
          className={cn(
            "flex min-h-[44px] w-full items-center justify-between gap-2 rounded-lg border border-[var(--input-border)] bg-[var(--surface)] px-3 py-1.5 text-left text-sm transition-all cursor-pointer",
            "hover:border-[var(--teal)]/60 hover:bg-[var(--section-teal)]/40",
            "focus:outline-none focus:ring-2 focus:ring-[var(--teal)]/20 focus:border-[var(--teal)]",
            "disabled:cursor-not-allowed disabled:opacity-50",
            open && "ring-2 ring-[var(--teal)]/20 border-[var(--teal)]",
            error && "border-[var(--error)] focus:border-[var(--error)]"
          )}
        >
          <div className="flex flex-1 flex-wrap items-center gap-1 min-w-0">
            {isLoading ? (
              <span className="inline-flex items-center gap-2 text-xs text-[var(--text-muted)]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--teal)]" />
                Loading options...
              </span>
            ) : value.length === 0 ? (
              <span className="text-sm text-[var(--text-muted)]">
                {placeholder}
              </span>
            ) : (
              value.map((val) => (
                <span
                  key={val}
                  className="inline-flex items-center gap-1 rounded-md border border-[#BBE5DC] bg-[#E8F5F2] px-2 py-0.5 text-[11px] font-semibold text-[#176B64] dark:border-teal-800/60 dark:bg-teal-950/50 dark:text-teal-300"
                >
                  <span className="truncate max-w-[160px]">
                    {labelMap.get(val) || val}
                  </span>
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleValue(val);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        e.stopPropagation();
                        toggleValue(val);
                      }
                    }}
                    className="rounded-full p-0.5 hover:bg-teal-200/60 dark:hover:bg-teal-800 cursor-pointer"
                    aria-label={`Remove ${labelMap.get(val) || val}`}
                  >
                    <X className="h-2.5 w-2.5" />
                  </span>
                </span>
              ))
            )}
          </div>
          <ChevronDown
            className={cn(
              "h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform",
              open && "rotate-180 text-[var(--teal-dark)]"
            )}
          />
        </button>
      </PopoverPrimitive.Trigger>

      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="start"
          sideOffset={6}
          tabIndex={-1}
          onOpenAutoFocus={(e) =>
            preventMobilePopoverOpenAutoFocus(e, e.currentTarget as HTMLElement)
          }
          className="z-[99999] w-[var(--radix-popover-trigger-width)] min-w-[220px] max-h-72 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-xl flex flex-col outline-none"
        >
          <div className="relative pb-1.5 mb-1 border-b border-[var(--border-light)]">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.stopPropagation()}
              placeholder={searchPlaceholder}
              className="h-8 w-full rounded-lg border border-[var(--input-border)] bg-[var(--background)] pl-8 pr-7 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-[var(--teal)]"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2 top-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto space-y-0.5 max-h-52 pr-0.5">
            {filtered.length === 0 ? (
              <p className="py-4 text-center text-xs text-[var(--text-muted)]">
                No matching options
              </p>
            ) : (
              filtered.map((opt) => {
                const checked = value.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => toggleValue(opt.value)}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors cursor-pointer",
                      checked
                        ? "bg-[var(--teal-light)] text-[var(--teal-dark)] font-semibold"
                        : "text-[var(--text-primary)] hover:bg-[var(--section-teal)]"
                    )}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Checkbox checked={checked} className="pointer-events-none" />
                      <span className="truncate">{opt.label}</span>
                    </span>
                    {checked && (
                      <Check className="h-3.5 w-3.5 shrink-0 text-[var(--success)]" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}

/**
 * Segmented DD / MM / YYYY date inputs with digits-only stripping and
 * auto-focus advancement from DD -> MM -> YYYY once 2 digits are entered.
 */
export function SegmentedDateInput({
  idPrefix,
  day,
  month,
  year,
  onChangeDay,
  onChangeMonth,
  onChangeYear,
  error = false,
  disabled = false,
}: {
  idPrefix: string;
  day: string;
  month: string;
  year: string;
  onChangeDay: (v: string) => void;
  onChangeMonth: (v: string) => void;
  onChangeYear: (v: string) => void;
  error?: boolean;
  disabled?: boolean;
}) {
  const dayRef = useRef<HTMLInputElement>(null);
  const monthRef = useRef<HTMLInputElement>(null);
  const yearRef = useRef<HTMLInputElement>(null);

  return (
    <div
      className={cn(
        "grid h-11 grid-cols-[1fr_auto_1fr_auto_1.4fr] items-center rounded-lg border bg-[var(--surface)] px-2.5 transition-colors focus-within:border-[var(--teal)] focus-within:ring-2 focus-within:ring-[var(--teal)]/20",
        error ? "border-[var(--error)]" : "border-[var(--input-border)]",
        disabled && "opacity-50"
      )}
    >
      <input
        ref={dayRef}
        id={`${idPrefix}_day`}
        type="text"
        inputMode="numeric"
        maxLength={2}
        disabled={disabled}
        placeholder="DD"
        value={day}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, "").slice(0, 2);
          onChangeDay(digits);
          if (digits.length === 2) {
            monthRef.current?.focus();
          }
        }}
        className="w-full bg-transparent text-center text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none tabular-nums"
      />
      <span className="px-1 text-xs font-bold text-[var(--text-muted)] select-none">
        /
      </span>
      <input
        ref={monthRef}
        id={`${idPrefix}_month`}
        type="text"
        inputMode="numeric"
        maxLength={2}
        disabled={disabled}
        placeholder="MM"
        value={month}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, "").slice(0, 2);
          onChangeMonth(digits);
          if (digits.length === 2) {
            yearRef.current?.focus();
          }
        }}
        onKeyDown={(e) => {
          if (e.key === "Backspace" && !month) {
            dayRef.current?.focus();
          }
        }}
        className="w-full bg-transparent text-center text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none tabular-nums"
      />
      <span className="px-1 text-xs font-bold text-[var(--text-muted)] select-none">
        /
      </span>
      <input
        ref={yearRef}
        id={`${idPrefix}_year`}
        type="text"
        inputMode="numeric"
        maxLength={4}
        disabled={disabled}
        placeholder="YYYY"
        value={year}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, "").slice(0, 4);
          onChangeYear(digits);
        }}
        onKeyDown={(e) => {
          if (e.key === "Backspace" && !year) {
            monthRef.current?.focus();
          }
        }}
        className="w-full bg-transparent text-center text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none tabular-nums"
      />
    </div>
  );
}

/**
 * Lightbox modal for viewing uploaded document images with direct download link.
 */
export function DocumentLightboxDialog({
  preview,
  onClose,
}: {
  preview: { url: string; title: string } | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={Boolean(preview)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="w-[calc(100vw-1rem)] max-w-2xl p-0 overflow-hidden">
        <DialogHeader className="border-b border-[var(--border)] bg-gradient-to-r from-[#176B64] to-[#0F4C46] px-5 py-3.5 text-white">
          <div className="flex items-center justify-between gap-3 pr-6">
            <DialogTitle className="text-sm sm:text-base font-bold text-white truncate">
              {preview?.title || "Document Preview"}
            </DialogTitle>
            {preview?.url && (
              <a
                href={preview.url}
                target="_blank"
                rel="noopener noreferrer"
                download
                className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-lg bg-white/15 px-2.5 text-[11px] font-semibold text-white transition-colors hover:bg-white/25"
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </a>
            )}
          </div>
        </DialogHeader>
        {preview && (
          <div className="p-4 bg-[var(--surface)]">
            <div className="flex max-h-[72vh] items-center justify-center overflow-auto rounded-xl border border-[var(--border)] bg-[var(--background)] p-3">
              {isPdfUrl(preview.url) ? (
                <iframe
                  src={preview.url}
                  title={preview.title}
                  className="h-[65vh] w-full rounded-lg border-0"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={preview.url}
                  alt={preview.title}
                  className="max-h-[65vh] w-auto rounded-lg object-contain shadow-xs"
                />
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

/**
 * S3 file upload & preview field with immediate upload, hover Zoom/Delete overlays,
 * PDF new-tab view, and ImageDeleteConfirmModal confirmation before S3 deletion.
 */
export function S3UploadField({
  label,
  required = false,
  uploadType = "document",
  url,
  uuid,
  error,
  accept = "image/jpeg,image/jpg,image/png,image/webp,application/pdf",
  isAvatar = false,
  onUploaded,
  onCleared,
  onBusyChange,
  onPreview,
}: {
  label: string;
  required?: boolean;
  uploadType?: "cancel_cheque" | "document" | string;
  url: string;
  uuid: string;
  error?: string;
  accept?: string;
  isAvatar?: boolean;
  onUploaded: (result: { url: string; uuid: string }) => void;
  onCleared: () => void;
  onBusyChange?: (busy: boolean) => void;
  onPreview: (url: string, title: string) => void;
}) {
  const [isUploading, setIsUploading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [url]);

  const setBusy = (busy: boolean) => {
    onBusyChange?.(busy);
  };

  const handleFileSelect = async (file?: File | null) => {
    if (!file || isUploading || isDeleting) return;
    const maxBytes = 10 * 1024 * 1024;
    if (file.size > maxBytes) {
      toast.error("File size must be under 10 MB.");
      return;
    }

    try {
      setIsUploading(true);
      setBusy(true);
      const res = await uploadLeaderS3File(file, uploadType);
      onUploaded(res);
      toast.success(`${label} uploaded successfully.`);
    } catch (err: any) {
      toast.error(err?.message || `Failed to upload ${label}.`);
    } finally {
      setIsUploading(false);
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    try {
      setIsDeleting(true);
      setBusy(true);
      if (uuid) {
        await deleteLeaderS3File(uuid);
      }
      onCleared();
      setConfirmDeleteOpen(false);
      toast.success(`${label} removed.`);
    } catch (err: any) {
      toast.error(err?.message || `Failed to delete ${label}.`);
    } finally {
      setIsDeleting(false);
      setBusy(false);
    }
  };

  const hasFile = Boolean(url || uuid);
  const pdf = Boolean(url && isPdfUrl(url));
  const isBusy = isUploading || isDeleting;
  const rawName = url?.split("/").pop()?.split("?")[0] || "";
  const cleanFileName = rawName
    ? decodeURIComponent(rawName).replace(/^\d+_[a-z_]+_\d+_/i, "")
    : `${label} Uploaded`;

  return (
    <div className="font-[family-name:var(--font-poppins)]">
      <FormFieldLabel required={required}>{label}</FormFieldLabel>

      {isBusy ? (
        <div className="flex h-[74px] w-full items-center gap-3 rounded-xl border border-dashed border-[var(--teal)] bg-[var(--section-teal)]/50 px-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--surface)] border border-[var(--teal)]/30">
            <Loader2 className="h-4.5 w-4.5 animate-spin text-[var(--teal-dark)]" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[var(--teal-dark)]">
              {isDeleting ? "Deleting file..." : "Uploading file..."}
            </p>
            <p className="text-[11px] text-[var(--text-secondary)] truncate">
              Please wait a moment
            </p>
          </div>
        </div>
      ) : !hasFile ? (
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragOver(false);
            void handleFileSelect(e.dataTransfer.files?.[0]);
          }}
          className={cn(
            "flex h-[74px] w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed px-3.5 transition-colors",
            error
              ? "border-[var(--error)] bg-rose-50/30 dark:bg-rose-950/15"
              : isDragOver
                ? "border-[var(--teal)] bg-[var(--section-teal)]/60"
                : "border-[var(--input-border)] bg-[var(--background)]/70 hover:border-[var(--teal)] hover:bg-[var(--section-teal)]/35"
          )}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--section-teal)] text-[var(--teal-dark)]">
              <FileUp className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                Click or drop to upload
              </p>
              <p className="truncate text-[10.5px] text-[var(--text-muted)]">
                PNG, JPG, WEBP or PDF (Max 10MB)
              </p>
            </div>
          </div>
          <span className="shrink-0 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--teal-dark)]">
            Browse
          </span>
          <input
            type="file"
            accept={accept}
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              void handleFileSelect(f);
            }}
          />
        </label>
      ) : (
        <div
          className={cn(
            "rounded-xl border bg-[var(--surface)] p-2.5 shadow-2xs transition-colors",
            error
              ? "border-[var(--error)]"
              : "border-[#BBE5DC] hover:border-[var(--teal)]/60 dark:border-teal-800/60"
          )}
        >
          {/* Large Framed Image / PDF Preview Area */}
          {url && !(pdf || imgFailed) ? (
            <button
              type="button"
              onClick={() => onPreview(url, label)}
              className="group relative flex h-36 w-full items-center justify-center overflow-hidden rounded-lg border border-[var(--border-light)] bg-[var(--background)]/70 p-2 cursor-pointer"
              title={`Click to zoom ${label}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={label}
                onError={() => setImgFailed(true)}
                className={cn(
                  "transition-transform duration-200 group-hover:scale-[1.03]",
                  isAvatar
                    ? "h-28 w-28 rounded-full border-2 border-[var(--teal)]/40 object-cover object-top shadow-xs"
                    : "max-h-full max-w-full rounded-md object-contain"
                )}
              />
              <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-md bg-slate-900/70 px-2 py-1 text-[10px] font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100">
                <Eye className="h-3 w-3" />
                Zoom
              </span>
            </button>
          ) : (
            <div className="flex h-36 w-full flex-col items-center justify-center gap-1.5 rounded-lg border border-[var(--border-light)] bg-[var(--section-teal)]/45 text-[var(--teal-dark)]">
              <FileText className="h-8 w-8" />
              <span className="text-xs font-semibold">
                {pdf ? "PDF Document Ready" : "File Uploaded"}
              </span>
            </div>
          )}

          {/* Status & Action Bar */}
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-light)] pt-2">
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#16845B]" />
              <span
                title={cleanFileName}
                className="truncate text-[11px] font-semibold text-[var(--text-primary)]"
              >
                {cleanFileName}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {url &&
                (pdf || imgFailed ? (
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-[#BBE5DC] bg-[#E8F5F2] px-2.5 text-[11px] font-semibold text-[#176B64] transition-colors hover:bg-[#176B64] hover:text-white dark:border-teal-800/60 dark:bg-teal-950/40 dark:text-teal-300"
                  >
                    <ExternalLink className="h-3 w-3" />
                    View
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => onPreview(url, label)}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-[#BBE5DC] bg-[#E8F5F2] px-2.5 text-[11px] font-semibold text-[#176B64] transition-colors hover:bg-[#176B64] hover:text-white cursor-pointer dark:border-teal-800/60 dark:bg-teal-950/40 dark:text-teal-300"
                  >
                    <Eye className="h-3 w-3" />
                    View
                  </button>
                ))}

              <label
                title={`Replace ${label}`}
                className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--background)] px-2.5 text-[11px] font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--teal)] hover:text-[var(--teal-dark)]"
              >
                <RefreshCw className="h-3 w-3" />
                Replace
                <input
                  type="file"
                  accept={accept}
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    void handleFileSelect(f);
                  }}
                />
              </label>

              <button
                type="button"
                onClick={() => {
                  if (uuid || url) {
                    setConfirmDeleteOpen(true);
                  } else {
                    onCleared();
                  }
                }}
                title={`Delete ${label}`}
                className="inline-flex h-7 items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 text-[11px] font-semibold text-[#C83E4D] transition-colors hover:bg-rose-100 cursor-pointer dark:border-rose-900/50 dark:bg-rose-950/30"
              >
                <Trash2 className="h-3 w-3" />
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <FormFieldError message={error} />

      <ConfirmDialog
        open={confirmDeleteOpen}
        onOpenChange={(o) => !isDeleting && setConfirmDeleteOpen(o)}
        title="Delete Uploaded File?"
        description={`Are you sure you want to permanently delete "${label}"? This action will remove the file from storage.`}
        confirmText="Yes, Delete"
        cancelText="No, Keep File"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}

/**
 * Reusable ConfirmBackDialog for multi-step wizard Back navigation.
 */
export function ConfirmBackDialog({
  open,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}) {
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Leave Current Form?"
      description="Any unsaved changes on this step will be lost. Are you sure you want to go back?"
      confirmText="Yes, Go Back"
      cancelText="No, Stay"
      variant="warning"
      onConfirm={onConfirm}
    />
  );
}
