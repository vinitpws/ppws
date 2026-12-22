import type {
  EmiPaidRecord,
  LoanEmiScheduleItem,
  RecoveryFormValues,
  TdsSlabRow,
} from "@/types/commission";
import { validatePercentageValue } from "@/components/commission/master/commission-validation";
import { addMonthsYmd, todayYmd } from "@/lib/utils/commission-status";

export const RECOVERY_EMPLOYEE_TYPES = [
  { label: "Employee", value: "EMPLOYEE" },
  { label: "Risk Manager", value: "RISK_MANAGER" },
  { label: "Sales Manager", value: "SALES_MANAGER" },
  { label: "Leader", value: "LEADER" },
] as const;

export const MAX_EMI_RECORDS = 50;

export interface RecoveryFormErrors {
  employee_type?: string;
  party_id?: string;
  // Loan
  loan_amount?: string;
  emi_tenure?: string;
  paid_emis?: string;
  loan_date?: string;
  loan_status?: string;
  emi_record_general?: string;
  emi_records: Record<
    string,
    Partial<Record<keyof EmiPaidRecord, string>>
  >;
  // TDS
  tds_slabs: Record<
    string,
    Partial<Record<keyof TdsSlabRow, string>>
  >;
  // Advance
  advance_amount?: string;
  advance_date?: string;
}

export function validateEmiRecords(
  records: EmiPaidRecord[],
  emiTenure: number
): {
  generalError?: string;
  rowErrors: Record<string, Partial<Record<keyof EmiPaidRecord, string>>>;
} {
  const rowErrors: Record<string, Partial<Record<keyof EmiPaidRecord, string>>> = {};
  let generalError: string | undefined;

  if (records.length > MAX_EMI_RECORDS) {
    generalError = `Maximum ${MAX_EMI_RECORDS} EMI paid records are allowed.`;
  } else if (emiTenure > 0 && records.length > emiTenure) {
    generalError = `EMI records cannot exceed EMI tenure (${emiTenure} months).`;
  }

  const seenInstallments = new Set<number>();

  for (const row of records) {
    const rowErr: Partial<Record<keyof EmiPaidRecord, string>> = {};
    const instNum = Number(row.emi_installment);
    if (
      !row.emi_installment.trim() ||
      !/^\d+$/.test(row.emi_installment.trim()) ||
      instNum < 1
    ) {
      rowErr.emi_installment = "Valid installment # required.";
    } else if (emiTenure > 0 && instNum > emiTenure) {
      rowErr.emi_installment = `Installment # cannot exceed ${emiTenure}.`;
    } else if (seenInstallments.has(instNum)) {
      rowErr.emi_installment = `Duplicate installment #${instNum}.`;
    } else {
      seenInstallments.add(instNum);
    }

    if (!row.paid_emi_date.trim()) {
      rowErr.paid_emi_date = "Paid EMI date is required.";
    }

    if (Object.keys(rowErr).length > 0) {
      rowErrors[row.local_id] = rowErr;
    }
  }

  return { generalError, rowErrors };
}

export function validateBeforeAddingTdsRow(slabs: TdsSlabRow[]): string | null {
  if (slabs.length === 0) return null;
  const last = slabs[slabs.length - 1];
  const pctErr = validatePercentageValue(last.tds_percentage, "TDS percentage");
  if (pctErr) return pctErr;
  if (!last.start_date.trim()) {
    return "Please enter a start date for the current TDS slab before adding another.";
  }
  if (!last.end_date.trim()) {
    return "Please set an end date on the current TDS slab before adding a new slab.";
  }
  if (last.end_date.trim() < last.start_date.trim()) {
    return "End date must be on or after start date on the current TDS slab.";
  }
  return null;
}

