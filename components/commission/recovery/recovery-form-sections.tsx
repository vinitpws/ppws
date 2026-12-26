"use client";

import React from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { DatePicker } from "@/components/ui/date-picker";
import { AppSelect, type AppSelectOption } from "@/components/ui/app-select";
import {
  FormFieldError,
  FormFieldLabel,
  FormSectionCard,
} from "@/components/ui/form-primitives";
import {
  MAX_EMI_RECORDS,
  RECOVERY_EMPLOYEE_TYPES,
  validateBeforeAddingTdsRow,
  type RecoveryFormErrors,
} from "@/components/commission/recovery/recovery-validation";
import { commissionAmountToWords } from "@/lib/utils/commission-amount-words";
import { addDaysYmd } from "@/lib/utils/commission-status";
import { sanitizeDecimal, sanitizeDigits } from "@/lib/regex";
import type {
  LoanStatus,
  RecoveryEmployeeType,
  RecoveryFormValues,
  RecoveryType,
} from "@/types/commission";
import {
  BadgePercent,
  CalendarCheck,
  Plus,
  Trash2,
  UserCog,
  Wallet,
} from "lucide-react";

const RECOVERY_TYPE_OPTIONS: AppSelectOption[] = [
  { label: "Loan", value: "loan" },
  { label: "TDS", value: "tds" },
  { label: "Advance", value: "advance" },
];

const LOAN_STATUS_OPTIONS: AppSelectOption[] = [
  { label: "ACTIVE", value: "ACTIVE" },
  { label: "PAID", value: "PAID" },
];

interface RecoveryPrimarySectionProps {
  values: RecoveryFormValues;
  errors: RecoveryFormErrors;
  partyOptions: AppSelectOption[];
  isLoadingParties: boolean;
  isEdit: boolean;
  onEmployeeTypeChange: (empType: RecoveryEmployeeType) => void;
  onPartyChange: (partyId: string) => void;
  onRecoveryTypeChange: (type: RecoveryType) => void;
  onRemarksChange: (remarks: string) => void;
}

export function RecoveryPrimarySection({
  values,
  errors,
  partyOptions,
  isLoadingParties,
  isEdit,
  onEmployeeTypeChange,
  onPartyChange,
  onRecoveryTypeChange,
  onRemarksChange,
}: RecoveryPrimarySectionProps) {
  const isPayable = values.commission_type === "payable";

  return (
    <FormSectionCard
      title="Party & Recovery Configuration"
      description="Select the recovery category and target employee or insurance company."
      icon={UserCog}
      brandTone="blue"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {isPayable && (
          <div>
            <FormFieldLabel htmlFor="rec-emp-type">Employee Type</FormFieldLabel>
            <AppSelect
              id="rec-emp-type"
              searchable={false}
              options={RECOVERY_EMPLOYEE_TYPES.map((t) => ({
                label: t.label,
                value: t.value,
              }))}
              value={values.employee_type}
              onChange={(val) =>
                onEmployeeTypeChange(val as RecoveryEmployeeType)
              }
              placeholder="Select employee type"
              error={Boolean(errors.employee_type)}
            />
            <FormFieldError message={errors.employee_type} />
          </div>
        )}

        <div>
          <FormFieldLabel htmlFor="rec-party">
            {isPayable ? "Employee / Advisor Name" : "Insurance Company"}
          </FormFieldLabel>
          <AppSelect
            id="rec-party"
            options={partyOptions}
            value={values.party_id}
            onChange={onPartyChange}
            isLoading={isLoadingParties}
            disabled={isPayable && !values.employee_type}
            placeholder={
              isPayable
                ? values.employee_type
                  ? "Select employee"
                  : "Select employee type first"
                : "Select company"
            }
            searchPlaceholder={
              isPayable ? "Search employee..." : "Search company..."
            }
            error={Boolean(errors.party_id)}
          />
          <FormFieldError message={errors.party_id} />
        </div>

        <div>
          <FormFieldLabel htmlFor="rec-type">Recovery Type</FormFieldLabel>
          <AppSelect
            id="rec-type"
            searchable={false}
            disabled={isEdit}
            options={RECOVERY_TYPE_OPTIONS}
            value={values.recovery_type}
            onChange={(val) => onRecoveryTypeChange(val as RecoveryType)}
            placeholder="Select recovery type"
          />
        </div>

        <div className={isPayable ? "" : "md:col-span-2"}>
          <FormFieldLabel htmlFor="rec-remarks" required={false}>
            Remarks
          </FormFieldLabel>
          <Input
            id="rec-remarks"
            value={values.remarks}
            onChange={(e) => onRemarksChange(e.target.value)}
            placeholder="Optional notes or reference..."
          />
        </div>
      </div>
    </FormSectionCard>
  );
}

