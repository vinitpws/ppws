"use client";

import React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { getMemberNonStpSummary } from "@/components/policy/bajaj/bajaj-ped.utils";
import { getBajajMemberFullName } from "@/components/policy/bajaj/bajaj-proposal.utils";
import type { BajajStep4MemberValues } from "@/types/bajaj-proposal";
import { AlertTriangle, CheckCircle2, ClipboardCheck } from "lucide-react";

interface BajajStep4NonStpReviewModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  members: BajajStep4MemberValues[];
  isSelfCovered: boolean;
  onConfirm: () => Promise<void> | void;
  isSubmitting?: boolean;
}

export function BajajStep4NonStpReviewModal({
  open,
  onOpenChange,
  members,
  isSelfCovered,
  onConfirm,
  isSubmitting = false,
}: BajajStep4NonStpReviewModalProps) {
  const insuredMembers = members.filter(
    (m) => isSelfCovered || !m.is_proposer_only
  );
  const memberSummaries = insuredMembers.map((m) => ({
    member: m,
    summary: getMemberNonStpSummary(m),
  }));
  const declaredMemberCount = memberSummaries.filter(
    (x) => x.summary.isNonStp
  ).length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-1rem)] max-w-2xl p-0 overflow-hidden">
        <DialogHeader className="border-b border-[var(--border)] bg-gradient-to-r from-[#0277BD] to-[#01579B] px-5 py-4 text-white">
          <DialogTitle className="flex items-center gap-2 text-base font-bold text-white">
            <ClipboardCheck className="h-5 w-5 text-[#FACC15]" />
            Review Non-STP Medical Declaration
          </DialogTitle>
          <DialogDescription className="text-xs text-sky-100">
            {declaredMemberCount} of {insuredMembers.length} insured members declared medical history
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[65vh] overflow-y-auto px-5 py-4 space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/35 dark:text-amber-200">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
            <div>
              <p className="font-bold">Non-STP Underwriting Notice</p>
              <p className="mt-0.5 text-[11px] leading-relaxed">
                This proposal contains Non-STP medical declarations and may be routed to Bajaj General underwriting scrutiny / Tele-MER verification after payment.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {memberSummaries.map(({ member, summary }, idx) => (
              <div
                key={member.id || idx}
                className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-3.5 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                      {getBajajMemberFullName(member) || `Member ${idx + 1}`}{" "}
                      <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                        ({member.relation || "MEMBER"})
                      </span>
                    </p>
                  </div>

                  {summary.isNonStp ? (
                    <span className="rounded-full border border-amber-300 bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900 dark:border-amber-700 dark:bg-amber-900/50 dark:text-amber-200">
                      Non-STP ({summary.declaredCount} Declared)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-[#16845B] dark:border-emerald-800/60 dark:bg-emerald-950/35 dark:text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" />
                      No Medical Declaration (STP)
                    </span>
                  )}
                </div>

                {summary.items.length > 0 && (
                  <div className="space-y-2 pt-1 border-t border-[var(--border-light)]">
                    {summary.items.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-lg border border-[var(--border-light)] bg-[var(--surface)] px-3 py-2 text-xs space-y-1.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-[var(--text-primary)]">
                            {item.shortLabel}
                          </span>
                          <span className="rounded-full bg-amber-600 px-2 py-0.5 text-[10px] font-bold text-white">
                            Yes
                          </span>
                        </div>

                        {item.conditions.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {item.conditions.map((cond) => (
                              <span
                                key={cond.code}
                                className="inline-flex items-center gap-1 rounded-full border border-[#BFDBFE] bg-[#EAF3FA] px-2 py-0.5 text-[10px] font-semibold text-[#0277BD] dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-300"
                              >
                                <span className="rounded bg-[#0277BD] px-1 font-mono text-[9px] font-bold text-white">
                                  {cond.code}
                                </span>
                                <span>{cond.label}</span>
                              </span>
                            ))}
                          </div>
                        )}

                        {item.remarks && (
                          <p className="text-[11px] text-[var(--text-secondary)]">
                            Remarks:{" "}
                            <span className="font-medium text-[var(--text-primary)]">
                              {item.remarks}
                            </span>
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        <DialogFooter className="border-t border-[var(--border)] bg-[var(--surface)] px-5 py-3.5 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={() => onOpenChange(false)}
          >
            Edit Details
          </Button>
          <Button
            type="button"
            disabled={isSubmitting}
            onClick={() => void onConfirm()}
            className="gap-1.5 bg-gradient-to-r from-[#0277BD] to-[#01579B] text-white hover:from-[#0266A4] hover:to-[#014C86]"
          >
            <ClipboardCheck className="h-4 w-4" />
            Confirm &amp; Process
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
