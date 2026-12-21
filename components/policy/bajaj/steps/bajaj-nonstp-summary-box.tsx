"use client";

import React from "react";
import { getMemberNonStpSummary } from "@/components/policy/bajaj/bajaj-ped.utils";
import type { BajajStep4MemberValues } from "@/types/bajaj-proposal";
import { Stethoscope } from "lucide-react";

export function BajajMemberNonStpSummaryBox({
  member,
}: {
  member: Partial<BajajStep4MemberValues> & { is_proposer?: boolean };
}) {
  const summary = getMemberNonStpSummary(member);
  if (!summary.isNonStp) return null;

  return (
    <div className="mt-2.5 rounded-lg border border-amber-200 bg-amber-50/75 p-3 space-y-2 dark:border-amber-800/60 dark:bg-amber-950/25">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
          <Stethoscope className="h-3.5 w-3.5" />
          Non-STP Medical Declarations ({summary.declaredCount})
        </span>
      </div>

      {summary.items.length > 0 && (
        <div className="space-y-2">
          {summary.items.map((item) => (
            <div
              key={item.id}
              className="rounded-md border border-amber-200/70 bg-[var(--surface)] px-2.5 py-2 text-xs space-y-1 dark:border-amber-800/40"
            >
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <span className="font-semibold text-[var(--text-primary)]">
                  {item.shortLabel}
                </span>
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-900/50 dark:text-amber-200">
                  Declared: Yes
                </span>
              </div>

              {item.conditionLabels.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {item.conditionLabels.map((lbl) => (
                    <span
                      key={lbl}
                      className="rounded-full border border-[#BFDBFE] bg-[#EAF3FA] px-2 py-0.5 text-[10px] font-semibold text-[#0277BD] dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-300"
                    >
                      {lbl}
                    </span>
                  ))}
                </div>
              )}

              {item.remarks && (
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Remarks: <span className="font-medium text-[var(--text-primary)]">{item.remarks}</span>
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
