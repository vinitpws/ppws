import type { AppSelectOption } from "@/components/ui/app-select";
import type { BajajFullPaymentFrequency } from "@/types/full-quotation";

export const RELATION_OPTIONS: AppSelectOption[] = [
  { label: "Self", value: "SELF" },
  { label: "Spouse", value: "SPOUSE" },
  { label: "Son", value: "SON" },
  { label: "Daughter", value: "DAUGHTER" },
  { label: "Father", value: "FATHER" },
  { label: "Mother", value: "MOTHER" },
  { label: "Brother", value: "BROTHER" },
  { label: "Sister", value: "SISTER" },
  { label: "Father-in-Law", value: "FATHER_IN_LAW" },
  { label: "Mother-in-Law", value: "MOTHER_IN_LAW" },
  { label: "Grandson", value: "GRAND-SON" },
  { label: "Granddaughter", value: "GRAND-DAUGHTER" },
  { label: "Uncle", value: "UNCLE" },
  { label: "Aunt", value: "AUNT" },
];

export const MARITAL_STATUS_OPTIONS: AppSelectOption[] = [
  { label: "Single", value: "S" },
  { label: "Married", value: "M" },
  { label: "Divorced", value: "D" },
  { label: "Widowed", value: "W" },
];

export const GENDER_OPTIONS: AppSelectOption[] = [
  { label: "Male", value: "M" },
  { label: "Female", value: "F" },
];

export const DURATION_OPTIONS: AppSelectOption[] = [
  { label: "1 Year", value: "1" },
  { label: "2 Years", value: "2" },
  { label: "3 Years", value: "3" },
];

export const PLAN_9_DURATION_OPTIONS: AppSelectOption[] = [
  { label: "1 Year", value: "1" },
  { label: "2 Years", value: "2" },
  { label: "3 Years", value: "3" },
  { label: "4 Years", value: "4" },
  { label: "5 Years", value: "5" },
];

export const PAYMENT_FREQUENCY_OPTIONS: Array<{
  label: string;
  value: BajajFullPaymentFrequency;
  badge?: string;
}> = [
  { label: "One-time (Full)", value: "FULL", badge: "Standard" },
  { label: "Yearly", value: "YEARLY" },
  { label: "Half-Yearly", value: "HALF_YEARLY" },
  { label: "Quarterly", value: "QUARTERLY" },
  { label: "Monthly", value: "MONTHLY" },
];

export const PED_WAITING_PERIOD_OPTIONS: AppSelectOption[] = [
  { label: "12 Months", value: "12" },
  { label: "24 Months", value: "24" },
  { label: "36 Months", value: "36" },
  { label: "48 Months", value: "48" },
];

export const PRE_HOSPITALIZATION_OPTIONS: AppSelectOption[] = [
  { label: "30 Days", value: "30" },
  { label: "60 Days", value: "60" },
  { label: "90 Days", value: "90" },
];

export const POST_HOSPITALIZATION_OPTIONS: AppSelectOption[] = [
  { label: "60 Days", value: "60" },
  { label: "90 Days", value: "90" },
  { label: "120 Days", value: "120" },
  { label: "180 Days", value: "180" },
];

export const SPECIFIC_DISEASE_WAITING_OPTIONS: AppSelectOption[] = [
  { label: "12 Months", value: "12" },
  { label: "24 Months", value: "24" },
  { label: "36 Months", value: "36" },
];

export const VOLUNTARY_CO_PAY_OPTIONS: AppSelectOption[] = [
  { label: "Not Applicable (0%)", value: "" },
  { label: "10% Co-Pay", value: "10%" },
  { label: "20% Co-Pay", value: "20%" },
  { label: "30% Co-Pay", value: "30%" },
];

export const VOLUNTARY_AGGREGATE_DEDUCTIBLE_OPTIONS: AppSelectOption[] = [
  { label: "Not Applicable", value: "0" },
  { label: "₹10,000", value: "10000" },
  { label: "₹25,000", value: "25000" },
  { label: "₹50,000", value: "50000" },
  { label: "₹1,00,000", value: "100000" },
  { label: "₹2,00,000", value: "200000" },
  { label: "₹3,00,000", value: "300000" },
];

export const SUPER_CUMULATIVE_BONUS_OPTIONS: AppSelectOption[] = [
  { label: "Not Applicable", value: "Not Applicable" },
  { label: "50% per year up to 100%", value: "50%" },
  { label: "100% per year up to 200%", value: "100%" },
  { label: "Up to 500%", value: "500%" },
];

export const CUMULATIVE_BONUS_OPTIONS: AppSelectOption[] = [
  { label: "Not Applicable", value: "Not Applicable" },
  { label: "20% per year up to 100%", value: "20%" },
  { label: "50% per year up to 100%", value: "50%" },
  { label: "100% per year up to 200%", value: "100%" },
];

export const YES_NO_OPTIONS: AppSelectOption[] = [
  { label: "No", value: "No" },
  { label: "Yes", value: "Yes" },
];

export const GLOBAL_COVER_OPTIONS: AppSelectOption[] = [
  { label: "Not Selected", value: "" },
  { label: "India + Worldwide (Excluding US/Canada)", value: "1000000" },
  { label: "Worldwide (Including US/Canada)", value: "2500000" },
  { label: "Global Comprehensive (₹50L)", value: "5000000" },
];

export const AIR_AMBULANCE_COVER_OPTIONS: AppSelectOption[] = [
  { label: "₹1,00,000", value: "100000" },
  { label: "₹2,50,000", value: "250000" },
  { label: "₹5,00,000", value: "500000" },
  { label: "₹10,00,000", value: "1000000" },
];

export const EXTERNAL_MEDICAL_AID_OPTIONS: AppSelectOption[] = [
  { label: "₹1,00,000", value: "100000" },
  { label: "₹2,00,000", value: "200000" },
  { label: "₹5,00,000", value: "500000" },
];

export const DEFAULT_FORCED_RIDERS = [
  "addon25",
  "addon35",
  "consumablesPlus",
  "costOfPrescribedExternalMedicalAid1",
  "healthLimitless",
  "addon24",
] as const;

export const MEDICAL_CONDITION_ITEMS = [
  { key: "asthma", label: "Asthma" },
  { key: "cholesterol", label: "Cholesterol" },
  { key: "hypertension", label: "Hypertension" },
  { key: "diabetes", label: "Diabetes" },
  { key: "obesity", label: "Obesity" },
  { key: "hypothyroidism", label: "Hypothyroidism" },
] as const;

export const ZONE_BADGE: Record<
  "1" | "2" | "3",
  {
    label: string;
    short: string;
    badgeClass: string;
  }
> = {
  "1": {
    label: "Zone A (1)",
    short: "Zone A",
    badgeClass:
      "border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300",
  },
  "2": {
    label: "Zone B (2)",
    short: "Zone B",
    badgeClass:
      "border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300",
  },
  "3": {
    label: "Zone C (3)",
    short: "Zone C",
    badgeClass:
      "border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300",
  },
};

export const BAJAJ_FULL_LIMITS = {
  MAX_MEMBERS: 6,
  MAX_CHILDREN: 4,
  CHILD_MIN_DAYS: 91,
  CHILD_MAX_AGE: 30,
  ADULT_MIN_AGE: 18,
  ADULT_MAX_AGE: 99,
  INSTA_SHIELD_MAX_AGE: 55,
} as const;

export const BAJAJ_PRODUCT_CODES = {
  FAMILY: "8457",
  INDIVIDUAL: "8456",
} as const;
