"use client";

import React, { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AppSelect, type AppSelectOption } from "@/components/ui/app-select";
import {
  FormFieldError,
  FormFieldLabel,
} from "@/components/ui/form-primitives";
import {
  GcFilePreviewDialog,
  GcFileUploadField,
} from "@/components/policy/gc/steps/gc-file-upload-field";
import {
  createEmptyPedDetails,
  createEmptyPedDisease,
} from "@/components/policy/gc/gc-proposal.utils";
import {
  validateGcPedDetails,
  type FieldErrors,
} from "@/components/policy/gc/gc-proposal.validation";
import { isValidUuid } from "@/lib/regex";
import {
  type GcKycDocType,
  useGcDeleteKycMutation,
  useGcUploadKycMutation,
} from "@/queries/policy/gc-proposal.queries";
import type {
  GcExclusionTenure,
  GcPedDetails,
  GcPedDiseaseItem,
  GcRatingSheetOption,
} from "@/types/gc-proposal";
import { cn } from "@/lib/utils";
import {
  Info,
  Plus,
  Stethoscope,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

const EXCLUSION_TENURE_OPTIONS: AppSelectOption[] = [
  { label: "No-Exclusion", value: "no-exclusion" },
  { label: "1 Year", value: "1" },
  { label: "2 Years", value: "2" },
  { label: "3 Years", value: "3" },
  { label: "4 Years", value: "4" },
  { label: "Permanent Exclusion", value: "permanent" },
];

interface GcPedModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  memberName: string;
  initialValue: GcPedDetails | null;
  onSave: (ped: GcPedDetails) => void;
}

