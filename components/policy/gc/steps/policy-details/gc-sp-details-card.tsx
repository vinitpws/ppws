"use client";

import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DetailField } from "@/components/policy/gc/steps/policy-details/gc-policy-shared";
import { Briefcase } from "lucide-react";

interface GcSpDetailsCardProps {
  details?: Record<string, any> | null;
  fallbackDetails?: Record<string, any> | null;
  accent?: "crimson" | "blue";
}

function pickSpField(
  sources: Array<Record<string, any> | null | undefined>,
  keys: string[]
): string {
  for (const src of sources) {
    if (!src || typeof src !== "object") continue;
    for (const key of keys) {
      const val = src[key];
      if (val !== null && val !== undefined) {
        const clean = String(val).trim();
        if (clean && clean !== "—" && clean !== "-") return clean;
      }
    }
  }
  return "";
}

export function GcSpDetailsCard({
  details,
  fallbackDetails,
  accent = "crimson",
}: GcSpDetailsCardProps) {
  const sources: Array<Record<string, any> | null | undefined> = [
    details,
    details?.raw,
    fallbackDetails,
    fallbackDetails?.raw,
  ];

  const spName = pickSpField(sources, ["sp_name", "spName"]);
  const spCode = pickSpField(sources, ["sp_code", "spCode"]);
  const spEmail = pickSpField(sources, ["sp_email", "spEmail"]);
  const spMobile = pickSpField(sources, ["sp_mobile", "spMobile"]);

  if (!spName && !spCode && !spEmail && !spMobile) {
    return null;
  }

  const isBlue = accent === "blue";

  return (
    <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
      <CardHeader className="border-b border-[var(--border)] px-4 py-3 sm:px-5 sm:py-3.5">
        <CardTitle className="flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
          <span
            className={
              isBlue
                ? "flex h-7 w-7 items-center justify-center rounded-lg bg-[#EAF3FA] text-[#0277BD] dark:bg-sky-950/40 dark:text-sky-300"
                : "flex h-7 w-7 items-center justify-center rounded-lg bg-[#FDF2F4] text-[#C83E4D] dark:bg-rose-950/40 dark:text-rose-300"
            }
          >
            <Briefcase className="h-4 w-4" />
          </span>
          SP Details
        </CardTitle>
      </CardHeader>
      <CardContent className="p-3.5 sm:p-5 grid grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <DetailField label="SP Name" value={spName || "—"} />
        <DetailField label="SP Code" value={spCode || "—"} mono />
        <DetailField label="SP Email" value={spEmail || "—"} />
        <DetailField label="SP Mobile" value={spMobile || "—"} mono />
      </CardContent>
    </Card>
  );
}
