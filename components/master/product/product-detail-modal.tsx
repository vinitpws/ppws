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
import type { ProductItem } from "@/types/product-master";
import { Layers, PackageCheck, Pencil } from "lucide-react";

export function ProductDetailModal({
  product,
  onClose,
  onEdit,
}: {
  product: ProductItem | null;
  onClose: () => void;
  onEdit: (product: ProductItem) => void;
}) {
  return (
    <Dialog open={Boolean(product)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="border-b border-[var(--border)] bg-[var(--surface)] px-6 py-4 pr-12">
          <DialogTitle className="text-base font-semibold">
            Product Preview
          </DialogTitle>
          <DialogDescription className="text-xs">
            Product mapping, insurance partner, category, and classification
            metadata.
          </DialogDescription>
        </DialogHeader>

        {product && (
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4 bg-[var(--background)]/50">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[var(--teal)]/25 bg-[var(--section-teal)] p-4">
              <div className="flex items-start gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--teal-dark)] text-white">
                  <PackageCheck className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-semibold uppercase text-[var(--text-primary)] truncate">
                    {product.product_name}
                  </h3>
                  <p className="text-xs uppercase text-[var(--text-secondary)] mt-0.5 truncate">
                    {product.insurance_company_name || "No company mapped"}
                  </p>
                </div>
              </div>
              <TagBadge
                tone={product.status === "ACTIVE" ? "success" : "error"}
                dot
              >
                {product.status}
              </TagBadge>
            </div>

            <PreviewSectionBox title="Product Details" icon={PackageCheck}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <PreviewFieldBox
                  label="Product Name"
                  value={product.product_name.toUpperCase()}
                />
                <PreviewFieldBox
                  label="Company Name"
                  value={product.insurance_company_name.toUpperCase() || "—"}
                />
                <PreviewFieldBox
                  label="Product Category"
                  value={product.product_category_name.toUpperCase() || "—"}
                />
                <PreviewFieldBox
                  label="Product Code"
                  value={product.code || "—"}
                />
              </div>
            </PreviewSectionBox>

            <PreviewSectionBox title="Classification & Audit" icon={Layers}>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <PreviewFieldBox
                  label="Major Class"
                  value={product.major_class || "—"}
                />
                <PreviewFieldBox
                  label="Contract Type"
                  value={product.contract_type || "—"}
                />
                <PreviewFieldBox
                  label="Created At"
                  value={formatDate(product.created_at, "short")}
                />
              </div>
            </PreviewSectionBox>
          </div>
        )}

        <DialogFooter className="border-t border-[var(--border)] bg-[var(--surface)] px-6 py-3.5 pt-3.5">
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Close
          </Button>
          {product && (
            <Button
              type="button"
              variant="teal"
              size="sm"
              onClick={() => {
                onClose();
                onEdit(product);
              }}
              className="gap-1.5"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit Product
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
