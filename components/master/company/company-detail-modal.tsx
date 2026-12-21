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
import { CompanyLogoBox } from "@/components/master/company/company-columns";
import { formatDate } from "@/lib/formatters/date";
import type { CompanyItem } from "@/types/company";
import { Building2, MapPin, Pencil, UserCheck } from "lucide-react";

export function CompanyDetailModal({
  company,
  onClose,
  onEdit,
}: {
  company: CompanyItem | null;
  onClose: () => void;
  onEdit: (company: CompanyItem) => void;
}) {
  return (
    <Dialog open={Boolean(company)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="w-[calc(100vw-1.25rem)] sm:w-full max-w-2xl 2xl:max-w-3xl max-h-[90dvh] flex flex-col p-0 overflow-hidden rounded-2xl">
        <DialogHeader className="border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3 sm:px-5 sm:py-3.5 2xl:px-6 2xl:py-4 pr-12 text-left">
          <DialogTitle className="text-sm sm:text-base font-semibold">
            Company Preview
          </DialogTitle>
          <DialogDescription className="text-[11px] sm:text-xs">
            Partner insurer profile, zone head contacts, and office location.
          </DialogDescription>
        </DialogHeader>

        {company && (
          <div className="flex-1 overflow-y-auto px-4 py-3.5 sm:px-5 sm:py-4 2xl:px-6 2xl:py-5 space-y-3.5 sm:space-y-4 bg-[var(--background)]/50">
            {/* Top Summary Banner */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 rounded-xl border border-[var(--teal)]/25 bg-[var(--section-teal)] p-3.5 sm:p-4">
              <div className="flex items-center justify-between sm:justify-start gap-3">
                <div className="shrink-0">
                  <CompanyLogoBox
                    logoUrl={company.company_logo}
                    name={company.insurance_company_name}
                    shortName={company.short_name}
                  />
                </div>
                <div className="sm:hidden shrink-0">
                  <TagBadge
                    tone={company.status === "ACTIVE" ? "success" : "error"}
                    dot
                  >
                    {company.status}
                  </TagBadge>
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm sm:text-base font-semibold text-[var(--text-primary)] break-words">
                  {company.insurance_company_name}
                </h3>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  {company.short_name && (
                    <TagBadge tone="teal">{company.short_name}</TagBadge>
                  )}
                  {company.insurance_type && (
                    <TagBadge tone="blue">{company.insurance_type}</TagBadge>
                  )}
                  {company.ado_code && (
                    <TagBadge tone="neutral">ADO: {company.ado_code}</TagBadge>
                  )}
                </div>
              </div>
              <div className="hidden sm:block shrink-0">
                <TagBadge
                  tone={company.status === "ACTIVE" ? "success" : "error"}
                  dot
                >
                  {company.status}
                </TagBadge>
              </div>
            </div>

            {/* Section 1: Company Identity & Support */}
            <PreviewSectionBox
              title="Basic Information"
              icon={Building2}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <PreviewFieldBox
                  label="Helpline Number"
                  value={company.helpline_no}
                />
                <PreviewFieldBox label="Company Email" value={company.email} />
                <PreviewFieldBox label="Short Name" value={company.short_name} />
                <PreviewFieldBox label="ADO Code" value={company.ado_code} />
              </div>
            </PreviewSectionBox>

            {/* Section 2: Zone Head Contacts */}
            <PreviewSectionBox title="Zone Head Contacts" icon={UserCheck}>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <PreviewFieldBox
                  label="Zone Head Name"
                  value={company.zone_head}
                />
                <PreviewFieldBox
                  label="Zone Head Mobile"
                  value={company.zone_head_mobile}
                />
                <PreviewFieldBox
                  label="Zone Head Email"
                  value={company.zone_head_email}
                />
              </div>
            </PreviewSectionBox>

            {/* Section 3: Office Address & Location */}
            <PreviewSectionBox title="Office Address & Location" icon={MapPin}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <PreviewFieldBox
                  label="Address Line 1"
                  value={company.address_line1}
                />
                <PreviewFieldBox
                  label="Address Line 2"
                  value={company.address_line2}
                />
                <PreviewFieldBox
                  label="City & State"
                  value={
                    [company.city, company.state].filter(Boolean).join(", ") ||
                    "—"
                  }
                />
                <PreviewFieldBox label="Pincode" value={company.pincode} />
                <PreviewFieldBox
                  label="Created At"
                  value={formatDate(company.created_at, "medium")}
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
          {company && (
            <Button
              type="button"
              variant="teal"
              size="sm"
              onClick={() => {
                onClose();
                onEdit(company);
              }}
              className="gap-1.5"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit Company
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
