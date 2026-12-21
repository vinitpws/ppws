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
import type { ProductCategoryItem } from "@/types/product-master";
import { Layers, Pencil } from "lucide-react";

export function ProductCategoryDetailModal({
  category,
  onClose,
  onEdit,
}: {
  category: ProductCategoryItem | null;
  onClose: () => void;
  onEdit: (category: ProductCategoryItem) => void;
}) {
  return (
    <Dialog open={Boolean(category)} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="w-[calc(100vw-1.25rem)] sm:w-full max-w-xl max-h-[90dvh] flex flex-col p-0 overflow-hidden rounded-2xl">
        <DialogHeader className="border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3 sm:px-5 sm:py-3.5 2xl:px-6 2xl:py-4 pr-12 text-left">
          <DialogTitle className="text-sm sm:text-base font-semibold">
            Product Category Preview
          </DialogTitle>
          <DialogDescription className="text-[11px] sm:text-xs">
            Category visibility status and metadata details.
          </DialogDescription>
        </DialogHeader>

        {category && (
          <div className="flex-1 overflow-y-auto px-4 py-3.5 sm:px-5 sm:py-4 2xl:px-6 2xl:py-5 space-y-3.5 sm:space-y-4 bg-[var(--background)]/50">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[var(--teal)]/25 bg-[var(--section-teal)] p-3.5 sm:p-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--teal)] to-[var(--teal-dark)] text-white shadow-2xs">
                  <Layers className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm sm:text-base font-semibold uppercase text-[var(--text-primary)] truncate">
                      {category.product_category_name}
                    </h3>
                    <div className="sm:hidden shrink-0">
                      <TagBadge
                        tone={category.status === "ACTIVE" ? "success" : "error"}
                        dot
                      >
                        {category.status}
                      </TagBadge>
                    </div>
                  </div>
                  <p className="text-[11px] text-[var(--text-secondary)] truncate">
                    UUID: {category.uuid}
                  </p>
                </div>
              </div>
              <div className="hidden sm:block shrink-0">
                <TagBadge
                  tone={category.status === "ACTIVE" ? "success" : "error"}
                  dot
                >
                  {category.status}
                </TagBadge>
              </div>
            </div>

            <PreviewSectionBox title="Category Details" icon={Layers}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <PreviewFieldBox
                  label="Category Name"
                  value={category.product_category_name.toUpperCase()}
                />
                <PreviewFieldBox label="Status" value={category.status} />
                <PreviewFieldBox
                  label="Created At"
                  value={formatDate(category.created_at, "medium")}
                />
                <PreviewFieldBox
                  label="Updated At"
                  value={formatDate(category.updated_at, "medium")}
                />
              </div>
            </PreviewSectionBox>
          </div>
        )}

        <DialogFooter className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-3 sm:px-5 sm:py-3.5 2xl:px-6 flex-row justify-end gap-2">
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Close
          </Button>
          {category && (
            <Button
              type="button"
              variant="teal"
              size="sm"
              onClick={() => {
                onClose();
                onEdit(category);
              }}
              className="gap-1.5"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit Category
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
