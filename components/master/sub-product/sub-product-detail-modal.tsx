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
import type { SubProductItem } from "@/types/product-master";
import {
  Activity,
  BadgePercent,
  Hospital,
  Layers,
  Pencil,
  ShieldCheck,
} from "lucide-react";

export function SubProductDetailModal({
  subProduct,
  onClose,
  onEdit,
}: {
  subProduct: SubProductItem | null;
  onClose: () => void;
  onEdit: (subProduct: SubProductItem) => void;
}) {
  return (
    <Dialog open={Boolean(subProduct)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="w-[calc(100vw-1.25rem)] sm:w-full max-w-2xl 2xl:max-w-3xl max-h-[90dvh] flex flex-col p-0 overflow-hidden rounded-2xl">
        <DialogHeader className="border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3 sm:px-5 sm:py-3.5 2xl:px-6 2xl:py-4 pr-12 text-left">
          <DialogTitle className="text-sm sm:text-base font-semibold">
            Sub Product Preview
          </DialogTitle>
          <DialogDescription className="text-[11px] sm:text-xs">
            Sub product benefits, hospitalisation rules, commissions, and
            sum-insured tiers.
          </DialogDescription>
        </DialogHeader>

        {subProduct && (
          <div className="flex-1 overflow-y-auto px-4 py-3.5 sm:px-5 sm:py-4 2xl:px-6 2xl:py-5 space-y-3.5 sm:space-y-4 bg-[var(--background)]/50">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[var(--teal)]/25 bg-[var(--section-teal)] p-3.5 sm:p-4">
              <div className="flex items-start gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--teal)] to-[var(--teal-dark)] text-white shadow-2xs">
                  <Layers className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm sm:text-base font-semibold uppercase text-[var(--text-primary)] truncate">
                      {subProduct.sub_product_name}
                    </h3>
                    <div className="sm:hidden shrink-0">
                      <TagBadge
                        tone={
                          subProduct.status === "ACTIVE" ? "success" : "error"
                        }
                        dot
                      >
                        {subProduct.status}
                      </TagBadge>
                    </div>
                  </div>
                  <p className="text-xs uppercase text-[var(--text-secondary)] mt-0.5 truncate">
                    {subProduct.product_name} •{" "}
                    {subProduct.insurance_company_name}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {subProduct.year && (
                      <TagBadge tone="teal">Year: {subProduct.year}</TagBadge>
                    )}
                    <TagBadge tone="blue">
                      Co-Payment:{" "}
                      {subProduct.is_copayment === 1
                        ? `${subProduct.copayment || 0}%`
                        : "NO"}
                    </TagBadge>
                  </div>
                </div>
              </div>
              <div className="hidden sm:block shrink-0">
                <TagBadge
                  tone={subProduct.status === "ACTIVE" ? "success" : "error"}
                  dot
                >
                  {subProduct.status}
                </TagBadge>
              </div>
            </div>

            <PreviewSectionBox
              title="Hospitalisation & Coverage Limits"
              icon={Hospital}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                <PreviewFieldBox
                  label="Pre Hospitalisation"
                  value={subProduct.pre_hospital || "—"}
                />
                <PreviewFieldBox
                  label="Post Hospitalisation"
                  value={subProduct.post_hospital || "—"}
                />
                <PreviewFieldBox
                  label="Min / Max Age"
                  value={
                    subProduct.min_age || subProduct.max_age
                      ? `${subProduct.min_age || "0"} – ${subProduct.max_age || "100"} yrs`
                      : "—"
                  }
                />
                <PreviewFieldBox
                  label="Child Separation Age"
                  value={subProduct.child_seperation_age || "—"}
                />
              </div>
            </PreviewSectionBox>

            <PreviewSectionBox
              title="Sum Insured & Rider Summary"
              icon={ShieldCheck}
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <PreviewFieldBox
                  label="Sum Insured"
                  value={subProduct.sum_insured || "—"}
                />
                <PreviewFieldBox
                  label="Riders"
                  value={subProduct.rider_name || "None"}
                />
              </div>
            </PreviewSectionBox>

            <PreviewSectionBox
              title="IRDA / ORC / Payable Rates"
              icon={BadgePercent}
            >
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <PreviewFieldBox
                  label="New IRDA / ORC"
                  value={`${subProduct.new_irda || "—"} / ${subProduct.new_orc || "—"}`}
                />
                <PreviewFieldBox
                  label="Renewal IRDA / ORC"
                  value={`${subProduct.renewal_irda || "—"} / ${subProduct.renewal_orc || "—"}`}
                />
                <PreviewFieldBox
                  label="Rollover IRDA / ORC"
                  value={`${subProduct.rollover_irda || "—"} / ${subProduct.rollover_orc || "—"}`}
                />
                <PreviewFieldBox
                  label="New Payable"
                  value={subProduct.new_payable || "—"}
                />
                <PreviewFieldBox
                  label="Renewal Payable"
                  value={subProduct.renewal_payable || "—"}
                />
                <PreviewFieldBox
                  label="Rollover Payable"
                  value={subProduct.rollover_payable || "—"}
                />
              </div>
            </PreviewSectionBox>

            <PreviewSectionBox title="Admin Audit" icon={Activity}>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <PreviewFieldBox
                  label="Admin User"
                  value={subProduct.admin_user || "—"}
                />
                <PreviewFieldBox
                  label="Admin State"
                  value={subProduct.admin_state || "—"}
                />
                <PreviewFieldBox
                  label="Admin Time"
                  value={formatDate(subProduct.admin_time, "medium")}
                />
              </div>
            </PreviewSectionBox>
          </div>
        )}

        <DialogFooter className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-3 sm:px-5 sm:py-3.5 2xl:px-6 flex-row justify-end gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Close
          </Button>
          {subProduct && (
            <Button
              type="button"
              variant="teal"
              size="sm"
              onClick={() => {
                onClose();
                onEdit(subProduct);
              }}
              className="gap-1.5"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit Sub Product
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
