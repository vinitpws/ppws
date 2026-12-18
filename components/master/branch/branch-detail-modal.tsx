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
      <DialogContent className="max-w-3xl max-h-[88vh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="border-b border-[var(--border)] bg-[var(--surface)] px-6 py-4 pr-12">
          <DialogTitle className="text-base font-semibold">
            Branch Preview
          </DialogTitle>
          <DialogDescription className="text-xs">
            Complete branch office profile, manager contacts, and address.
          </DialogDescription>
        </DialogHeader>

        {branch && (
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4 bg-[var(--background)]/50">
            {/* Top Banner Box */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[var(--teal)]/25 bg-[var(--section-teal)] p-4">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--teal-dark)] text-white">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-[var(--text-primary)]">
                    {branch.name}
                  </h3>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <TagBadge tone="teal">{branch.branch_code}</TagBadge>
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
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-white px-3 py-1.5 text-xs font-medium text-[var(--teal-dark)] hover:bg-[var(--teal-light)] shrink-0"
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

        <DialogFooter className="border-t border-[var(--border)] bg-[var(--surface)] px-6 py-3.5 pt-3.5">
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
