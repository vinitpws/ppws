"use client";

import React from "react";
import { formatCurrency } from "@/lib/formatters/currency";

export function inr(
  val: number | string | null | undefined,
  fallback = "₹0.00"
): string {
  if (val === null || val === undefined || val === "") return fallback;
  return formatCurrency(val, "INR", "en-IN", fallback);
}

export function formatReadableDate(raw?: string | null): string {
  if (!raw) return "—";
  const clean = String(raw).trim();
  const iso = clean.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) {
    const dt = new Date(`${iso[1]}-${iso[2]}-${iso[3]}T00:00:00`);
    if (!Number.isNaN(dt.getTime())) {
      return dt.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    }
  }
  const dt = new Date(clean);
  if (!Number.isNaN(dt.getTime())) {
    return dt.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }
  return clean;
}

export function genderLabel(code?: string | null): string {
  const c = String(code || "").trim().toUpperCase();
  if (c === "M" || c === "MALE") return "Male";
  if (c === "F" || c === "FEMALE") return "Female";
  if (c === "O" || c === "OTHER") return "Other";
  return code || "—";
}

export function maritalLabel(code?: string | null): string {
  const c = String(code || "").trim().toUpperCase();
  if (c === "M" || c === "MARRIED") return "Married";
  if (c === "S" || c === "SINGLE" || c === "UNMARRIED") return "Single";
  if (c === "D" || c === "DIVORCED") return "Divorced";
  if (c === "W" || c === "WIDOWED") return "Widowed";
  return code || "—";
}

export function getMemberInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "M";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatAadhaarDisplay(val?: string | null): string {
  const digits = String(val || "").replace(/\D/g, "");
  if (digits.length !== 12) return val || "—";
  return `${digits.slice(0, 4)} ${digits.slice(4, 8)} ${digits.slice(8, 12)}`;
}

export function DetailField({
  label,
  value,
  mono = false,
}: {
  label: string;
  value?: string | null;
  mono?: boolean;
}) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] font-medium text-[var(--text-muted)]">
        {label}
      </p>
      <p
        className={`mt-0.5 text-xs font-semibold text-[var(--text-primary)] break-words ${mono ? "font-mono" : ""
          }`}
      >
        {value || "—"}
      </p>
    </div>
  );
}
