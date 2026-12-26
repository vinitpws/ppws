"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import {
  PreviewFieldBox,
  PreviewSectionBox,
} from "@/components/ui/preview-primitives";
import { formatDate } from "@/lib/formatters/date";
import type { PplProspect } from "@/types/ppl";
import { Activity, ClipboardList, ExternalLink, User } from "lucide-react";

export function PplPreviewModal({
  prospect,
  assignedRmOverride,
  open,
  onOpenChange,
  onOpenFullPage,
}: {
  prospect: PplProspect | null;
  assignedRmOverride?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenFullPage?: (prospect: PplProspect) => void;
}) {
  if (!prospect) return null;

  const rmName = assignedRmOverride || prospect.assigned_rm || "Unassigned";
  const locationText =
    [prospect.address, prospect.city, prospect.state, prospect.pincode]
      .filter(Boolean)
      .join(", ") || "—";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-1.25rem)] sm:w-full max-w-3xl max-h-[90dvh] flex flex-col p-0 overflow-hidden rounded-2xl">
        <DialogHeader className="border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3 sm:px-6 sm:py-4 pr-12 text-left">
          <DialogTitle className="text-sm sm:text-base font-semibold">
            Prospect Summary Preview
          </DialogTitle>
          <DialogDescription className="text-[11px] sm:text-xs">
            Overview for {prospect.name} ({prospect.current_stage} • Step{" "}
            {prospect.current_step}/{prospect.total_steps})
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5 space-y-3.5 sm:space-y-4 bg-[var(--background)]/50">
          {/* Top Prospect Banner */}
          <div className="rounded-xl border border-[var(--teal)]/25 border-t-4 border-t-[var(--teal)] bg-[var(--surface)] p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-start gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--section-teal)] border border-[var(--teal)]/25 text-[var(--teal-dark)]">
                <User className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm sm:text-base font-semibold text-[var(--text-primary)] truncate">
                  {prospect.name}
                </p>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5 break-words">
                  {prospect.mobile} • {prospect.email}
                </p>
              </div>
            </div>
            <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
              <p className="text-xs font-medium text-[var(--text-secondary)]">
                RM: {rmName}
              </p>
              <TagBadge tone="teal">{prospect.prospect_status}</TagBadge>
            </div>
          </div>

          {/* Section 1: Prospect Pipeline Profile */}
          <PreviewSectionBox
            title="Prospect & Pipeline Details"
            icon={ClipboardList}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <PreviewFieldBox
                label="Lead Source"
                value={prospect.lead_source}
              />
              <PreviewFieldBox
                label="Current Stage"
                value={`${prospect.current_stage} (Step ${prospect.current_step}/${prospect.total_steps})`}
              />
              <PreviewFieldBox
                label="Product Interest"
                value={prospect.product_interest || "—"}
              />
              <PreviewFieldBox
                label="Occupation"
                value={prospect.occupation || "—"}
              />
              <PreviewFieldBox label="Location" value={locationText} />
              <PreviewFieldBox
                label="Created"
                value={formatDate(prospect.created_at, "medium")}
              />
            </div>
          </PreviewSectionBox>

          {/* Section 2: Activity Summary */}
          <PreviewSectionBox title="Activity Summary" icon={Activity}>
            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
              <div className="rounded-lg border border-[var(--border-light)] bg-[var(--background)] p-3 sm:p-3.5">
                <p className="text-[10.5px] sm:text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                  Meetings Logged
                </p>
                <p className="text-lg sm:text-xl font-bold text-[var(--teal-dark)] mt-1 tabular-nums">
                  {prospect.meetings.length}
                </p>
              </div>
              <div className="rounded-lg border border-[var(--border-light)] bg-[var(--background)] p-3 sm:p-3.5">
                <p className="text-[10.5px] sm:text-[11px] font-medium uppercase tracking-wider text-[var(--text-secondary)]">
                  Approach Logs
                </p>
                <p className="text-lg sm:text-xl font-bold text-[var(--primary)] mt-1 tabular-nums">
                  {prospect.approach_logs.length}
                </p>
              </div>
            </div>
          </PreviewSectionBox>
        </div>

        <DialogFooter className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-3 sm:px-6 sm:py-3.5 flex-row justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => onOpenChange(false)}
          >
            Close Preview
          </Button>
          {onOpenFullPage && (
            <Button
              type="button"
              variant="teal"
              size="sm"
              onClick={() => {
                onOpenChange(false);
                onOpenFullPage(prospect);
              }}
              className="gap-1.5"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open Full Details
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
