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
import { formatQuotationDateEnIn } from "@/components/quotation/quotation-columns";
import type { QuotationItem } from "@/types/quotation";
import { ExternalLink, ReceiptText, ShieldCheck, User } from "lucide-react";

export function QuotationPreviewModal({
  quotation,
  open,
  onOpenChange,
  onOpenFullDetails,
  onStartProposal,
  isStartingProposal,
}: {
  quotation: QuotationItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenFullDetails: (q: QuotationItem) => void;
  onStartProposal: (q: QuotationItem) => void;
  isStartingProposal: boolean;
}) {
  if (!quotation) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[88vh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="border-b border-[var(--border)] bg-[var(--surface)] px-6 py-4 pr-12">
          <DialogTitle className="text-base font-semibold">
            Quotation Preview
          </DialogTitle>
          <DialogDescription className="text-xs">
            Summary for {quotation.unique_code} •{" "}
            {formatQuotationDateEnIn(quotation.created_at)}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4 bg-[var(--background)]/50">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[var(--teal)]/25 bg-[var(--section-teal)] p-4">
            <div className="flex items-start gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--teal-dark)] text-white">
                <ReceiptText className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-base font-semibold text-[var(--text-primary)] truncate">
                  {quotation.full_name}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  {quotation.unique_code} • {quotation.mobile}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <TagBadge tone={quotation.is_bajaj ? "blue" : "error"} dot>
                {quotation.is_bajaj ? "BAJAJ" : "GENERALI"}
              </TagBadge>
              <TagBadge tone="teal">{quotation.current_status}</TagBadge>
            </div>
          </div>

          <PreviewSectionBox title="Proposer Information" icon={User}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <PreviewFieldBox
                label="Contact Name"
                value={quotation.full_name}
              />
              <PreviewFieldBox label="Mobile" value={quotation.mobile} />
              <PreviewFieldBox label="Email" value={quotation.email} />
              <PreviewFieldBox
                label="Created By"
                value={quotation.created_by}
              />
            </div>
          </PreviewSectionBox>

          <PreviewSectionBox title="Plan & Coverage Summary" icon={ShieldCheck}>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <PreviewFieldBox
                label="Product"
                value={quotation.product_name || "N/A"}
              />
              <PreviewFieldBox
                label="Sum Insured"
                value={quotation.sum_insured}
              />
              <PreviewFieldBox label="Duration" value={quotation.duration} />
            </div>
          </PreviewSectionBox>
        </div>

        <DialogFooter className="border-t border-[var(--border)] bg-[var(--surface)] px-6 py-3.5 pt-3.5 gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => onOpenChange(false)}
          >
            Close
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              onOpenChange(false);
              onOpenFullDetails(quotation);
            }}
            className="gap-1.5"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Full Details
          </Button>
          <Button
            type="button"
            variant="teal"
            size="sm"
            isLoading={isStartingProposal}
            onClick={() => onStartProposal(quotation)}
          >
            {quotation.is_policy_start ? "Policy Started" : "PROPOSAL"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