export function validateRecoveryForm(
  values: RecoveryFormValues
): { isValid: boolean; errors: RecoveryFormErrors } {
  const errors: RecoveryFormErrors = {
    emi_records: {},
    tds_slabs: {},
  };

  if (values.commission_type === "payable" && !values.employee_type) {
    errors.employee_type = "Employee type is required.";
  }

  if (!values.party_id.trim()) {
    errors.party_id =
      values.commission_type === "receivable"
        ? "Company selection is required"
        : "Employee name is required";
  }

  if (values.recovery_type === "loan") {
    const loanAmount = Number(values.loan_amount);
    if (!values.loan_amount.trim() || !Number.isFinite(loanAmount) || loanAmount <= 0) {
      errors.loan_amount = "Loan amount must be greater than 0.";
    }

    const tenureStr = values.emi_tenure.trim();
    const tenureNum = Number(tenureStr);
    if (!tenureStr || !/^\d+$/.test(tenureStr) || tenureNum < 1) {
      errors.emi_tenure = "EMI tenure must be a whole integer of at least 1 month.";
    }

    const paidStr = values.paid_emis.trim() || "0";
    const paidNum = Number(paidStr);
    if (!/^\d+$/.test(paidStr) || paidNum < 0) {
      errors.paid_emis = "Paid EMIs must be a whole integer >= 0.";
    } else if (/^\d+$/.test(tenureStr) && paidNum > tenureNum) {
      errors.paid_emis = `Paid EMIs cannot exceed EMI tenure (${tenureNum}).`;
    }

    if (!values.loan_date.trim()) {
      errors.loan_date = "Loan date is required.";
    }
    if (!values.loan_status) {
      errors.loan_status = "Loan status is required.";
    }

    if (values.show_emi_records && values.emi_record.length > 0) {
      const emiRes = validateEmiRecords(
        values.emi_record,
        Number.isFinite(tenureNum) && tenureNum >= 1 ? tenureNum : 0
      );
      if (emiRes.generalError) errors.emi_record_general = emiRes.generalError;
      errors.emi_records = emiRes.rowErrors;
    }
  } else if (values.recovery_type === "tds") {
    values.tds_slabs.forEach((slab, idx) => {
      const rowErr: Partial<Record<keyof TdsSlabRow, string>> = {};
      const pctErr = validatePercentageValue(slab.tds_percentage, "TDS %");
      if (pctErr) rowErr.tds_percentage = pctErr;

      if (!slab.start_date.trim()) {
        rowErr.start_date = "Start date is required.";
      }

      const isPriorSlab = idx < values.tds_slabs.length - 1;
      if (isPriorSlab && !slab.end_date.trim()) {
        rowErr.end_date = "End date is required on previous TDS slabs.";
      }

      if (slab.start_date.trim() && slab.end_date.trim()) {
        if (slab.end_date.trim() < slab.start_date.trim()) {
          rowErr.end_date = "End date must be on or after start date.";
        }
      }

      if (idx > 0) {
        const prevEnd = values.tds_slabs[idx - 1].end_date.trim();
        if (prevEnd && slab.start_date.trim() && slab.start_date.trim() <= prevEnd) {
          rowErr.start_date = `Start date must be after previous slab end date (${prevEnd}).`;
        }
      }

      if (Object.keys(rowErr).length > 0) {
        errors.tds_slabs[slab.local_id] = rowErr;
      }
    });
  } else if (values.recovery_type === "advance") {
    const advNum = Number(values.advance_amount);
    if (!values.advance_amount.trim() || !Number.isFinite(advNum) || advNum <= 0) {
      errors.advance_amount = "Advance amount must be greater than 0.";
    }
    if (!values.advance_date.trim()) {
      errors.advance_date = "Advance date is required.";
    }
  }

  const isValid =
    !errors.employee_type &&
    !errors.party_id &&
    !errors.loan_amount &&
    !errors.emi_tenure &&
    !errors.paid_emis &&
    !errors.loan_date &&
    !errors.loan_status &&
    !errors.emi_record_general &&
    Object.keys(errors.emi_records).length === 0 &&
    Object.keys(errors.tds_slabs).length === 0 &&
    !errors.advance_amount &&
    !errors.advance_date;

  return { isValid, errors };
}

/**
 * Builds a complete month-by-month EMI amortization schedule for Loan detail view.
 * Final installment adjusts rounding remainder so Closing Balance reaches exactly 0.
 */
export function generateLoanEmiSchedule(params: {
  loanAmount: number;
  emiTenure: number;
  paidEmis: number;
  loanDate?: string;
  loanStatus?: string;
  paidDatesMap?: Record<number, string>;
}): {
  schedule: LoanEmiScheduleItem[];
  monthlyEmi: number;
  totalPaidAmount: number;
  totalRemainingAmount: number;
  progressPercent: number;
  nextDueDate: string;
  maturityDate: string;
} {
  const principal = Math.max(0, Number(params.loanAmount) || 0);
  const tenure = Math.max(0, Math.floor(Number(params.emiTenure) || 0));
  const rawPaidCount =
    params.loanStatus === "PAID"
      ? tenure
      : Math.min(tenure, Math.max(0, Math.floor(Number(params.paidEmis) || 0)));

  if (principal <= 0 || tenure <= 0) {
    return {
      schedule: [],
      monthlyEmi: 0,
      totalPaidAmount: 0,
      totalRemainingAmount: principal,
      progressPercent: 0,
      nextDueDate: "—",
      maturityDate: "—",
    };
  }

  const baseDate = params.loanDate?.trim() || todayYmd();
  const baseEmi = Math.round((principal / tenure) * 100) / 100;
  const schedule: LoanEmiScheduleItem[] = [];

  let opening = principal;
  let totalPaidAmount = 0;

  for (let i = 1; i <= tenure; i++) {
    const isLast = i === tenure;
    const emiAmount = isLast
      ? Math.max(0, Math.round(opening * 100) / 100)
      : Math.min(opening, baseEmi);
    const closing = Math.max(0, Math.round((opening - emiAmount) * 100) / 100);
    const scheduledDueDate = addMonthsYmd(baseDate, i) || baseDate;
    const recordedPaidDate = params.paidDatesMap?.[i];

    let status: LoanEmiScheduleItem["status"] = "UPCOMING";
    if (i <= rawPaidCount) {
      status = "PAID";
      totalPaidAmount += emiAmount;
    } else if (i === rawPaidCount + 1) {
      status = "NEXT_DUE";
    }

    schedule.push({
      installment: i,
      openingBalance: Math.round(opening * 100) / 100,
      emiAmount,
      closingBalance: closing,
      dueDate: status === "PAID" && recordedPaidDate ? recordedPaidDate : scheduledDueDate,
      status,
    });

    opening = closing;
  }

  totalPaidAmount = Math.round(totalPaidAmount * 100) / 100;
  const totalRemainingAmount = Math.max(
    0,
    Math.round((principal - totalPaidAmount) * 100) / 100
  );
  const progressPercent = Math.min(
    100,
    Math.round((rawPaidCount / Math.max(1, tenure)) * 100)
  );
  const nextDueItem = schedule.find((row) => row.status === "NEXT_DUE");
  const lastItem = schedule[schedule.length - 1];

  return {
    schedule,
    monthlyEmi: baseEmi,
    totalPaidAmount,
    totalRemainingAmount,
    progressPercent,
    nextDueDate: nextDueItem?.dueDate || (rawPaidCount >= tenure ? "Completed" : "—"),
    maturityDate: lastItem?.dueDate || "—",
  };
}
