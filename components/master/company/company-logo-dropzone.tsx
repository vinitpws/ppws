"use client";

import React, { useRef, useState } from "react";
import { Loader2, UploadCloud, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const MAX_COMPANY_LOGO_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function CompanyLogoDropzone({
  logoUuid,
  previewUrl,
  isUploading,
  hasError,
  onUploadFile,
  onRemove,
}: {
  logoUuid: string;
  previewUrl: string;
  isUploading: boolean;
  hasError: boolean;
  onUploadFile: (file: File) => Promise<void>;
  onRemove: () => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFile = (file?: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image file (PNG, JPG, SVG, WEBP).");
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    if (file.size > MAX_COMPANY_LOGO_SIZE_BYTES) {
      toast.error("Company logo must be 5MB or smaller.");
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    void onUploadFile(file).finally(() => {
      if (inputRef.current) inputRef.current.value = "";
    });
  };

  const handleRemoveClick = () => {
    if (inputRef.current) inputRef.current.value = "";
    onRemove();
  };

  if (isUploading) {
    return (
      <div className="flex h-36 w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-teal-500 bg-[var(--section-teal)]/50">
        <Loader2 className="h-7 w-7 animate-spin text-teal-600 dark:text-teal-400 mb-2" />
        <p className="text-xs font-semibold text-teal-700 dark:text-teal-300">
          Uploading...
        </p>
      </div>
    );
  }

  if (previewUrl || logoUuid) {
    return (
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-[var(--border)] bg-[var(--background)] p-3.5 h-full min-h-[144px]">
        <div className="relative flex h-28 w-44 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-white dark:bg-slate-900/60 p-2 shadow-2xs mx-auto sm:mx-0">
          {previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={previewUrl}
              alt="Company Logo"
              className="max-h-full max-w-full object-contain rounded"
            />
          ) : (
            <p className="text-xs font-mono text-[var(--text-secondary)] truncate px-2">
              {logoUuid}
            </p>
          )}

          <button
            type="button"
            onClick={handleRemoveClick}
            className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full border border-white bg-[var(--error)] text-white shadow-sm hover:opacity-90 cursor-pointer"
            aria-label="Remove company logo"
            title="Remove company logo"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex-1 min-w-0 space-y-2 text-center sm:text-left">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300">
            Logo Uploaded
          </div>
          {logoUuid && (
            <p className="text-[11px] font-mono text-[var(--text-secondary)] break-all line-clamp-2">
              {logoUuid}
            </p>
          )}
          <div className="relative inline-block pt-1">
            <input
              ref={inputRef}
              id="company-company_logo"
              type="file"
              accept="image/*"
              onChange={(e) => handleFile(e.target.files?.[0])}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
            <span className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--secondary)] px-3 text-xs font-semibold text-[var(--secondary-text)] hover:bg-[var(--secondary-hover)] cursor-pointer">
              Replace Logo
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        handleFile(e.dataTransfer.files?.[0]);
      }}
      className={cn(
        "relative flex h-36 w-full flex-col items-center justify-center rounded-xl border-2 border-dashed px-5 text-center transition-colors",
        isDragging
          ? "border-teal-500 bg-[var(--section-teal)]"
          : hasError
            ? "border-[var(--error)] bg-rose-50/40 dark:bg-rose-950/20"
            : "border-[var(--input-border)] bg-[var(--background)] hover:border-teal-500 hover:bg-[var(--section-teal)]/40"
      )}
    >
      <input
        ref={inputRef}
        id="company-company_logo"
        type="file"
        accept="image/*"
        onChange={(e) => handleFile(e.target.files?.[0])}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      />
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-teal-50 text-teal-600 dark:bg-teal-950/50 dark:text-teal-400 mb-2.5 pointer-events-none">
        <UploadCloud className="h-5 w-5" />
      </div>
      <p className="text-sm font-semibold text-[var(--text-primary)] pointer-events-none">
        Click to upload logo
      </p>
      <p className="text-xs text-[var(--text-secondary)] mt-1 pointer-events-none">
        PNG, JPG (Max 5MB)
      </p>
    </div>
  );
}
