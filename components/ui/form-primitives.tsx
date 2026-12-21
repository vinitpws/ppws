"use client";

import React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AlertCircle, type LucideIcon } from "lucide-react";
import { DualRingLoader } from "@/components/ui/dual-ring-loader";

export function FormFieldLabel({
  htmlFor,
  children,
  required = true,
}: {
  htmlFor?: string;
  children: React.ReactNode;
  required?: boolean;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
    >
      {children}
      {required && <span className="ml-0.5 text-[var(--error)]">*</span>}
    </label>
  );
}

export function FormFieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-[var(--error)]">
      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
      <span>{message}</span>
    </p>
  );
}

export function FormLoadingOverlay({
  visible,
  message,
}: {
  visible: boolean;
  message: string;
}) {
  if (!visible) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-white/35 backdrop-blur-lg p-4"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <DualRingLoader size="lg" text={message} showLogo />
    </div>
  );
}

export function FormSectionCard({
  title,
  description,
  icon: Icon,
  brandTone = "teal",
  children,
}: {
  title: string;
  description: string;
  icon: LucideIcon;
  brandTone?: "teal" | "crimson" | "blue";
  children: React.ReactNode;
}) {
  const iconColor =
    brandTone === "crimson"
      ? "h-4 w-4 shrink-0 text-[#C83E4D] dark:text-rose-400"
      : brandTone === "blue"
        ? "h-4 w-4 shrink-0 text-[#205F99] dark:text-sky-400"
        : "h-4 w-4 shrink-0 text-[var(--teal-dark)]";

  return (
    <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-2xs">
      <CardHeader className="border-b border-[var(--border-light)] px-3.5 py-2.5 sm:px-5 sm:py-3.5 2xl:px-6 2xl:py-4">
        <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-[var(--text-primary)]">
          <Icon className={iconColor} />
          <span>{title}</span>
        </CardTitle>
        <CardDescription className="text-[11px] sm:text-xs text-[var(--text-secondary)]">
          {description}
        </CardDescription>
      </CardHeader>
      <CardContent className="p-3 sm:p-4 2xl:p-5">{children}</CardContent>
    </Card>
  );
}
