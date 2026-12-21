"use client";

import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AlertTriangle, Trash2, Info } from "lucide-react";

export interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmText?: string;
  cancelText?: string;
  variant?: "danger" | "warning" | "info";
  brandTheme?: "default" | "gc" | "bajaj";
  companyLabel?: string;
  isLoading?: boolean;
  onConfirm: () => void | Promise<void>;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmText = "Yes, Confirm",
  cancelText = "No, Cancel",
  variant = "danger",
  brandTheme = "default",
  companyLabel,
  isLoading = false,
  onConfirm,
}: ConfirmDialogProps) {
  const handleConfirm = async () => {
    await onConfirm();
  };

  const getIcon = () => {
    if (brandTheme === "gc") {
      return (
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#C83E4D]/25 bg-[#FDF2F4] text-[#C83E4D] dark:border-rose-800/60 dark:bg-rose-950/35 dark:text-rose-300">
          <AlertTriangle className="h-5 w-5" />
        </div>
      );
    }
    if (brandTheme === "bajaj") {
      return (
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#0277BD]/25 bg-[#EAF3FA] text-[#0277BD] dark:border-sky-800/60 dark:bg-sky-950/35 dark:text-sky-300">
          <AlertTriangle className="h-5 w-5" />
        </div>
      );
    }
    if (variant === "danger") {
      return (
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20">
          <Trash2 className="h-5 w-5" />
        </div>
      );
    }
    if (variant === "warning") {
      return (
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
          <AlertTriangle className="h-5 w-5" />
        </div>
      );
    }
    return (
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
        <Info className="h-5 w-5" />
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={(val) => !isLoading && onOpenChange(val)}>
      <DialogContent
        className={cn(
          "max-w-md p-6 sm:p-6 overflow-hidden",
          brandTheme === "gc" && "border-t-4 border-t-[#C83E4D]",
          brandTheme === "bajaj" && "border-t-4 border-t-[#0277BD]"
        )}
      >
        {companyLabel && (
          <div className="mb-1">
            <span
              className={cn(
                "inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider",
                brandTheme === "gc"
                  ? "border border-[#C83E4D]/25 bg-[#FDF2F4] text-[#A32937] dark:border-rose-800/60 dark:bg-rose-950/35 dark:text-rose-300"
                  : brandTheme === "bajaj"
                    ? "border border-[#0277BD]/25 bg-[#EAF3FA] text-[#01579B] dark:border-sky-800/60 dark:bg-sky-950/35 dark:text-sky-300"
                    : "border border-[var(--border)] bg-[var(--background)] text-[var(--text-secondary)]"
              )}
            >
              {companyLabel}
            </span>
          </div>
        )}

        <div className="flex items-start gap-4">
          {getIcon()}
          <div className="flex-1 space-y-1">
            <DialogTitle className="text-base font-bold text-[var(--text-primary)]">
              {title}
            </DialogTitle>
            <DialogDescription className="text-xs text-[var(--text-secondary)] leading-relaxed">
              {description}
            </DialogDescription>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-2 pt-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
            className="cursor-pointer text-xs flex-1 sm:flex-initial"
          >
            {cancelText}
          </Button>
          <Button
            type="button"
            variant={
              brandTheme === "default" && variant === "danger"
                ? "destructive"
                : "default"
            }
            size="sm"
            onClick={handleConfirm}
            isLoading={isLoading}
            className={cn(
              "cursor-pointer text-xs font-semibold flex-1 sm:flex-initial",
              brandTheme === "gc" &&
                "bg-[#C83E4D] text-white hover:bg-[#A32937]",
              brandTheme === "bajaj" &&
                "bg-gradient-to-r from-[#0277BD] to-[#01579B] text-white hover:from-[#0266A4] hover:to-[#014C86] shadow-xs"
            )}
          >
            {confirmText}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
