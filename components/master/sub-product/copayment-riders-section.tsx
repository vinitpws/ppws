"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  FormFieldError,
  FormFieldLabel,
  FormSectionCard,
} from "@/components/ui/form-primitives";
import { deleteRider } from "@/queries/master/sub-product.queries";
import { sanitizeDecimal } from "@/lib/regex";
import type { RiderRow } from "@/types/product-master";
import {
  BadgePercent,
  Check,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";

interface CopaymentRidersSectionProps {
  copaymentEnabled: boolean;
  copaymentValue: string;
  copaymentError?: string;
  onToggleCopayment: (checked: boolean) => void;
  onChangeCopayment: (val: string) => void;
  riderEnabled: boolean;
  riders: RiderRow[];
  ridersError?: string;
  onToggleRider: (checked: boolean) => void;
  onChangeRiders: (rows: RiderRow[]) => void;
  editingRiderId: string | null;
  onEditingRiderChange: (id: string | null) => void;
  disableCheckboxes: boolean;
}

export function CopaymentRidersSection({
  copaymentEnabled,
  copaymentValue,
  copaymentError,
  onToggleCopayment,
  onChangeCopayment,
  riderEnabled,
  riders,
  ridersError,
  onToggleRider,
  onChangeRiders,
  editingRiderId,
  onEditingRiderChange,
  disableCheckboxes,
}: CopaymentRidersSectionProps) {
  const [newRiderName, setNewRiderName] = useState("");
  const [editRiderName, setEditRiderName] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<RiderRow | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleAddRider = () => {
    const trimmed = newRiderName.trim();
    if (!trimmed) {
      toast.error("Please enter a rider name.");
      return;
    }
    onChangeRiders([
      ...riders,
      {
        local_id: `rider-new-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        rider_name: trimmed.toUpperCase(),
      },
    ]);
    setNewRiderName("");
  };

  const confirmDeleteRider = async () => {
    if (!deleteTarget) return;
    try {
      setIsDeleting(true);
      if (deleteTarget.uuid) {
        await deleteRider(deleteTarget.uuid);
        toast.success("Rider deleted.");
      }
      onChangeRiders(riders.filter((r) => r.local_id !== deleteTarget.local_id));
      if (editingRiderId === deleteTarget.local_id) {
        onEditingRiderChange(null);
      }
      setDeleteTarget(null);
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete rider.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <FormSectionCard
        title="Co-Payment & Riders"
        description="Optional co-payment percentage and additional policy riders."
        icon={BadgePercent}
      >
        <div className="space-y-4 sm:space-y-5">
          {/* Co-Payment Toggle + Input */}
          <div className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--background)]/50 p-3.5 sm:p-4">
            <label className="inline-flex items-center gap-2.5 text-xs font-semibold text-[var(--text-primary)] cursor-pointer select-none">
              <Checkbox
                checked={copaymentEnabled}
                disabled={disableCheckboxes}
                onCheckedChange={(c) => onToggleCopayment(Boolean(c))}
              />
              <span>IS CO-PAYMENT</span>
            </label>

            {copaymentEnabled && (
              <div className="max-w-xs pt-1">
                <FormFieldLabel htmlFor="subproduct-copayment">
                  CO-PAYMENT %
                </FormFieldLabel>
                <Input
                  id="subproduct-copayment"
                  type="text"
                  inputMode="decimal"
                  placeholder="Enter co-payment percentage"
                  value={copaymentValue}
                  onChange={(e) =>
                    onChangeCopayment(sanitizeDecimal(e.target.value))
                  }
                  error={copaymentError}
                  className="h-10"
                />
                <FormFieldError message={copaymentError} />
              </div>
            )}
          </div>

          {/* Riders Toggle + Dynamic List */}
          <div className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--background)]/50 p-3.5 sm:p-4">
            <label className="inline-flex items-center gap-2.5 text-xs font-semibold text-[var(--text-primary)] cursor-pointer select-none">
              <Checkbox
                checked={riderEnabled}
                disabled={disableCheckboxes}
                onCheckedChange={(c) => onToggleRider(Boolean(c))}
              />
              <span>IS RIDER</span>
            </label>

            {riderEnabled && (
              <div className="space-y-3 pt-1">
                <div className="flex flex-row items-center gap-2 max-w-lg">
                  <Input
                    type="text"
                    placeholder="Enter rider name (e.g. MATERNITY)"
                    value={newRiderName}
                    onChange={(e) => setNewRiderName(e.target.value)}
                    className="h-9 sm:h-10 flex-1 uppercase"
                  />
                  <Button
                    type="button"
                    variant="teal"
                    size="sm"
                    onClick={handleAddRider}
                    className="h-9 sm:h-10 gap-1 px-3.5 sm:px-4 font-semibold shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    ADD
                  </Button>
                </div>

                {riders.length > 0 && (
                  <div className="divide-y divide-[var(--border-light)] rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
                    {riders.map((r) => {
                      const isEditing = editingRiderId === r.local_id;
                      return (
                        <div
                          key={r.local_id}
                          className="flex flex-row items-center justify-between gap-2 px-3 sm:px-4 py-2.5"
                        >
                          {isEditing ? (
                            <Input
                              type="text"
                              value={editRiderName}
                              onChange={(e) => setEditRiderName(e.target.value)}
                              className="h-9 max-w-sm uppercase"
                            />
                          ) : (
                            <span className="text-xs font-medium uppercase text-[var(--text-primary)]">
                              {r.rider_name}
                            </span>
                          )}

                          <div className="flex items-center gap-1.5 shrink-0">
                            {isEditing ? (
                              <>
                                <Button
                                  type="button"
                                  variant="teal"
                                  size="sm"
                                  onClick={() => {
                                    if (!editRiderName.trim()) {
                                      toast.error("Rider name cannot be empty.");
                                      return;
                                    }
                                    onChangeRiders(
                                      riders.map((item) =>
                                        item.local_id === r.local_id
                                          ? {
                                              ...item,
                                              rider_name: editRiderName
                                                .trim()
                                                .toUpperCase(),
                                            }
                                          : item
                                      )
                                    );
                                    onEditingRiderChange(null);
                                  }}
                                  className="h-8 gap-1 px-2.5 text-xs"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                  Save
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => onEditingRiderChange(null)}
                                  className="h-8 gap-1 px-2.5 text-xs"
                                >
                                  <X className="h-3.5 w-3.5" />
                                  Cancel
                                </Button>
                              </>
                            ) : (
                              <>
                                <Button
                                  type="button"
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => {
                                    onEditingRiderChange(r.local_id);
                                    setEditRiderName(r.rider_name);
                                  }}
                                  className="h-8 gap-1 px-2.5 text-xs"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                  Edit
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setDeleteTarget(r)}
                                  className="h-8 px-2 text-[var(--error)] hover:bg-rose-50 hover:border-rose-200"
                                  aria-label="Delete rider"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <FormFieldError message={ridersError} />
              </div>
            )}
          </div>
        </div>
      </FormSectionCard>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && !isDeleting && setDeleteTarget(null)}
        title="Delete Rider"
        description={`Are you sure you want to delete rider "${deleteTarget?.rider_name || ""}"?`}
        confirmText="Yes, Delete"
        cancelText="No, Cancel"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={confirmDeleteRider}
      />
    </>
  );
}
