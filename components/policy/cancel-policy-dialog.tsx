"use client";

import React, { useEffect, useRef, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Button } from "@/components/ui/button";
import { uploadPolicyCancellationDoc } from "@/queries/policy/policy.queries";
import { todayYmd } from "@/lib/utils/commission-status";
import type { PolicyItem } from "@/types/policy";
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  FileText,
  Loader2,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export interface CancelPolicySubmitValues {
  reason: string;
  remainingPremium: string;
  cancelDate: string;
  cancelFileUuid: string;
}

interface CancelPolicyDialogProps {
  policy: PolicyItem | null;
  open: boolean;
  isSubmitting?: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (values: CancelPolicySubmitValues) => Promise<void> | void;
}

export function CancelPolicyDialog({
  policy,
  open,
  isSubmitting = false,
  onOpenChange,
  onConfirm,
}: CancelPolicyDialogProps) {
  const [reason, setReason] = useState("");
  const [remainingPremium, setRemainingPremium] = useState("");
  const [cancelDate, setCancelDate] = useState("");
  const [cancelFileUuid, setCancelFileUuid] = useState("");
  const [uploadedFileName, setUploadedFileName] = useState("");
  const [isUploadingFile, setIsUploadingFile] = useState(false);
  const [uploadError, setUploadError] = useState("");

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const maxDateYmd = todayYmd();

  const resetDraft = () => {
    setReason("");
    setRemainingPremium("");
    setCancelDate("");
    setCancelFileUuid("");
    setUploadedFileName("");
    setIsUploadingFile(false);
    setUploadError("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  useEffect(() => {
    if (!open) {
      resetDraft();
    }
  }, [open]);

  const isBusy = isSubmitting || isUploadingFile;

  const canSubmit =
    !isBusy &&
    Boolean(reason.trim()) &&
    Boolean(remainingPremium.trim()) &&
    Boolean(cancelDate) &&
    Boolean(cancelFileUuid);

  const handleClose = () => {
    if (isBusy) return;
    resetDraft();
    onOpenChange(false);
  };

  const handleRemainingPremiumChange = (raw: string) => {
    if (raw === "" || /^\d*\.?\d{0,2}$/.test(raw)) {
      setRemainingPremium(raw);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      const msg = "Only PDF documents (application/pdf) are allowed.";
      setUploadError(msg);
      toast.error(msg);
      e.target.value = "";
      return;
    }

    setUploadError("");
    setIsUploadingFile(true);
    setCancelFileUuid("");
    setUploadedFileName("");

    try {
      const { uuid } = await uploadPolicyCancellationDoc(file);
      setCancelFileUuid(uuid);
      setUploadedFileName(file.name);
      toast.success("Cancellation PDF uploaded successfully.");
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        "Failed to upload cancellation document.";
      setUploadError(msg);
      toast.error(msg);
      setCancelFileUuid("");
      setUploadedFileName("");
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    } finally {
      setIsUploadingFile(false);
    }
  };

  const handleClearFile = () => {
    if (isBusy) return;
    setCancelFileUuid("");
    setUploadedFileName("");
    setUploadError("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    await onConfirm({
      reason: reason.trim(),
      remainingPremium: remainingPremium.trim(),
      cancelDate,
      cancelFileUuid,
    });
  };

  const displayPolicyNo =
    policy?.policy_number ||
    (policy?.unique_code && policy.unique_code !== "—"
      ? policy.unique_code
      : "—");

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) handleClose();
        else onOpenChange(true);
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay
          className="fixed inset-0 z-[9999] bg-black/50 backdrop-blur-xs data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0"
          onClick={handleClose}
        />

        <DialogPrimitive.Content
          onInteractOutside={(e) => {
            if (isBusy) e.preventDefault();
          }}
          onEscapeKeyDown={(e) => {
            if (isBusy) e.preventDefault();
          }}
          className={cn(
            "fixed left-[50%] top-[50%] z-[9999] w-[calc(100vw-2rem)] max-w-md translate-x-[-50%] translate-y-[-50%] rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 shadow-2xl duration-200 focus:outline-none max-h-[90vh] overflow-y-auto",
            "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95"
          )}
        >
          <button
            type="button"
            disabled={isBusy}
            onClick={handleClose}
            aria-label="Close cancel policy dialog"
            className="absolute right-4 top-4 rounded-lg p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-secondary)] hover:text-[var(--text-primary)] disabled:opacity-50 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>

          {/* Header & Policy Context */}
          <div className="flex flex-col items-center text-center space-y-2.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-950/40 dark:text-red-400 ring-4 ring-red-50 dark:ring-red-950/20">
              <Ban className="h-6 w-6" />
            </div>

            <DialogPrimitive.Title className="text-lg font-bold text-[var(--text-primary)]">
              Cancel Policy?
            </DialogPrimitive.Title>

            <DialogPrimitive.Description className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Are you sure you want to cancel the policy for{" "}
              <strong className="font-semibold text-[var(--text-primary)]">
                {policy?.full_name || "this customer"}
              </strong>
              ?
            </DialogPrimitive.Description>

            <span className="inline-flex items-center rounded-full border border-red-200 bg-red-50 px-3 py-0.5 font-mono text-[11px] font-semibold text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300">
              Policy No: {displayPolicyNo}
            </span>
          </div>

          {/* Permanent Warning Callout */}
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50/80 px-3 py-2.5 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Policy cancellation is permanent and cannot be undone. Supporting
              reason, refund balance, date, and PDF proof are required.
            </p>
          </div>

          {/* Cancellation Form */}
          <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-3.5">
            {/* Cancellation Reason */}
            <div>
              <label
                htmlFor="cancel-policy-reason"
                className="block text-xs font-semibold text-[var(--text-primary)] mb-1"
              >
                Cancellation Reason <span className="text-red-500">*</span>
              </label>
              <textarea
                id="cancel-policy-reason"
                rows={3}
                autoFocus
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Enter reason for cancellation..."
                disabled={isSubmitting}
                className="w-full rounded-lg border border-[var(--input-border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20 disabled:opacity-60"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Remaining Premium */}
              <div>
                <label
                  htmlFor="cancel-remaining-premium"
                  className="block text-xs font-semibold text-[var(--text-primary)] mb-1"
                >
                  Remaining Premium <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-[var(--text-secondary)]">
                    ₹
                  </span>
                  <input
                    id="cancel-remaining-premium"
                    type="text"
                    inputMode="decimal"
                    value={remainingPremium}
                    onChange={(e) => handleRemainingPremiumChange(e.target.value)}
                    placeholder="Enter remaining premium..."
                    disabled={isSubmitting}
                    className="h-10 w-full rounded-lg border border-[var(--input-border)] bg-[var(--surface)] pl-7 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20 disabled:opacity-60"
                  />
                </div>
              </div>

              {/* Cancellation Date */}
              <div>
                <label
                  htmlFor="cancel-policy-date"
                  className="block text-xs font-semibold text-[var(--text-primary)] mb-1"
                >
                  Cancellation Date <span className="text-red-500">*</span>
                </label>
                <input
                  id="cancel-policy-date"
                  type="date"
                  max={maxDateYmd}
                  value={cancelDate}
                  onChange={(e) => setCancelDate(e.target.value)}
                  disabled={isSubmitting}
                  className="h-10 w-full rounded-lg border border-[var(--input-border)] bg-[var(--surface)] px-3 text-sm text-[var(--text-primary)] focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20 disabled:opacity-60"
                />
              </div>
            </div>

            {/* Cancellation Document PDF */}
            <div>
              <label
                htmlFor="cancel-policy-doc"
                className="block text-xs font-semibold text-[var(--text-primary)] mb-1"
              >
                Cancellation Document (PDF){" "}
                <span className="text-red-500">*</span>
              </label>

              <input
                ref={fileInputRef}
                id="cancel-policy-doc"
                type="file"
                accept="application/pdf"
                disabled={isBusy}
                onChange={(e) => void handleFileSelect(e)}
                className="sr-only"
              />

              {cancelFileUuid && uploadedFileName ? (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-emerald-300">
                  <div className="flex items-center gap-2 min-w-0">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span className="truncate font-medium">
                      ✓ Uploaded: {uploadedFileName}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={handleClearFile}
                    title="Remove uploaded PDF"
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-rose-600 hover:bg-rose-100 dark:text-rose-400 dark:hover:bg-rose-950/50 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => fileInputRef.current?.click()}
                  className={cn(
                    "flex w-full items-center justify-center gap-2 rounded-xl border border-dashed px-3 py-3 text-xs font-medium transition-colors cursor-pointer",
                    isUploadingFile
                      ? "border-[var(--teal)] bg-[var(--section-teal)]/50 text-[var(--teal-dark)]"
                      : uploadError
                        ? "border-red-300 bg-red-50/40 text-red-700 dark:border-red-800 dark:text-red-300"
                        : "border-[var(--input-border)] bg-[var(--background)] text-[var(--text-secondary)] hover:border-red-400 hover:text-[var(--text-primary)]"
                  )}
                >
                  {isUploadingFile ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Uploading cancellation PDF...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4" />
                      <FileText className="h-4 w-4" />
                      <span>Click to upload cancellation PDF</span>
                    </>
                  )}
                </button>
              )}

              {uploadError && (
                <p className="mt-1 text-[11px] font-medium text-red-600 dark:text-red-400">
                  {uploadError}
                </p>
              )}
            </div>

            {/* Footer Actions */}
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-3 border-t border-[var(--border-light)]">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={isBusy}
                onClick={handleClose}
                className="sm:min-w-[110px]"
              >
                Keep Policy
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={!canSubmit}
                isLoading={isSubmitting}
                className="bg-red-600 hover:bg-red-700 text-white font-semibold sm:min-w-[130px] disabled:opacity-50"
              >
                Yes, Confirm
              </Button>
            </div>
          </form>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
