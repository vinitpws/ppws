"use client";

import React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { AlertCircle, Loader2, type LucideIcon } from "lucide-react";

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-[1px]"
      role="status"
      aria-live="polite"
    >
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-8 py-6 shadow-xl">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--teal-dark)]" />
        <p className="text-sm font-semibold text-[var(--text-primary)]">
          {message}
        </p>
      </div>
    </div>
  );
}

export function FormSectionCard({
  title,
  description,
  icon: Icon,
  children,
}: {
  title: string;
  description: string;
  icon: LucideIcon;
  children: React.ReactNode;
}) {
  return (
    <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-2xs">
      <CardHeader className="border-b border-[var(--border-light)] px-6 py-4">
        <CardTitle className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
          <Icon className="h-4 w-4 text-[var(--teal-dark)]" />
          {title}
        </CardTitle>
        <CardDescription className="text-xs text-[var(--text-secondary)]">
          {description}
        </CardDescription>
      </CardHeader>
      <CardContent className="p-6">{children}</CardContent>
    </Card>
  );
}
