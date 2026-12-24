"use client";

import React from "react";
import { AlertCircle } from "lucide-react";

export const TRAVEL_ERROR_BORDER_CLASS =
  "border-red-500 ring-1 ring-red-500 focus:border-red-500 focus:ring-red-500/30";

/**
 * Standardized inline validation message for Bajaj Travel Quotation fields.
 */
export function ErrMsg({ msg }: { msg?: string }) {
  if (!msg) return null;
  return (
    <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-red-600 dark:text-rose-400">
      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
      <span>{msg}</span>
    </p>
  );
}
