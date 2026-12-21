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
import type { BranchItem } from "@/types/branch";
import {
  Building2,
  ExternalLink,
  MapPin,
  Pencil,
  UserCheck,
} from "lucide-react";

export function BranchDetailModal({
  branch,
  onClose,
  onEdit,
}: {
  branch: BranchItem | null;
  onClose: () => void;
  onEdit: (branch: BranchItem) => void;
}) {
  return (
    <Dialog open={Boolean(branch)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="w-[calc(100vw-1.25rem)] sm:w-full max-w-2xl 2xl:max-w-3xl max-h-[90dvh] flex flex-col p-0 overflow-hidden rounded-2xl">
        <DialogHeader className="border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3 sm:px-5 sm:py-3.5 2xl:px-6 2xl:py-4 pr-12 text-left">
          <DialogTitle className="text-sm sm:text-base font-semibold">
            Branch Preview
          </DialogTitle>
          <DialogDescription className="text-[11px] sm:text-xs">
            Complete branch office profile, manager contacts, and address.
          </DialogDescription>
        </DialogHeader>

        {branch && (
          <div className="flex-1 overflow-y-auto px-4 py-3.5 sm:px-5 sm:py-4 2xl:px-6 2xl:py-5 space-y-3.5 sm:space-y-4 bg-[var(--background)]/50">
            {/* Top Banner Box */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[var(--teal)]/25 bg-[var(--section-teal)] p-3.5 sm:p-4">
              <div className="flex items-start gap-3 min-w-0">
                <div className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--teal)] to-[var(--teal-dark)] text-white shadow-2xs">
                  <Building2 className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-semibold text-[var(--text-primary)] break-words">
                    {branch.name}
                  </h3>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <TagBadge tone="teal" mono>
                      {branch.branch_code}
                    </TagBadge>
                    <TagBadge
                      tone={branch.status === "ACTIVE" ? "success" : "error"}
                      dot
                    >
                      {branch.status}
                    </TagBadge>
                  </div>
                </div>
              </div>
              {branch.location_link && (
                <a
                  href={branch.location_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--teal-dark)] hover:bg-[var(--teal-light)] shrink-0 transition-colors"
                >
                  Open Map <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>

            {/* Section 1: Branch Contact & Manager Box */}
            <PreviewSectionBox
              title="Branch & Manager Information"
              icon={UserCheck}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <PreviewFieldBox
                  label="Helpline Number"
                  value={
                    branch.helpline_number
                      ? `+91 ${branch.helpline_number}`
                      : "—"
                  }
                />
                <PreviewFieldBox label="Email ID" value={branch.email} />
                <PreviewFieldBox
                  label="Branch Manager"
                  value={branch.branch_manager_name}
                />
                <PreviewFieldBox
                  label="Manager Contact"
                  value={
                    [branch.branch_manager_number, branch.branch_manager_email]
                      .filter(Boolean)
                      .join(" • ") || "—"
                  }
                />
              </div>
            </PreviewSectionBox>

            {/* Section 2: Address & Location Box */}
            <PreviewSectionBox title="Office Address & Location" icon={MapPin}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <PreviewFieldBox
                  label="Address Line 1"
                  value={branch.address_line_1}
                />
                <PreviewFieldBox
                  label="Address Line 2"
                  value={branch.address_line_2}
                />
                <PreviewFieldBox
                  label="City & State"
                  value={
                    [branch.city, branch.state].filter(Boolean).join(", ") || "—"
                  }
                />
                <PreviewFieldBox
                  label="Pincode & Country"
                  value={
                    [branch.pincode, branch.country]
                      .filter(Boolean)
                      .join(" • ") || "—"
                  }
                />
              </div>
            </PreviewSectionBox>
          </div>
        )}

        <DialogFooter className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-3 sm:px-5 sm:py-3.5 2xl:px-6 flex-row justify-end gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Close
          </Button>
          {branch && (
            <Button
              type="button"
              variant="teal"
              size="sm"
              onClick={() => {
                onClose();
                onEdit(branch);
              }}
              className="gap-1.5"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit Branch
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
