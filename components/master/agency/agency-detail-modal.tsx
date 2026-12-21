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
import type { AgencyItem } from "@/types/agency";
import {
  Building2,
  FileBadge2,
  MapPin,
  Pencil,
  Phone,
  UserCheck,
} from "lucide-react";

export function AgencyDetailModal({
  agency,
  onClose,
  onEdit,
}: {
  agency: AgencyItem | null;
  onClose: () => void;
  onEdit: (agency: AgencyItem) => void;
}) {
  return (
    <Dialog open={Boolean(agency)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="w-[calc(100vw-1.25rem)] sm:w-full max-w-2xl 2xl:max-w-3xl max-h-[90dvh] flex flex-col p-0 overflow-hidden rounded-2xl">
        <DialogHeader className="border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3 sm:px-5 sm:py-3.5 2xl:px-6 2xl:py-4 pr-12 text-left">
          <DialogTitle className="text-sm sm:text-base font-semibold">
            Agency Preview
          </DialogTitle>
          <DialogDescription className="text-[11px] sm:text-xs">
            Complete agency overview, license validity, management contacts, and
            address.
          </DialogDescription>
        </DialogHeader>

        {agency && (
          <div className="flex-1 overflow-y-auto px-4 py-3.5 sm:px-5 sm:py-4 2xl:px-6 2xl:py-5 space-y-3.5 sm:space-y-4 bg-[var(--background)]/50">
            {/* Top Identity Banner Box */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[var(--teal)]/25 bg-[var(--section-teal)] p-3.5 sm:p-4">
              <div className="flex items-start gap-3 min-w-0">
                <div className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--teal)] to-[var(--teal-dark)] text-white shadow-2xs">
                  <Building2 className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm sm:text-base font-semibold text-[var(--text-primary)] truncate">
                      {agency.agency_name}
                    </h3>
                    <div className="sm:hidden shrink-0">
                      <TagBadge
                        tone={agency.status === "ACTIVE" ? "success" : "error"}
                        dot
                      >
                        {agency.status}
                      </TagBadge>
                    </div>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5 truncate">
                    {agency.company_name || "No insurance company linked"}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <TagBadge tone="teal">{agency.agency_code}</TagBadge>
                    <TagBadge tone="blue">
                      Share: {agency.company_percentage || "0"}%
                    </TagBadge>
                    {agency.imf_code && (
                      <TagBadge tone="neutral">IMF: {agency.imf_code}</TagBadge>
                    )}
                  </div>
                </div>
              </div>
              <div className="hidden sm:block shrink-0">
                <TagBadge
                  tone={agency.status === "ACTIVE" ? "success" : "error"}
                  dot
                >
                  {agency.status}
                </TagBadge>
              </div>
            </div>

            {/* Section 1: Agency & License Box */}
            <PreviewSectionBox
              title="Agency & License Information"
              icon={FileBadge2}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                <PreviewFieldBox
                  label="Insurance Company"
                  value={agency.company_name}
                />
                <PreviewFieldBox label="PWS Branch" value={agency.branch_name} />
                <PreviewFieldBox
                  label="Company Percentage"
                  value={`${agency.company_percentage || "0"}%`}
                />
                <PreviewFieldBox
                  label="License Number"
                  value={agency.license_no}
                />
                <PreviewFieldBox
                  label="License Valid From"
                  value={formatDate(agency.license_valid_from, "short")}
                />
                <PreviewFieldBox
                  label="License Valid Till"
                  value={formatDate(agency.license_valid_till, "short")}
                />
              </div>
            </PreviewSectionBox>

            {/* Section 2: Management & Contact Box */}
            <PreviewSectionBox
              title="Managers & Contact Details"
              icon={UserCheck}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <PreviewFieldBox
                  label="Branch Manager"
                  value={agency.branch_manager_name}
                />
                <PreviewFieldBox
                  label="Branch Manager Mobile"
                  value={
                    agency.branch_manager_number
                      ? `+91 ${agency.branch_manager_number}`
                      : "—"
                  }
                />
                <PreviewFieldBox
                  label="Sales Manager"
                  value={agency.sales_manager_name}
                />
                <PreviewFieldBox
                  label="Sales Manager Mobile"
                  value={
                    agency.sales_manager_number
                      ? `+91 ${agency.sales_manager_number}`
                      : "—"
                  }
                />
                <PreviewFieldBox label="Helpline Number">
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-3 w-3 text-[var(--teal-dark)]" />
                    {agency.helpline_number
                      ? `+91 ${agency.helpline_number}`
                      : "—"}
                  </span>
                </PreviewFieldBox>
                <PreviewFieldBox label="Email Address" value={agency.email} />
              </div>
            </PreviewSectionBox>

            {/* Section 3: Address & Location Box */}
            <PreviewSectionBox title="Office Address & Location" icon={MapPin}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <PreviewFieldBox
                  label="Address Line 1"
                  value={agency.address_line1}
                />
                <PreviewFieldBox
                  label="Address Line 2"
                  value={agency.address_line2}
                />
                <PreviewFieldBox
                  label="City / State"
                  value={
                    [agency.city, agency.state].filter(Boolean).join(", ") || "—"
                  }
                />
                <PreviewFieldBox
                  label="Pincode & Country"
                  value={
                    [agency.pincode, agency.country]
                      .filter(Boolean)
                      .join(" • ") || "—"
                  }
                />
                <PreviewFieldBox
                  label="Registered On"
                  value={formatDate(agency.created_at, "medium")}
                  spanFull
                />
              </div>
            </PreviewSectionBox>
          </div>
        )}

        <DialogFooter className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-3 sm:px-5 sm:py-3.5 2xl:px-6 flex-row justify-end gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Close
          </Button>
          {agency && (
            <Button
              type="button"
              variant="teal"
              size="sm"
              onClick={() => {
                onClose();
                onEdit(agency);
              }}
              className="gap-1.5"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit Agency
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
