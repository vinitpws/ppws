"use client";

import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  FormFieldError,
  FormFieldLabel,
} from "@/components/ui/form-primitives";
import { cn } from "@/lib/utils";
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  FileText,
  FileUp,
  Loader2,
  Trash2,
} from "lucide-react";

export function isPdfFileUrl(url: string): boolean {
  return /\.pdf($|\?)/i.test(url);
}

export interface GcFileUploadFieldProps {
  label: string;
  required?: boolean;
  placeholder?: string;
  fileUrl: string;
  fileUuid?: string;
  isBusy: boolean;
  error?: string;
  accept?: string;
  defaultFileName?: string;
  onSelectFile: (file: File | undefined) => void;
  onRemoveFile: () => void;
  onPreview: (url: string, title: string) => void;
}

export function GcFileUploadField({
  label,
  required = false,
  placeholder = "Choose file...",
  fileUrl,
  fileUuid,
  isBusy,
  error,
  accept = "image/*,.pdf",
  defaultFileName = "Uploaded document",
  onSelectFile,
  onRemoveFile,
  onPreview,
}: GcFileUploadFieldProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [fileUrl]);

  const hasUploaded = Boolean(fileUrl || fileUuid);
  const pdf = Boolean(fileUrl && isPdfFileUrl(fileUrl));
  const fileName =
    fileUrl?.split("/").pop()?.split("?")[0] || defaultFileName;

  return (
    <div>
      <FormFieldLabel required={required}>{label}</FormFieldLabel>

      {!hasUploaded || isBusy ? (
        <label
          className={cn(
            "flex h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-dashed bg-[var(--background)] px-3 text-xs transition-colors hover:border-[var(--teal)]",
            error ? "border-[var(--error)]" : "border-[var(--input-border)]",
            isBusy && "cursor-wait opacity-80"
          )}
        >
          <span className="truncate text-[var(--text-secondary)]">
            {isBusy ? "Processing..." : placeholder}
          </span>
          {isBusy ? (
            <Loader2 className="h-4 w-4 animate-spin text-[var(--teal)] shrink-0" />
          ) : (
            <FileUp className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
          )}
          <input
            type="file"
            accept={accept}
            className="hidden"
            disabled={isBusy}
            onChange={(e) => {
              setImgFailed(false);
              onSelectFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
      ) : (
        <div
          className={cn(
            "flex items-center gap-2 sm:gap-3 rounded-xl border bg-[var(--background)] p-2",
            error ? "border-[var(--error)]" : "border-[var(--border)]"
          )}
        >
          {/* Compact Preview Thumbnail */}
          {fileUrl && !(pdf || imgFailed) ? (
            <button
              type="button"
              onClick={() => onPreview(fileUrl, label)}
              className="group relative h-11 w-14 sm:h-14 sm:w-20 shrink-0 overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)] p-0.5 cursor-pointer"
              title={`Preview ${label}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={fileUrl}
                alt={label}
                onError={() => setImgFailed(true)}
                className="h-full w-full rounded object-contain transition-transform group-hover:scale-105"
              />
              <span className="absolute inset-0 flex items-center justify-center bg-black/35 opacity-0 transition-opacity group-hover:opacity-100">
                <Eye className="h-4 w-4 text-white" />
              </span>
            </button>
          ) : (
            <div className="flex h-11 w-14 sm:h-14 sm:w-20 shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[#C83E4D]">
              <FileText className="h-5 w-5" />
              <span className="text-[9px] font-bold uppercase">
                {pdf ? "PDF" : "FILE"}
              </span>
            </div>
          )}

          {/* File Status & Compact Actions */}
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--success)]" />
              <span className="truncate text-[11px] font-semibold text-[var(--text-primary)]">
                {fileName}
              </span>
            </div>

            <div className="flex flex-nowrap items-center gap-1 sm:gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {fileUrl &&
                (pdf || imgFailed ? (
                  <a
                    href={fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-6 shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-md border border-[var(--border)] bg-[var(--surface)] px-1.5 sm:px-2 text-[9.5px] sm:text-[10px] font-semibold text-[var(--primary)] hover:bg-[var(--section-blue)]"
                  >
                    <ExternalLink className="h-2.5 w-2.5 sm:h-3 sm:w-3 shrink-0" />
                    View
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => onPreview(fileUrl, label)}
                    className="inline-flex h-6 shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-md border border-[var(--border)] bg-[var(--surface)] px-1.5 sm:px-2 text-[9.5px] sm:text-[10px] font-semibold text-[var(--primary)] hover:bg-[var(--section-blue)] cursor-pointer"
                  >
                    <Eye className="h-2.5 w-2.5 sm:h-3 sm:w-3 shrink-0" />
                    View
                  </button>
                ))}

              <label className="inline-flex h-6 shrink-0 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-md border border-[var(--border)] bg-[var(--surface)] px-1.5 sm:px-2 text-[9.5px] sm:text-[10px] font-semibold text-[var(--text-secondary)] hover:border-[var(--teal)] hover:text-[var(--teal-dark)]">
                <FileUp className="h-2.5 w-2.5 sm:h-3 sm:w-3 shrink-0" />
                Replace
                <input
                  type="file"
                  accept={accept}
                  className="hidden"
                  onChange={(e) => {
                    setImgFailed(false);
                    onSelectFile(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>

              <button
                type="button"
                onClick={onRemoveFile}
                title={`Remove ${label}`}
                aria-label={`Remove ${label}`}
                className="inline-flex h-6 shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-md border border-[var(--border)] bg-[var(--surface)] px-1.5 sm:px-2 text-[9.5px] sm:text-[10px] font-semibold text-[var(--error)] hover:bg-[var(--error)]/10 cursor-pointer"
              >
                <Trash2 className="h-2.5 w-2.5 sm:h-3 sm:w-3 shrink-0" />
                Remove
              </button>
            </div>
          </div>
        </div>
      )}

      <FormFieldError message={error} />
    </div>
  );
}

export function GcFilePreviewDialog({
  preview,
  onClose,
}: {
  preview: { url: string; title: string } | null;
  onClose: () => void;
}) {
  const isPdf = Boolean(preview?.url && isPdfFileUrl(preview.url));

  return (
    <Dialog
      open={Boolean(preview)}
      onOpenChange={(open) => !open && onClose()}
    >
      <DialogContent className="w-[calc(100vw-1rem)] sm:w-full max-w-2xl p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle>{preview?.title || "Document Preview"}</DialogTitle>
        </DialogHeader>
        {preview && (
          <div className="space-y-3">
            {isPdf ? (
              <div className="flex flex-col items-center gap-3 py-8 text-xs text-[var(--text-secondary)]">
                <FileText className="h-10 w-10 text-[#C83E4D]" />
                <p>PDF preview opens in a new browser tab.</p>
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--background)] flex items-center justify-center max-h-[70vh]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={preview.url}
                  alt={preview.title}
                  className="max-h-[70vh] w-auto object-contain"
                />
              </div>
            )}
            <div className="flex justify-end">
              <a
                href={preview.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--primary)] hover:bg-[var(--section-blue)]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open in New Tab
              </a>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
