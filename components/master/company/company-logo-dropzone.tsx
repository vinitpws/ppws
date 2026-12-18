"use client";

import React, { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Building2, Loader2, Upload, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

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
      return;
    }
    void onUploadFile(file).finally(() => {
      if (inputRef.current) inputRef.current.value = "";
    });
  };

  return (
    <div>
      <input
        ref={inputRef}
        id="company-company_logo"
        type="file"
        accept="image/*"
        onChange={(e) => handleFile(e.target.files?.[0])}
        className="sr-only"
      />

      {previewUrl || logoUuid ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-[var(--teal)]/35 bg-[var(--section-teal)] p-4">
          <div className="flex items-center gap-4">
            <div className="relative flex h-20 w-36 items-center justify-center overflow-hidden rounded-lg border border-[var(--border)] bg-white p-2 shadow-2xs">
              {previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewUrl}
                  alt="Uploaded company logo preview"
                  className="max-h-full max-w-full object-contain"
                />
              ) : (
                <Building2 className="h-7 w-7 text-[var(--teal-dark)]" />
              )}
              <button
                type="button"
                onClick={onRemove}
                disabled={isUploading}
                className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full border border-white bg-[var(--error)] text-white shadow-sm hover:opacity-90 cursor-pointer"
                aria-label="Remove uploaded logo"
                title="Remove logo"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-bold text-[var(--teal-dark)]">
                Logo Ready
              </p>
              <p className="text-[11px] font-mono text-[var(--text-secondary)] break-all max-w-md">
                UUID: {logoUuid}
              </p>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => inputRef.current?.click()}
                disabled={isUploading}
                className="mt-1 h-7 text-xs"
              >
                Replace Logo
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={0}
          onClick={() => !isUploading && inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              if (!isUploading) inputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            if (!isUploading) handleFile(e.dataTransfer.files?.[0]);
          }}
          className={cn(
            "flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-9 text-center transition-colors cursor-pointer",
            isDragging
              ? "border-[var(--teal)] bg-[var(--section-teal)]"
              : hasError
                ? "border-[var(--error)] bg-rose-50/40"
                : "border-[var(--input-border)] bg-[var(--background)] hover:border-[var(--teal)] hover:bg-[var(--section-teal)]/50"
          )}
        >
          {isUploading ? (
            <>
              <Loader2 className="h-8 w-8 animate-spin text-[var(--teal-dark)] mb-2" />
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                Uploading company logo...
              </p>
            </>
          ) : (
            <>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--section-teal)] text-[var(--teal-dark)] mb-2.5">
                <Upload className="h-5 w-5" />
              </div>
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                Click to upload or drag and drop company logo
              </p>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                PNG, JPG, SVG, or WEBP image files supported
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
