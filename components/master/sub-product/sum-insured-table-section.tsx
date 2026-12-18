"use client";

import React, { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AppSelect } from "@/components/ui/app-select";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  FormFieldError,
  FormSectionCard,
} from "@/components/ui/form-primitives";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { deleteSumInsured } from "@/queries/master/sub-product.queries";
import type { SumInsuredRow } from "@/types/product-master";
import { Check, Pencil, Plus, ShieldCheck, Trash2, X } from "lucide-react";
import { toast } from "sonner";

interface SumInsuredTableSectionProps {
  rows: SumInsuredRow[];
  onChangeRows: (rows: SumInsuredRow[]) => void;
  editingRowId: string | null;
  onEditingChange: (id: string | null) => void;
  error?: string;
}

export function SumInsuredTableSection({
  rows,
  onChangeRows,
  editingRowId,
  onEditingChange,
  error,
}: SumInsuredTableSectionProps) {
  const ageOptions = useMemo(
    () =>
      Array.from({ length: 101 }, (_, idx) => ({
        label: String(idx),
        value: String(idx),
      })),
    []
  );

  const [newMinAge, setNewMinAge] = useState("0");
  const [newMaxAge, setNewMaxAge] = useState("100");
  const [newTotalSum, setNewTotalSum] = useState("");

  const [editDraft, setEditDraft] = useState<{
    min_age: string;
    max_age: string;
    total_sum: string;
  }>({ min_age: "0", max_age: "100", total_sum: "" });

  const [deleteTarget, setDeleteTarget] = useState<SumInsuredRow | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleAdd = () => {
    const sumNum = Number(newTotalSum);
    if (!newTotalSum.trim() || isNaN(sumNum) || sumNum <= 0) {
      toast.error("Please enter a valid positive Sum Insured amount.");
      return;
    }
    if (Number(newMinAge) > Number(newMaxAge)) {
      toast.error("Min Age cannot be greater than Max Age.");
      return;
    }

    onChangeRows([
      ...rows,
      {
        local_id: `si-new-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        min_age: Number(newMinAge),
        max_age: Number(newMaxAge),
        total_sum: newTotalSum.trim(),
      },
    ]);
    setNewMinAge("0");
    setNewMaxAge("100");
    setNewTotalSum("");
  };

  const startEdit = (row: SumInsuredRow) => {
    onEditingChange(row.local_id);
    setEditDraft({
      min_age: String(row.min_age),
      max_age: String(row.max_age),
      total_sum: String(row.total_sum),
    });
  };

  const saveEdit = (row: SumInsuredRow) => {
    const sumNum = Number(editDraft.total_sum);
    if (!editDraft.total_sum.trim() || isNaN(sumNum) || sumNum <= 0) {
      toast.error("Please enter a valid positive Sum Insured amount.");
      return;
    }
    if (Number(editDraft.min_age) > Number(editDraft.max_age)) {
      toast.error("Min Age cannot be greater than Max Age.");
      return;
    }

    onChangeRows(
      rows.map((r) =>
        r.local_id === row.local_id
          ? {
              ...r,
              min_age: Number(editDraft.min_age),
              max_age: Number(editDraft.max_age),
              total_sum: editDraft.total_sum.trim(),
            }
          : r
      )
    );
    onEditingChange(null);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setIsDeleting(true);
      if (deleteTarget.uuid) {
        await deleteSumInsured(deleteTarget.uuid);
        toast.success("Sum Insured tier deleted.");
      }
      onChangeRows(rows.filter((r) => r.local_id !== deleteTarget.local_id));
      if (editingRowId === deleteTarget.local_id) {
        onEditingChange(null);
      }
      setDeleteTarget(null);
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete Sum Insured tier.");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <FormSectionCard
        title="Sum Insured Configuration"
        description="Configure age brackets (0–100) and sum insured amounts. At least one row is required."
        icon={ShieldCheck}
      >
        <div className="space-y-4">
          <div className="overflow-hidden rounded-xl border border-[var(--border)]">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="text-center">Min Age</TableHead>
                  <TableHead className="text-center">Max Age</TableHead>
                  <TableHead className="text-center">Sum Insured</TableHead>
                  <TableHead className="text-center">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => {
                  const isEditing = editingRowId === row.local_id;
                  return (
                    <TableRow key={row.local_id}>
                      <TableCell className="text-center w-36">
                        {isEditing ? (
                          <AppSelect
                            size="sm"
                            searchable={false}
                            options={ageOptions}
                            value={editDraft.min_age}
                            onChange={(val) =>
                              setEditDraft((d) => ({ ...d, min_age: val }))
                            }
                          />
                        ) : (
                          <span>{row.min_age} yrs</span>
                        )}
                      </TableCell>
                      <TableCell className="text-center w-36">
                        {isEditing ? (
                          <AppSelect
                            size="sm"
                            searchable={false}
                            options={ageOptions}
                            value={editDraft.max_age}
                            onChange={(val) =>
                              setEditDraft((d) => ({ ...d, max_age: val }))
                            }
                          />
                        ) : (
                          <span>{row.max_age} yrs</span>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        {isEditing ? (
                          <Input
                            type="number"
                            value={editDraft.total_sum}
                            onChange={(e) =>
                              setEditDraft((d) => ({
                                ...d,
                                total_sum: e.target.value,
                              }))
                            }
                            className="h-9 max-w-[200px] mx-auto"
                          />
                        ) : (
                          <span className="font-medium text-[var(--text-primary)]">
                            {Number(row.total_sum).toLocaleString("en-IN")}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {isEditing ? (
                            <>
                              <Button
                                type="button"
                                variant="teal"
                                size="sm"
                                onClick={() => saveEdit(row)}
                                className="h-8 gap-1 px-2.5 text-xs"
                              >
                                <Check className="h-3.5 w-3.5" />
                                Save
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => onEditingChange(null)}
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
                                onClick={() => startEdit(row)}
                                className="h-8 gap-1 px-2.5 text-xs"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                Edit
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setDeleteTarget(row)}
                                className="h-8 px-2 text-[var(--error)] hover:bg-rose-50 hover:border-rose-200"
                                aria-label="Delete Sum Insured row"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}

                {/* Bottom Input Row to Add Sum Insured */}
                <TableRow className="bg-[var(--background)]/60 hover:bg-[var(--background)]/60">
                  <TableCell className="w-36">
                    <AppSelect
                      size="sm"
                      searchable={false}
                      options={ageOptions}
                      value={newMinAge}
                      onChange={setNewMinAge}
                    />
                  </TableCell>
                  <TableCell className="w-36">
                    <AppSelect
                      size="sm"
                      searchable={false}
                      options={ageOptions}
                      value={newMaxAge}
                      onChange={setNewMaxAge}
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      placeholder="Enter Sum Insured (e.g. 500000)"
                      value={newTotalSum}
                      onChange={(e) => setNewTotalSum(e.target.value)}
                      className="h-9 max-w-[240px] mx-auto"
                    />
                  </TableCell>
                  <TableCell className="text-center">
                    <Button
                      type="button"
                      variant="teal"
                      size="sm"
                      onClick={handleAdd}
                      className="h-9 gap-1.5 px-4 font-semibold"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      ADD
                    </Button>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
          <FormFieldError message={error} />
        </div>
      </FormSectionCard>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && !isDeleting && setDeleteTarget(null)}
        title="Delete Sum Insured Row"
        description={`Are you sure you want to delete this Sum Insured tier (${deleteTarget?.min_age ?? 0}–${deleteTarget?.max_age ?? 100} yrs: ${deleteTarget?.total_sum || ""})?`}
        confirmText="Yes, Delete"
        cancelText="No, Cancel"
        variant="danger"
        isLoading={isDeleting}
        onConfirm={confirmDelete}
      />
    </>
  );
}