export function GcPedModal({
  open,
  onOpenChange,
  memberName,
  initialValue,
  onSave,
}: GcPedModalProps) {
  const [draft, setDraft] = useState<GcPedDetails>(
    initialValue || createEmptyPedDetails()
  );
  const [errors, setErrors] = useState<FieldErrors>({});
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [previewFile, setPreviewFile] = useState<{
    url: string;
    title: string;
  } | null>(null);

  const uploadMutation = useGcUploadKycMutation();
  const deleteMutation = useGcDeleteKycMutation();

  useEffect(() => {
    if (open) {
      setDraft(initialValue ? structuredClone(initialValue) : createEmptyPedDetails());
      setErrors({});
      setUploadingKey(null);
    }
  }, [open, initialValue]);

  const clearError = (key: string) => {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  };

  const updateDiseaseRow = (
    idx: number,
    patch: Partial<GcPedDiseaseItem>,
    errKey?: string
  ) => {
    setDraft((prev) => ({
      ...prev,
      diseases: prev.diseases.map((d, i) => (i === idx ? { ...d, ...patch } : d)),
    }));
    if (errKey) clearError(errKey);
  };

  const handleAddDisease = () => {
    setDraft((prev) => ({
      ...prev,
      diseases: [...prev.diseases, createEmptyPedDisease(prev.diseases.length)],
    }));
  };

  const handleRemoveDisease = async (idx: number) => {
    if (idx === 0 || draft.diseases.length <= 1) return;
    const target = draft.diseases[idx];
    if (target?.disease_file) {
      try {
        await deleteMutation.mutateAsync(target.disease_file);
      } catch {
        // Proceed removing row even if remote cleanup fails
      }
    }
    setDraft((prev) => ({
      ...prev,
      diseases: prev.diseases.filter((_, i) => i !== idx),
    }));
    setErrors((prev) => {
      const copy = { ...prev };
      Object.keys(copy).forEach((k) => {
        if (k.startsWith("diseases.")) delete copy[k];
      });
      return copy;
    });
  };

  const uploadPedFile = async (
    key: string,
    docType: GcKycDocType,
    file: File | undefined,
    onDone: (uuid: string, url: string) => void
  ) => {
    if (!file) return;
    try {
      setUploadingKey(key);
      const uploaded = await uploadMutation.mutateAsync({ file, docType });
      if (docType === "ped_rating_sheet" && !isValidUuid(uploaded.uuid || "")) {
        throw new Error(
          "Rating sheet uploaded to S3, but no valid file UUID was returned."
        );
      }
      onDone(uploaded.uuid, uploaded.url);
      toast.success("Report uploaded successfully.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to upload file.");
    } finally {
      setUploadingKey(null);
    }
  };

  const removePedFile = async (
    key: string,
    uuid: string | null | undefined,
    onCleared: () => void
  ) => {
    try {
      setUploadingKey(key);
      if (uuid) {
        await deleteMutation.mutateAsync(uuid);
      }
      onCleared();
      toast.success("File removed.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to remove file.");
    } finally {
      setUploadingKey(null);
    }
  };

  const handleRatingOptionChange = (option: GcRatingSheetOption) => {
    if (option === "none") {
      setDraft((prev) => ({
        ...prev,
        ratingSheetOption: "none",
        ratingSheetFile_uuid: null,
        ratingSheetFile_url: null,
        exclusionReason: null,
        exclusionTenure: null,
        premium_loading: null,
      }));
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy.ratingSheetFile;
        delete copy.exclusionReason;
        delete copy.exclusionTenure;
        delete copy.premium_loading;
        return copy;
      });
      return;
    }

    setDraft((prev) => ({ ...prev, ratingSheetOption: "upload" }));
  };

  const handleSave = () => {
    if (uploadingKey) {
      toast.error("Please wait for the file upload to complete.");
      return;
    }

    const cleaned: GcPedDetails = {
      ...draft,
      diseases: draft.diseases
        .filter(
          (d, idx) =>
            idx === 0 ||
            d.disease_name.trim() ||
            d.ped_tenure.trim() ||
            d.disease_file ||
            d.disease_url
        )
        .map((d) => ({
          ...d,
          disease_name: d.disease_name.trim().toUpperCase(),
          ped_tenure: d.ped_tenure.trim(),
        })),
      exclusionReason:
        draft.ratingSheetOption === "upload" && draft.exclusionReason
          ? draft.exclusionReason.trim().toUpperCase()
          : null,
      exclusionTenure:
        draft.ratingSheetOption === "upload" ? draft.exclusionTenure : null,
      premium_loading:
        draft.ratingSheetOption === "upload" && draft.premium_loading
          ? draft.premium_loading.trim()
          : null,
      ratingSheetFile_uuid:
        draft.ratingSheetOption === "upload" ? draft.ratingSheetFile_uuid : null,
      ratingSheetFile_url:
        draft.ratingSheetOption === "upload" ? draft.ratingSheetFile_url : null,
    };

    const validationErrors = validateGcPedDetails(cleaned);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      toast.error("Please complete all required PED details.");
      return;
    }

    onSave(cleaned);
    onOpenChange(false);
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="w-[calc(100vw-1rem)] sm:w-full max-w-3xl max-h-[92dvh] flex flex-col gap-0 p-0 overflow-hidden [&>button:last-child]:top-3.5 [&>button:last-child]:right-3.5 [&>button:last-child]:rounded-lg [&>button:last-child]:p-1.5 [&>button:last-child]:text-white/90 [&>button:last-child]:hover:bg-white/15 [&>button:last-child]:hover:text-white">
          <DialogHeader className="shrink-0 bg-gradient-to-r from-[#A32937] to-[#C83E4D] px-4 py-3.5 sm:px-6 sm:py-4 pr-12 sm:pr-14 text-white">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <span className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg bg-white/15 text-white">
                <Stethoscope className="h-4 w-4 sm:h-5 sm:w-5" />
              </span>
              <div className="min-w-0 text-left">
                <DialogTitle className="text-sm sm:text-base font-bold text-white tracking-wide">
                  PED DETAILS
                </DialogTitle>
                <DialogDescription className="text-[11px] sm:text-xs text-white/85 truncate">
                  Pre-Existing Disease &amp; Rating Sheet details for{" "}
                  <span className="font-semibold text-white">{memberName}</span>
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5 space-y-4 sm:space-y-5">
            {/* A. Diseases Section */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                  Pre-Existing Diseases
                </h3>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddDisease}
                  className="h-8 gap-1 text-xs border-[#C83E4D]/35 text-[#C83E4D] hover:bg-[#FDF2F4]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add More Disease
                </Button>
              </div>

              <div className="space-y-3">
                {draft.diseases.map((disease, idx) => (
                  <div
                    key={disease.id}
                    className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-3.5 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[var(--text-primary)]">
                        Disease #{idx + 1}
                      </span>
                      {idx > 0 && (
                        <button
                          type="button"
                          onClick={() => void handleRemoveDisease(idx)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--error)] hover:underline cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div className="sm:col-span-4">
                        <FormFieldLabel required>
                          PED Disease Name
                        </FormFieldLabel>
                        <Input
                          value={disease.disease_name}
                          onChange={(e) =>
                            updateDiseaseRow(
                              idx,
                              { disease_name: e.target.value.toUpperCase() },
                              `diseases.${idx}.disease_name`
                            )
                          }
                          placeholder="E.G. DIABETES"
                          error={errors[`diseases.${idx}.disease_name`]}
                        />
                        <FormFieldError
                          message={errors[`diseases.${idx}.disease_name`]}
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <FormFieldLabel required={false}>
                          Tenure (Yrs)
                        </FormFieldLabel>
                        <Input
                          inputMode="numeric"
                          maxLength={2}
                          value={disease.ped_tenure}
                          onChange={(e) =>
                            updateDiseaseRow(
                              idx,
                              {
                                ped_tenure: e.target.value
                                  .replace(/\D/g, "")
                                  .slice(0, 2),
                              },
                              `diseases.${idx}.ped_tenure`
                            )
                          }
                          placeholder="e.g. 3"
                          error={errors[`diseases.${idx}.ped_tenure`]}
                        />
                        <FormFieldError
                          message={errors[`diseases.${idx}.ped_tenure`]}
                        />
                      </div>

                      <div className="sm:col-span-6">
                        <GcFileUploadField
                          label="Attach Disease Report"
                          required
                          placeholder="Upload report..."
                          defaultFileName="Uploaded report"
                          fileUrl={disease.disease_url}
                          fileUuid={disease.disease_file}
                          isBusy={uploadingKey === `disease-${idx}`}
                          error={errors[`diseases.${idx}.disease_file`]}
                          onSelectFile={(file) =>
                            void uploadPedFile(
                              `disease-${idx}`,
                              "ped_disease_report",
                              file,
                              (uuid, url) =>
                                updateDiseaseRow(
                                  idx,
                                  { disease_file: uuid, disease_url: url },
                                  `diseases.${idx}.disease_file`
                                )
                            )
                          }
                          onRemoveFile={() =>
                            void removePedFile(
                              `disease-${idx}`,
                              disease.disease_file,
                              () =>
                                updateDiseaseRow(idx, {
                                  disease_file: "",
                                  disease_url: "",
                                })
                            )
                          }
                          onPreview={(url, title) =>
                            setPreviewFile({ url, title })
                          }
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* B. Rating Sheet Exclusion Section */}
            <div className="space-y-3 pt-4 border-t border-[var(--border)]">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                Rating Sheet Exclusion
              </h3>

              <div
                role="radiogroup"
                aria-label="Rating Sheet Option"
                className="grid grid-cols-1 sm:grid-cols-2 gap-3"
              >
                {(
                  [
                    { value: "upload", label: "Upload Rating Sheet" },
                    { value: "none", label: "Don't Have Rating Sheet ?" },
                  ] as const
                ).map((opt) => {
                  const selected = draft.ratingSheetOption === opt.value;
                  return (
                    <label
                      key={opt.value}
                      className={cn(
                        "flex h-11 items-center gap-2.5 rounded-lg border px-3.5 text-xs font-semibold cursor-pointer transition-all select-none",
                        selected
                          ? "border-[#C83E4D] bg-[#FDF2F4] text-[#C83E4D] dark:border-rose-500/70 dark:bg-rose-950/35 dark:text-rose-300"
                          : "border-[var(--input-border)] bg-[var(--surface)] text-[var(--text-primary)] hover:border-[#C83E4D]/50"
                      )}
                    >
                      <input
                        type="radio"
                        name="gc_rating_sheet_option"
                        value={opt.value}
                        checked={selected}
                        onChange={() => handleRatingOptionChange(opt.value)}
                        className="h-3.5 w-3.5 accent-[#C83E4D]"
                      />
                      <span>{opt.label}</span>
                    </label>
                  );
                })}
              </div>

              {draft.ratingSheetOption === "upload" ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-[var(--border)] bg-[var(--background)] p-4">
                  <div>
                    <GcFileUploadField
                      label="Rating Sheet File Upload"
                      required
                      placeholder="Upload rating sheet..."
                      defaultFileName="Uploaded rating sheet"
                      fileUrl={draft.ratingSheetFile_url || ""}
                      fileUuid={draft.ratingSheetFile_uuid || ""}
                      isBusy={uploadingKey === "rating-sheet"}
                      error={errors.ratingSheetFile}
                      onSelectFile={(file) =>
                        void uploadPedFile(
                          "rating-sheet",
                          "ped_rating_sheet",
                          file,
                          (uuid, url) => {
                            setDraft((prev) => ({
                              ...prev,
                              ratingSheetFile_uuid: uuid,
                              ratingSheetFile_url: url,
                            }));
                            clearError("ratingSheetFile");
                          }
                        )
                      }
                      onRemoveFile={() =>
                        void removePedFile(
                          "rating-sheet",
                          draft.ratingSheetFile_uuid,
                          () =>
                            setDraft((prev) => ({
                              ...prev,
                              ratingSheetFile_uuid: null,
                              ratingSheetFile_url: null,
                            }))
                        )
                      }
                      onPreview={(url, title) =>
                        setPreviewFile({ url, title })
                      }
                    />
                  </div>

                  <div>
                    <FormFieldLabel required>Reason for exclusion</FormFieldLabel>
                    <Input
                      value={draft.exclusionReason || ""}
                      onChange={(e) => {
                        setDraft((prev) => ({
                          ...prev,
                          exclusionReason: e.target.value.toUpperCase(),
                        }));
                        clearError("exclusionReason");
                      }}
                      placeholder="EXCLUSION REASON"
                      error={errors.exclusionReason}
                    />
                    <FormFieldError message={errors.exclusionReason} />
                  </div>

                  <div>
                    <FormFieldLabel required>Exclusion Tenure</FormFieldLabel>
                    <AppSelect
                      options={EXCLUSION_TENURE_OPTIONS}
                      value={draft.exclusionTenure || ""}
                      onChange={(val) => {
                        setDraft((prev) => ({
                          ...prev,
                          exclusionTenure: val as Exclude<
                            GcExclusionTenure,
                            ""
                          >,
                        }));
                        clearError("exclusionTenure");
                      }}
                      placeholder="Select Exclusion Tenure"
                      searchable={false}
                      error={Boolean(errors.exclusionTenure)}
                    />
                    <FormFieldError message={errors.exclusionTenure} />
                  </div>

                  <div>
                    <FormFieldLabel required>Loading %</FormFieldLabel>
                    <Input
                      inputMode="decimal"
                      value={draft.premium_loading || ""}
                      onChange={(e) => {
                        const clean = e.target.value.replace(/[^\d.]/g, "");
                        setDraft((prev) => ({
                          ...prev,
                          premium_loading: clean,
                        }));
                        clearError("premium_loading");
                      }}
                      placeholder="e.g. 15"
                      error={errors.premium_loading}
                    />
                    <FormFieldError message={errors.premium_loading} />
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-2.5 rounded-xl border border-[#C83E4D]/30 bg-[#FDF2F4] p-3.5 text-xs text-[#9F2432] dark:border-rose-800/60 dark:bg-rose-950/35 dark:text-rose-300">
                  <Info className="h-4 w-4 shrink-0 mt-0.5" />
                  <p>
                    An email will be sent to the underwriter for this policy
                    since a rating sheet is not available.
                  </p>
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="shrink-0 border-t border-[var(--border)] bg-[var(--surface)] px-4 py-3 sm:px-6 sm:py-3.5 sm:space-x-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={Boolean(uploadingKey)}
              onClick={handleSave}
              className="bg-[#C83E4D] text-white hover:bg-[#A32937]"
            >
              Save PED Details
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* File Preview Modal */}
      <GcFilePreviewDialog
        preview={previewFile}
        onClose={() => setPreviewFile(null)}
      />
    </>
  );
}
