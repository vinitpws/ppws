"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { FormLoadingOverlay } from "@/components/ui/form-primitives";
import {
  AdvanceRecoverySection,
  LoanRecoverySection,
  RecoveryPrimarySection,
  TdsRecoverySection,
} from "@/components/commission/recovery/recovery-form-sections";
import {
  MAX_EMI_RECORDS,
  validateBeforeAddingTdsRow,
  validateRecoveryForm,
  type RecoveryFormErrors,
} from "@/components/commission/recovery/recovery-validation";
import { addDaysYmd, addMonthsYmd } from "@/lib/utils/commission-status";
import {
  createEmptyEmiRecord,
  createEmptyTdsSlab,
  mapRecoveryToFormValues,
  serializeRecoveryPayload,
  useCreateRecoveryMutation,
  useRecoveryByIdQuery,
  useRecoveryEmployeeOptionsQuery,
  useUpdateRecoveryMutation,
} from "@/queries/commission/recovery.queries";
import { useCompaniesQuery } from "@/queries/master/company.queries";
import type {
  CommissionTypeLower,
  RecoveryEmployeeType,
  RecoveryFormValues,
  RecoveryType,
} from "@/types/commission";
import { ArrowLeft, Layers, Save } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

function createInitialValues(
  type: CommissionTypeLower = "payable"
): RecoveryFormValues {
  return {
    commission_type: type,
    recovery_type: "loan",
    employee_type: type === "payable" ? "EMPLOYEE" : "",
    party_id: "",
    remarks: "",
    loan_amount: "",
    emi_tenure: "",
    emi_amount: "",
    paid_emis: "0",
    remaining_emis: "0",
    loan_date: "",
    end_date: "",
    loan_status: "ACTIVE",
    show_emi_records: false,
    emi_record: [createEmptyEmiRecord("1")],
    tds_slabs: [createEmptyTdsSlab()],
    advance_amount: "",
    advance_date: "",
  };
}

const EMPTY_ERRORS: RecoveryFormErrors = {
  emi_records: {},
  tds_slabs: {},
};

interface RecoveryFormClientProps {
  mode: "create" | "edit";
  initialType?: CommissionTypeLower;
  recoveryId?: string;
}

