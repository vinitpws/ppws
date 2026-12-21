"use client";

import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  FormFieldError,
  FormFieldLabel,
} from "@/components/ui/form-primitives";
import { validateFileUpload } from "@/components/policy/bajaj/bajaj-proposal.validation";
import { cn } from "@/lib/utils";
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  FileText,
  FileUp,
  Loader2,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

export function isBajajPdfUrl(url: string): boolean {
  return /\.pdf($|\?)/i.test(url);
}

interface BajajFileUploadFieldProps {
  label: string;
  required?: boolean;
  placeholder?: string;
  fileUrl: string;
  fileUuid?: string;
  isBusy: boolean;
  error?: string;
  accept?: string;
  defaultFileName?: string;
  isPdf?: boolean;
  onSelectFile: (file: File) => void;
  onRemoveFile: () => void;
  onPreview: (url: string, title: string) => void;
}

export function BajajFileUploadField({
  label,
  required = false,
  placeholder = "Click or drop file to upload",
  fileUrl,
  fileUuid,
  isBusy,
  error,
  accept = "image/jpeg,image/jpg,image/png,image/webp,application/pdf",
  defaultFileName = "Uploaded document",
  isPdf,
  onSelectFile,
  onRemoveFile,
  onPreview,
}: BajajFileUploadFieldProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [fileUrl]);

  const hasUploaded = Boolean(fileUrl || fileUuid);
  const pdf = isPdf ?? Boolean(fileUrl && isBajajPdfUrl(fileUrl));
  const fileName =
    defaultFileName !== "Uploaded document"
      ? defaultFileName
      : fileUrl?.split("/").pop()?.split("?")[0] || defaultFileName;

  const handlePickedFile = (file?: File | null) => {
    if (!file || isBusy) return;
    const err = validateFileUpload(file, 5);
    if (err) {
      toast.error(err);
      return;
    }
    setImgFailed(false);
    onSelectFile(file);
  };

  return (
    <div>
      <FormFieldLabel required={required}>{label}</FormFieldLabel>

      {!hasUploaded || isBusy ? (
        <label
          onDragOver={(e) => {
            e.preventDefault();
            if (!isBusy) setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragOver(false);
            handlePickedFile(e.dataTransfer.files?.[0]);
          }}
          className={cn(
            "flex h-11 w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-dashed px-3 text-xs transition-colors",
            error
              ? "border-[var(--error)]"
              : isDragOver
                ? "border-[#0277BD] bg-[#EAF3FA]/60 dark:bg-sky-950/35"
                : "border-[var(--input-border)] bg-[var(--background)] hover:border-[#0277BD]",
            isBusy && "cursor-wait opacity-80"
          )}
        >
          <span className="truncate text-[var(--text-secondary)]">
            {isBusy ? "Uploading..." : placeholder}
          </span>
          {isBusy ? (
            <Loader2 className="h-4 w-4 animate-spin text-[#0277BD] shrink-0" />
          ) : (
            <FileUp className="h-4 w-4 text-[#0277BD] shrink-0" />
          )}

          <input
            type="file"
            accept={accept}
            className="hidden"
            disabled={isBusy}
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              handlePickedFile(file);
            }}
          />
        </label>
      ) : (
        <div
          className={cn(
            "flex items-center gap-2.5 rounded-xl border p-2 transition-colors",
            error
              ? "border-[var(--error)]"
              : "border-[#BFDBFE] bg-[var(--background)] dark:border-sky-900/60"
          )}
        >
          {fileUrl && !(pdf || imgFailed) ? (
            <button
              type="button"
              onClick={() => onPreview(fileUrl, label)}
              className="group relative h-11 w-14 sm:h-12 sm:w-16 shrink-0 overflow-hidden rounded-lg border border-[#BFDBFE] bg-white p-0.5 cursor-pointer dark:border-sky-800/60 dark:bg-slate-900"
              title={`Preview ${label}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={fileUrl}
                alt={label}
                onError={() => setImgFailed(true)}
                className="h-full w-full rounded object-contain transition-transform group-hover:scale-105"
              />
              <span className="absolute inset-0 flex items-center justify-center bg-slate-950/40 opacity-0 transition-opacity group-hover:opacity-100">
                <Eye className="h-3.5 w-3.5 text-white" />
              </span>
            </button>
          ) : (
            <div className="flex h-11 w-14 sm:h-12 sm:w-16 shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg border border-[#BFDBFE] bg-[#EAF3FA]/70 text-[#0277BD] dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-300">
              <FileText className="h-4 w-4" />
              <span className="text-[9px] font-bold uppercase">
                {pdf ? "PDF" : "FILE"}
              </span>
            </div>
          )}

          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#16845B]" />
              <span className="truncate text-[11px] font-semibold text-[var(--text-primary)]">
                {fileName}
              </span>
            </div>

            <div className="flex flex-nowrap items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {fileUrl &&
                (pdf || imgFailed ? (
                  <a
                    href={fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-6 shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-md border border-[#BFDBFE] bg-[#EAF3FA]/65 px-2 text-[10px] font-semibold text-[#0277BD] transition-colors hover:bg-[#0277BD] hover:text-white dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-300"
                  >
                    <ExternalLink className="h-3 w-3 shrink-0" />
                    View
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => onPreview(fileUrl, label)}
                    className="inline-flex h-6 shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-md border border-[#BFDBFE] bg-[#EAF3FA]/65 px-2 text-[10px] font-semibold text-[#0277BD] transition-colors hover:bg-[#0277BD] hover:text-white cursor-pointer dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-300"
                  >
                    <Eye className="h-3 w-3 shrink-0" />
                    View
                  </button>
                ))}

              <label
                title={`Replace ${label}`}
                aria-label={`Replace ${label}`}
                className="inline-flex h-6 shrink-0 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 text-[10px] font-semibold text-[var(--text-primary)] transition-colors hover:border-[#0277BD] hover:bg-[#EAF3FA]/60 hover:text-[#0277BD] dark:hover:text-sky-300"
              >
                <RefreshCw className="h-3 w-3 shrink-0" />
                Replace
                <input
                  type="file"
                  accept={accept}
                  className="hidden"
                  disabled={isBusy}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    handlePickedFile(file);
                  }}
                />
              </label>

              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(true)}
                title={`Remove ${label}`}
                aria-label={`Remove ${label}`}
                className="inline-flex h-6 shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-md border border-rose-200 bg-rose-50 px-2 text-[10px] font-semibold text-[#C83E4D] transition-colors hover:bg-rose-100 cursor-pointer dark:border-rose-900/50 dark:bg-rose-950/30"
              >
                <Trash2 className="h-3 w-3 shrink-0" />
                Remove
              </button>
            </div>
          </div>
        </div>
      )}

      <FormFieldError message={error} />

      <ConfirmDialog
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title="Remove Uploaded Document?"
        description={`Are you sure you want to remove "${label}"? You will need to upload it again before submitting.`}
        confirmText="Yes, Remove"
        cancelText="No, Keep It"
        variant="danger"
        onConfirm={() => {
          setConfirmDeleteOpen(false);
          onRemoveFile();
        }}
      />
    </div>
  );
}

export function BajajFilePreviewDialog({
  preview,
  onClose,
}: {
  preview: { url: string; title: string } | null;
  onClose: () => void;
}) {
  return (
    <Dialog open={Boolean(preview)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="w-[calc(100vw-1rem)] max-w-2xl p-0 overflow-hidden">
        <DialogHeader className="border-b border-[var(--border)] bg-gradient-to-r from-[#0277BD] to-[#01579B] px-5 py-3.5 text-white">
          <div className="flex items-center justify-between gap-3 pr-6">
            <DialogTitle className="text-sm sm:text-base font-bold text-white truncate">
              {preview?.title || "Document Preview"}
            </DialogTitle>
            {preview?.url && (
              <a
                href={preview.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg bg-white/15 px-2.5 text-[11px] font-semibold text-white transition-colors hover:bg-white/25"
              >
                <Download className="h-3.5 w-3.5" />
                Open
              </a>
            )}
          </div>
        </DialogHeader>
        {preview && (
          <div className="p-4 bg-[var(--surface)]">
            <div className="flex max-h-[72vh] items-center justify-center overflow-auto rounded-xl border border-[#BFDBFE]/60 bg-[var(--background)] p-3 dark:border-sky-900/50">
              {isBajajPdfUrl(preview.url) ? (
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
