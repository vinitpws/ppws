import type {
  CommissionFormValues,
  FixPercentageRow,
  RangePercentageRow,
  YearSplitValues,
} from "@/types/commission";

export const TWO_DECIMAL_PERCENT_REGEX = /^\d+(\.\d{1,2})?$/;

export const COMMISSION_POLICY_TYPES = [
  { label: "NEW", value: "NEW" },
  { label: "RENEW", value: "RENEW" },
  { label: "ROLLOVER", value: "ROLLOVER" },
  { label: "ENDORSEMENT", value: "ENDORSEMENT" },
  { label: "PORTABILITY", value: "PORTABILITY" },
] as const;

export const COMMISSION_RANGE_TYPES = [
  { label: "Premium", value: "PREMIUM" },
  { label: "Sum Insured", value: "SUM_INSURED" },
] as const;

export function isGeneraliCompanyName(companyName?: string): boolean {
  const upper = (companyName || "").toUpperCase();
  return upper.includes("GC") || upper.includes("GENERALI") || upper.includes("FUTURE");
}

export function getRequiredSplitYearCount(companyName?: string): 3 | 5 {
  return isGeneraliCompanyName(companyName) ? 3 : 5;
}

export function validatePercentageValue(
  raw: string,
  label = "Percentage"
): string | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return `${label} is required.`;
  }
  if (!TWO_DECIMAL_PERCENT_REGEX.test(trimmed)) {
    return `${label} must be a valid number with up to 2 decimal places.`;
  }
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < 0 || num > 100) {
    return `${label} must be between 0 and 100.`;
  }
  return null;
}

export interface CommissionFormErrors {
  company_id?: string;
  product_category_id?: string;
  product_id?: string;
  policy_type?: string;
  fix_rows: Record<
    string,
    Partial<Record<keyof FixPercentageRow, string>>
  >;
  range_rows: Record<
    string,
    Partial<Record<keyof RangePercentageRow, string>>
  >;
  year_split: Partial<Record<keyof YearSplitValues, string>>;
  max_age?: string;
  age_band_percentage?: string;
}

export function validateCommissionForm(
  values: CommissionFormValues,
  companyName?: string
): { isValid: boolean; errors: CommissionFormErrors } {
  const errors: CommissionFormErrors = {
    fix_rows: {},
    range_rows: {},
    year_split: {},
  };

  if (!values.company_id.trim()) {
    errors.company_id = "Company selection is required.";
  }
  if (!values.product_category_id.trim()) {
    errors.product_category_id = "Product category selection is required.";
  }
  if (!values.product_id.trim()) {
    errors.product_id = "Product selection is required.";
  }
  if (!values.policy_type) {
    errors.policy_type = "Policy type is required.";
  }

  if (values.percentage_type === "fix") {
    for (const row of values.fix_rows) {
      const rowErr: Partial<Record<keyof FixPercentageRow, string>> = {};
      const pctErr = validatePercentageValue(row.percentage, "Percentage");
      if (pctErr) rowErr.percentage = pctErr;

      if (!row.start_date.trim()) {
        rowErr.start_date = "Start date is required.";
      }
      if (row.end_date.trim() && row.start_date.trim()) {
        if (row.end_date.trim() < row.start_date.trim()) {
          rowErr.end_date = "End date must be on or after start date.";
        }
      }
      if (Object.keys(rowErr).length > 0) {
        errors.fix_rows[row.local_id] = rowErr;
      }
    }
  } else {
    for (const row of values.range_rows) {
      const rowErr: Partial<Record<keyof RangePercentageRow, string>> = {};
      if (!row.range_type) {
        rowErr.range_type = "Range type is required.";
      }

      const fromStr = row.range_from.trim();
      const toStr = row.range_to.trim();
      const fromNum = Number(fromStr);
      const toNum = Number(toStr);

      if (!fromStr || !Number.isFinite(fromNum) || fromNum < 0) {
        rowErr.range_from = "Range from must be >= 0.";
      }
      if (!toStr || !Number.isFinite(toNum)) {
        rowErr.range_to = "Range to is required.";
      } else if (Number.isFinite(fromNum) && toNum <= fromNum) {
        rowErr.range_to = "Range to must be greater than Range from.";
      }

      const pctErr = validatePercentageValue(row.range_percentage, "Percentage");
      if (pctErr) rowErr.range_percentage = pctErr;

      if (!row.start_date.trim()) {
        rowErr.start_date = "Start date is required.";
      }
      if (row.end_date.trim() && row.start_date.trim()) {
        if (row.end_date.trim() < row.start_date.trim()) {
          rowErr.end_date = "End date must be on or after start date.";
        }
      }
      if (Object.keys(rowErr).length > 0) {
        errors.range_rows[row.local_id] = rowErr;
      }
    }
  }

  if (values.is_split_commission) {
    const yearCount = getRequiredSplitYearCount(companyName);
    const keys: (keyof YearSplitValues)[] = [
      "first_year",
      "second_year",
      "third_year",
      ...(yearCount === 5
        ? (["fourth_year", "fifth_year"] as (keyof YearSplitValues)[])
        : []),
    ];

    keys.forEach((key, idx) => {
      const err = validatePercentageValue(
        values.year_split[key],
        `Year ${idx + 1} split`
      );
      if (err) errors.year_split[key] = err;
    });
  }

  if (values.age_criteria) {
    const maxAgeStr = values.max_age.trim();
    const maxAgeNum = Number(maxAgeStr);
    if (
      !maxAgeStr ||
      !/^\d+$/.test(maxAgeStr) ||
      maxAgeNum < 1 ||
      maxAgeNum > 120
    ) {
      errors.max_age = "Max age must be an integer between 1 and 120.";
    }
    const bandErr = validatePercentageValue(
      values.age_band_percentage,
      "Age band percentage"
    );
    if (bandErr) {
      errors.age_band_percentage = bandErr;
    }
  }

  const isValid =
    !errors.company_id &&
    !errors.product_category_id &&
    !errors.product_id &&
    !errors.policy_type &&
    Object.keys(errors.fix_rows).length === 0 &&
    Object.keys(errors.range_rows).length === 0 &&
    Object.keys(errors.year_split).length === 0 &&
    !errors.max_age &&
    !errors.age_band_percentage;

  return { isValid, errors };
}