interface LoanRecoverySectionProps {
  values: RecoveryFormValues;
  errors: RecoveryFormErrors;
  onFieldChange: (
    field:
      | "loan_amount"
      | "emi_tenure"
      | "paid_emis"
      | "loan_date"
      | "loan_status",
    value: string
  ) => void;
  onToggleEmiRecords: (checked: boolean) => void;
  onAddEmiRecord: () => void;
  onRemoveEmiRecord: (localId: string) => void;
  onUpdateEmiRecord: (
    localId: string,
    field: "emi_installment" | "paid_emi_date",
    value: string
  ) => void;
}

export function LoanRecoverySection({
  values,
  errors,
  onFieldChange,
  onToggleEmiRecords,
  onAddEmiRecord,
  onRemoveEmiRecord,
  onUpdateEmiRecord,
}: LoanRecoverySectionProps) {
  const words = commissionAmountToWords(values.loan_amount);
  const maxAllowed = Math.min(
    MAX_EMI_RECORDS,
    Math.max(0, Math.floor(Number(values.emi_tenure || 0))) || MAX_EMI_RECORDS
  );
  const canAddEmi = values.emi_record.length < maxAllowed;

  return (
    <FormSectionCard
      title="Loan & EMI Amortization Details"
      description="Monthly EMI, remaining EMIs, and maturity date calculate automatically."
      icon={Wallet}
      brandTone="teal"
    >
      <div className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="lg:col-span-2">
            <FormFieldLabel htmlFor="loan-amount">Loan Amount (₹)</FormFieldLabel>
            <Input
              id="loan-amount"
              type="text"
              inputMode="decimal"
              value={values.loan_amount}
              onChange={(e) =>
                onFieldChange("loan_amount", sanitizeDecimal(e.target.value))
              }
              placeholder="e.g. 50000"
              error={errors.loan_amount}
            />
            {words && (
              <p className="mt-1 text-[11px] font-medium text-[var(--teal-dark)]">
                {words}
              </p>
            )}
            <FormFieldError message={errors.loan_amount} />
          </div>

          <div>
            <FormFieldLabel htmlFor="loan-tenure">
              EMI Tenure (Months)
            </FormFieldLabel>
            <Input
              id="loan-tenure"
              type="text"
              inputMode="numeric"
              value={values.emi_tenure}
              onChange={(e) =>
                onFieldChange("emi_tenure", sanitizeDigits(e.target.value))
              }
              placeholder="e.g. 12"
              error={errors.emi_tenure}
            />
            <FormFieldError message={errors.emi_tenure} />
          </div>

          <div>
            <FormFieldLabel htmlFor="loan-emi" required={false}>
              Monthly EMI Amount (₹)
            </FormFieldLabel>
            <Input
              id="loan-emi"
              readOnly
              value={values.emi_amount ? `₹ ${values.emi_amount}` : "—"}
              className="bg-[var(--background)] font-semibold text-[var(--primary)] cursor-default"
            />
          </div>

          <div>
            <FormFieldLabel htmlFor="loan-paid-emis">Paid EMIs</FormFieldLabel>
            <Input
              id="loan-paid-emis"
              type="text"
              inputMode="numeric"
              value={values.paid_emis}
              onChange={(e) =>
                onFieldChange("paid_emis", sanitizeDigits(e.target.value))
              }
              placeholder="0"
              error={errors.paid_emis}
            />
            <FormFieldError message={errors.paid_emis} />
          </div>

          <div>
            <FormFieldLabel htmlFor="loan-rem-emis" required={false}>
              Remaining EMIs
            </FormFieldLabel>
            <Input
              id="loan-rem-emis"
              readOnly
              value={values.remaining_emis || "0"}
              className="bg-[var(--background)] font-semibold cursor-default"
            />
          </div>

          <div>
            <FormFieldLabel htmlFor="loan-date">Loan Date</FormFieldLabel>
            <DatePicker
              id="loan-date"
              value={values.loan_date}
              onChange={(val) => onFieldChange("loan_date", val)}
              error={Boolean(errors.loan_date)}
            />
            <FormFieldError message={errors.loan_date} />
          </div>

          <div>
            <FormFieldLabel htmlFor="loan-end-date" required={false}>
              Maturity / End Date
            </FormFieldLabel>
            <DatePicker
              id="loan-end-date"
              value={values.end_date}
              disabled
              onChange={() => undefined}
            />
          </div>

          <div>
            <FormFieldLabel htmlFor="loan-status">Loan Status</FormFieldLabel>
            <AppSelect
              id="loan-status"
              searchable={false}
              options={LOAN_STATUS_OPTIONS}
              value={values.loan_status}
              onChange={(val) =>
                onFieldChange("loan_status", val as LoanStatus)
              }
              error={Boolean(errors.loan_status)}
            />
            <FormFieldError message={errors.loan_status} />
          </div>
        </div>

        {/* Dynamic EMI Paid Records */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--background)]/60 p-4 space-y-3">
          <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
            <Checkbox
              checked={values.show_emi_records}
              onCheckedChange={(checked) => onToggleEmiRecords(checked === true)}
            />
            <div>
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                Track Paid EMI Installment Dates
              </p>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Record paid EMI installment numbers and settlement dates (up to{" "}
                {maxAllowed} rows).
              </p>
            </div>
          </label>

          {values.show_emi_records && (
            <div className="space-y-3 pt-2 border-t border-[var(--border-light)]">
              <FormFieldError message={errors.emi_record_general} />

              {values.emi_record.map((rec, idx) => {
                const rowErr = errors.emi_records[rec.local_id] || {};
                return (
                  <div
                    key={rec.local_id}
                    className="grid grid-cols-1 sm:grid-cols-[140px_1fr_auto] gap-3 items-start rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3"
                  >
                    <div>
                      <FormFieldLabel htmlFor={`emi-no-${rec.local_id}`}>
                        Installment #
                      </FormFieldLabel>
                      <Input
                        id={`emi-no-${rec.local_id}`}
                        type="text"
                        inputMode="numeric"
                        value={rec.emi_installment}
                        onChange={(e) =>
                          onUpdateEmiRecord(
                            rec.local_id,
                            "emi_installment",
                            sanitizeDigits(e.target.value)
                          )
                        }
                        error={rowErr.emi_installment}
                      />
                      <FormFieldError message={rowErr.emi_installment} />
                    </div>

                    <div>
                      <FormFieldLabel htmlFor={`emi-date-${rec.local_id}`}>
                        Paid Date (EMI #{idx + 1})
                      </FormFieldLabel>
                      <DatePicker
                        id={`emi-date-${rec.local_id}`}
                        value={rec.paid_emi_date}
                        onChange={(val) =>
                          onUpdateEmiRecord(rec.local_id, "paid_emi_date", val)
                        }
                        error={Boolean(rowErr.paid_emi_date)}
                      />
                      <FormFieldError message={rowErr.paid_emi_date} />
                    </div>

                    <div className="sm:pt-6">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => onRemoveEmiRecord(rec.local_id)}
                        className="h-9 text-[var(--error)] hover:bg-rose-50 dark:hover:bg-rose-950/30"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!canAddEmi}
                onClick={onAddEmiRecord}
                className="gap-1.5 border-dashed border-[var(--teal)] text-[var(--teal-dark)]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Paid EMI Record
              </Button>
            </div>
          )}
        </div>
      </div>
    </FormSectionCard>
  );
}

interface TdsRecoverySectionProps {
  values: RecoveryFormValues;
  errors: RecoveryFormErrors;
  onAddSlab: () => void;
  onRemoveSlab: (localId: string) => void;
  onUpdateSlab: (
    localId: string,
    field: "tds_percentage" | "start_date" | "end_date",
    value: string
  ) => void;
}

export function TdsRecoverySection({
  values,
  errors,
  onAddSlab,
  onRemoveSlab,
  onUpdateSlab,
}: TdsRecoverySectionProps) {
  const addBlockReason = validateBeforeAddingTdsRow(values.tds_slabs);

  return (
    <FormSectionCard
      title="TDS Rate Slabs & History"
      description="Maintain sequential TDS deduction percentages with non-overlapping effective dates."
      icon={BadgePercent}
      brandTone="teal"
    >
      <div className="space-y-3">
        {values.tds_slabs.map((slab, idx) => {
          const rowErr = errors.tds_slabs[slab.local_id] || {};
          const prevEnd = idx > 0 ? values.tds_slabs[idx - 1].end_date : "";
          const minStartDate = prevEnd ? addDaysYmd(prevEnd, 1) : undefined;
          const isPriorRow = idx < values.tds_slabs.length - 1;

          return (
            <div
              key={slab.local_id}
              className="rounded-xl border border-[var(--border)] bg-[var(--background)]/60 p-3.5"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                  TDS Slab #{idx + 1}
                </span>
                {values.tds_slabs.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => onRemoveSlab(slab.local_id)}
                    className="h-7 px-2 text-xs text-[var(--error)] hover:bg-rose-50 dark:hover:bg-rose-950/30"
                  >
                    <Trash2 className="h-3.5 w-3.5 mr-1" />
                    Remove
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                <div>
                  <FormFieldLabel htmlFor={`tds-pct-${slab.local_id}`}>
                    TDS Percentage (%)
                  </FormFieldLabel>
                  <Input
                    id={`tds-pct-${slab.local_id}`}
                    type="text"
                    inputMode="decimal"
                    value={slab.tds_percentage}
                    onChange={(e) =>
                      onUpdateSlab(
                        slab.local_id,
                        "tds_percentage",
                        sanitizeDecimal(e.target.value)
                      )
                    }
                    placeholder="e.g. 5 or 10"
                    error={rowErr.tds_percentage}
                  />
                  <FormFieldError message={rowErr.tds_percentage} />
                </div>

                <div>
                  <FormFieldLabel htmlFor={`tds-start-${slab.local_id}`}>
                    Start Date
                  </FormFieldLabel>
                  <DatePicker
                    id={`tds-start-${slab.local_id}`}
                    value={slab.start_date}
                    minDate={minStartDate}
                    onChange={(val) =>
                      onUpdateSlab(slab.local_id, "start_date", val)
                    }
                    error={Boolean(rowErr.start_date)}
                  />
                  <FormFieldError message={rowErr.start_date} />
                </div>

                <div>
                  <FormFieldLabel
                    htmlFor={`tds-end-${slab.local_id}`}
                    required={isPriorRow}
                  >
                    End Date {isPriorRow ? "" : "(Optional)"}
                  </FormFieldLabel>
                  <DatePicker
                    id={`tds-end-${slab.local_id}`}
                    value={slab.end_date}
                    minDate={slab.start_date || undefined}
                    onChange={(val) =>
                      onUpdateSlab(slab.local_id, "end_date", val)
                    }
                    error={Boolean(rowErr.end_date)}
                  />
                  <FormFieldError message={rowErr.end_date} />
                </div>
              </div>
            </div>
          );
        })}

        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={Boolean(addBlockReason)}
            onClick={onAddSlab}
            className="gap-1.5 border-dashed border-[var(--teal)] text-[var(--teal-dark)] self-start"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Other TDS
          </Button>
          {addBlockReason && (
            <span className="text-[11px] text-[var(--text-secondary)]">
              Set current slab % and End Date to enable adding the next TDS slab.
            </span>
          )}
        </div>
      </div>
    </FormSectionCard>
  );
}

interface AdvanceRecoverySectionProps {
  values: RecoveryFormValues;
  errors: RecoveryFormErrors;
  onFieldChange: (field: "advance_amount" | "advance_date", val: string) => void;
}

export function AdvanceRecoverySection({
  values,
  errors,
  onFieldChange,
}: AdvanceRecoverySectionProps) {
  const words = commissionAmountToWords(values.advance_amount);

  return (
    <FormSectionCard
      title="Advance Payment Recovery"
      description="Enter advance disbursement amount and effective settlement date."
      icon={CalendarCheck}
      brandTone="teal"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <FormFieldLabel htmlFor="adv-amount">Advance Amount (₹)</FormFieldLabel>
          <Input
            id="adv-amount"
            type="text"
            inputMode="decimal"
            value={values.advance_amount}
            onChange={(e) =>
              onFieldChange("advance_amount", sanitizeDecimal(e.target.value))
            }
            placeholder="e.g. 25000"
            error={errors.advance_amount}
          />
          {words && (
            <p className="mt-1 text-[11px] font-medium text-[var(--teal-dark)]">
              {words}
            </p>
          )}
          <FormFieldError message={errors.advance_amount} />
        </div>

        <div>
          <FormFieldLabel htmlFor="adv-date">Advance Date</FormFieldLabel>
          <DatePicker
            id="adv-date"
            value={values.advance_date}
            onChange={(val) => onFieldChange("advance_date", val)}
            error={Boolean(errors.advance_date)}
          />
          <FormFieldError message={errors.advance_date} />
        </div>
      </div>
    </FormSectionCard>
  );
}