export function RecoveryFormClient({
  mode,
  initialType = "payable",
  recoveryId = "",
}: RecoveryFormClientProps) {
  const router = useRouter();
  const isEdit = mode === "edit" && Boolean(recoveryId);

  const [values, setValues] = useState<RecoveryFormValues>(() =>
    createInitialValues(initialType)
  );
  const [errors, setErrors] = useState<RecoveryFormErrors>(EMPTY_ERRORS);
  const [hydratedId, setHydratedId] = useState("");

  const detailQuery = useRecoveryByIdQuery(isEdit ? recoveryId : "");
  const companiesQuery = useCompaniesQuery(
    { page: 1, page_size: 250, status: "ACTIVE" },
    values.commission_type === "receivable"
  );
  const employeesQuery = useRecoveryEmployeeOptionsQuery(
    values.employee_type,
    values.commission_type === "payable" && Boolean(values.employee_type)
  );

  const createMutation = useCreateRecoveryMutation();
  const updateMutation = useUpdateRecoveryMutation();

  useEffect(() => {
    if (!isEdit) {
      setValues(createInitialValues(initialType));
      setErrors(EMPTY_ERRORS);
      setHydratedId("");
    }
  }, [isEdit, initialType]);

  useEffect(() => {
    if (!isEdit || !detailQuery.data) return;
    if (hydratedId === detailQuery.data.uuid) return;
    setValues(mapRecoveryToFormValues(detailQuery.data));
    setErrors(EMPTY_ERRORS);
    setHydratedId(detailQuery.data.uuid);
  }, [isEdit, detailQuery.data, hydratedId]);

  // Auto-calculate EMI amount, remaining EMIs, and maturity end date
  useEffect(() => {
    if (values.recovery_type !== "loan") return;
    const loanNum = Number(values.loan_amount);
    const tenureNum = Math.floor(Number(values.emi_tenure));
    const paidNum = Math.max(0, Math.floor(Number(values.paid_emis || 0)));

    const nextEmi =
      Number.isFinite(loanNum) &&
        loanNum > 0 &&
        Number.isFinite(tenureNum) &&
        tenureNum > 0
        ? (loanNum / tenureNum).toFixed(2)
        : "";
    const nextRemaining =
      Number.isFinite(tenureNum) && tenureNum > 0
        ? String(Math.max(0, tenureNum - paidNum))
        : "0";
    const nextEndDate =
      values.loan_date && Number.isFinite(tenureNum) && tenureNum > 0
        ? addMonthsYmd(values.loan_date, tenureNum)
        : "";

    setValues((prev) => {
      if (
        prev.emi_amount === nextEmi &&
        prev.remaining_emis === nextRemaining &&
        prev.end_date === nextEndDate
      ) {
        return prev;
      }
      return {
        ...prev,
        emi_amount: nextEmi,
        remaining_emis: nextRemaining,
        end_date: nextEndDate,
      };
    });
  }, [
    values.recovery_type,
    values.loan_amount,
    values.emi_tenure,
    values.paid_emis,
    values.loan_date,
  ]);

  const partyOptions = useMemo(() => {
    if (values.commission_type === "receivable") {
      return (companiesQuery.data?.items ?? []).map((c) => ({
        label: c.insurance_company_name,
        value: c.uuid,
      }));
    }
    return employeesQuery.data ?? [];
  }, [
    values.commission_type,
    companiesQuery.data?.items,
    employeesQuery.data,
  ]);

  const isBusy =
    createMutation.isPending ||
    updateMutation.isPending ||
    (isEdit && detailQuery.isLoading);

  const handleCommissionTypeToggle = (nextType: CommissionTypeLower) => {
    if (isEdit || nextType === values.commission_type) return;
    setValues((prev) => ({
      ...prev,
      commission_type: nextType,
      employee_type: nextType === "payable" ? "EMPLOYEE" : "",
      party_id: "",
    }));
    setErrors(EMPTY_ERRORS);
  };

  const handleAddEmiRecord = () => {
    const tenureNum = Math.floor(Number(values.emi_tenure || 0));
    const maxCap =
      tenureNum > 0 ? Math.min(MAX_EMI_RECORDS, tenureNum) : MAX_EMI_RECORDS;
    if (values.emi_record.length >= maxCap) {
      toast.error(`Cannot exceed ${maxCap} EMI paid records.`);
      return;
    }

    const used = new Set(
      values.emi_record.map((r) => Number(r.emi_installment)).filter(Boolean)
    );
    let nextInst = 1;
    while (used.has(nextInst) && nextInst <= MAX_EMI_RECORDS) {
      nextInst += 1;
    }

    setValues((prev) => ({
      ...prev,
      emi_record: [...prev.emi_record, createEmptyEmiRecord(String(nextInst))],
    }));
  };

  const handleAddTdsSlab = () => {
    const blockReason = validateBeforeAddingTdsRow(values.tds_slabs);
    if (blockReason) {
      toast.error(blockReason);
      return;
    }
    const last = values.tds_slabs[values.tds_slabs.length - 1];
    const nextStart = last?.end_date ? addDaysYmd(last.end_date, 1) : "";
    setValues((prev) => ({
      ...prev,
      tds_slabs: [...prev.tds_slabs, createEmptyTdsSlab(nextStart)],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { isValid, errors: nextErrors } = validateRecoveryForm(values);
    setErrors(nextErrors);
    if (!isValid) {
      toast.error("Please fix the highlighted recovery form errors.");
      return;
    }

    const payload = serializeRecoveryPayload(values);
    try {
      if (isEdit) {
        await updateMutation.mutateAsync({ uuid: recoveryId, payload });
        toast.success("Recovery record updated successfully.");
      } else {
        await createMutation.mutateAsync(payload);
        toast.success("Recovery record created successfully.");
      }
      router.push("/commission/recovery");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save recovery record."
      );
    }
  };

  return (
    <div className="relative flex flex-col min-h-full">
      <FormLoadingOverlay
        visible={isEdit && detailQuery.isLoading}
        message="Loading recovery details..."
      />

      <PageHeader
        title={isEdit ? "Edit Recovery Entry" : "Record Commission Recovery"}
        description={
          isEdit
            ? "Update loan EMI schedule, TDS rate history, or advance recovery details."
            : "Create a Loan EMI deduction, TDS slab, or Advance recovery entry."
        }
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Recovery", href: "/commission/recovery" },
          { label: isEdit ? "Edit" : "Create" },
        ]}
        backButton={
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => router.push("/commission/recovery")}
            className="gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to List
          </Button>
        }
      />

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="p-3.5 sm:p-5 2xl:p-6 space-y-5"
      >
        {/* Commission Direction Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 w-full sm:w-auto min-w-0">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] shrink-0">
              Commission Side:
            </span>
            <div className="grid grid-cols-2 sm:inline-flex w-full sm:w-auto items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--background)] p-1">
              {(["payable", "receivable"] as CommissionTypeLower[]).map(
                (tab) => {
                  const active = values.commission_type === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      disabled={isEdit}
                      onClick={() => handleCommissionTypeToggle(tab)}
                      className={cn(
                        "inline-flex flex-wrap items-center justify-center gap-1 sm:gap-1.5 w-full sm:w-auto rounded-lg px-2 py-2 sm:px-3.5 sm:py-1.5 text-[11px] sm:text-xs font-bold uppercase tracking-wider transition-colors text-center",
                        active
                          ? "bg-[var(--teal-dark)] text-white shadow-2xs"
                          : "text-[var(--text-secondary)] hover:bg-[var(--section-teal)] hover:text-[var(--teal-dark)]",
                        isEdit
                          ? "cursor-not-allowed opacity-75"
                          : "cursor-pointer"
                      )}
                    >
                      <Layers className="h-3.5 w-3.5 shrink-0" />
                      <span>{tab}</span>

                    </button>
                  );
                }
              )}
            </div>
          </div>
        </div>

        <RecoveryPrimarySection
          values={values}
          errors={errors}
          partyOptions={partyOptions}
          isLoadingParties={
            values.commission_type === "receivable"
              ? companiesQuery.isLoading
              : employeesQuery.isLoading
          }
          isEdit={isEdit}
          onEmployeeTypeChange={(empType: RecoveryEmployeeType) => {
            setValues((prev) => ({
              ...prev,
              employee_type: empType,
              party_id: "",
            }));
            setErrors((prev) => ({
              ...prev,
              employee_type: undefined,
              party_id: undefined,
            }));
          }}
          onPartyChange={(partyId) => {
            setValues((prev) => ({ ...prev, party_id: partyId }));
            setErrors((prev) => ({ ...prev, party_id: undefined }));
          }}
          onRecoveryTypeChange={(recType: RecoveryType) => {
            setValues((prev) => ({ ...prev, recovery_type: recType }));
            setErrors(EMPTY_ERRORS);
          }}
          onRemarksChange={(remarks) =>
            setValues((prev) => ({ ...prev, remarks }))
          }
        />

        {values.recovery_type === "loan" && (
          <LoanRecoverySection
            values={values}
            errors={errors}
            onFieldChange={(field, val) => {
              setValues((prev) => ({ ...prev, [field]: val }));
              setErrors((prev) => ({ ...prev, [field]: undefined }));
            }}
            onToggleEmiRecords={(checked) =>
              setValues((prev) => ({
                ...prev,
                show_emi_records: checked,
                emi_record:
                  checked && prev.emi_record.length === 0
                    ? [createEmptyEmiRecord("1")]
                    : prev.emi_record,
              }))
            }
            onAddEmiRecord={handleAddEmiRecord}
            onRemoveEmiRecord={(localId) =>
              setValues((prev) => ({
                ...prev,
                emi_record: prev.emi_record.filter(
                  (r) => r.local_id !== localId
                ),
              }))
            }
            onUpdateEmiRecord={(localId, field, val) =>
              setValues((prev) => ({
                ...prev,
                emi_record: prev.emi_record.map((r) =>
                  r.local_id === localId ? { ...r, [field]: val } : r
                ),
              }))
            }
          />
        )}

        {values.recovery_type === "tds" && (
          <TdsRecoverySection
            values={values}
            errors={errors}
            onAddSlab={handleAddTdsSlab}
            onRemoveSlab={(localId) =>
              setValues((prev) => ({
                ...prev,
                tds_slabs: prev.tds_slabs.filter(
                  (s) => s.local_id !== localId
                ),
              }))
            }
            onUpdateSlab={(localId, field, val) =>
              setValues((prev) => ({
                ...prev,
                tds_slabs: prev.tds_slabs.map((s) =>
                  s.local_id === localId ? { ...s, [field]: val } : s
                ),
              }))
            }
          />
        )}

        {values.recovery_type === "advance" && (
          <AdvanceRecoverySection
            values={values}
            errors={errors}
            onFieldChange={(field, val) => {
              setValues((prev) => ({ ...prev, [field]: val }));
              setErrors((prev) => ({ ...prev, [field]: undefined }));
            }}
          />
        )}

        {/* Submit Actions */}
        <div className="sticky bottom-2 z-10 flex flex-row items-center justify-end gap-2.5 sm:gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-xs px-3.5 py-3 sm:px-5 sm:py-3.5 shadow-sm">
          <Button
            type="button"
            variant="secondary"
            onClick={() => router.push("/commission/recovery")}
            disabled={isBusy}
            className="flex-1 sm:flex-none sm:min-w-[130px]"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="teal"
            isLoading={isBusy}
            className="flex-1 sm:flex-none gap-2 sm:min-w-[170px] font-semibold"
          >
            <Save className="h-4 w-4" />
            {isEdit ? "Update Recovery" : "Save Recovery"}
          </Button>
        </div>
      </form>
    </div>
  );
}
