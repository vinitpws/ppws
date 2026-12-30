import type { AppSelectOption } from "@/components/ui/app-select";

export type FibeInsurerCode = "BAJAJ" | "GC";

export interface FibeMemberOption {
  id: string;
  uuid?: string;
  name: string;
  relation: string;
  dob: string;
  mobile: string;
  nomineeName: string;
  nomineeMobile: string;
  monthlyIncome: string;
}

export interface FibePaymentFormValues {
  applicantType: "Self" | "Other";
  selectedMemberId: string;
  name: string;
  mobile: string;
  nomineeName: string;
  nomineeMobile: string;
  employmentType: "salaried" | "Self-EMPLOYED" | "businessman" | "housewife";
  monthlyIncome: string;
  consentChecked: boolean;
}

export type FibePaymentFieldErrors = Partial<
  Record<keyof FibePaymentFormValues, string>
>;

export interface FibeReceiptSummary {
  fibeEsStatus: string;
  fibeOrderStatus: string;
  isDisbursed: boolean;
  statusBadge: "DISBURSED" | "Disbursement Pending";
  premiumAmount: number | string;
  emiAmount: string;
  emiTenure: string;
  downpaymentAmount: string;
  loanId: string;
  transactionId: string;
  orderId: string;
  customerRefId: string;
  approvedOn: string;
  riskManager: string;
}

export const FIBE_EMPLOYMENT_OPTIONS: AppSelectOption[] = [
  { label: "Salaried", value: "salaried" },
  { label: "Self Employed", value: "Self-EMPLOYED" },
  { label: "Businessman", value: "businessman" },
  { label: "Housewife", value: "housewife" },
];

export function validateFibePaymentDetails(
  values: FibePaymentFormValues
): FibePaymentFieldErrors {
  const errors: FibePaymentFieldErrors = {};

  if (values.applicantType === "Other" && !values.selectedMemberId.trim()) {
    errors.selectedMemberId = "Please select a member";
  }

  if (!values.name.trim()) {
    errors.name = "Name is required";
  }

  const cleanMobile = values.mobile.replace(/\D/g, "");
  if (!cleanMobile) {
    errors.mobile = "Mobile No. is required";
  } else if (cleanMobile.length !== 10) {
    errors.mobile = "Mobile No. must be 10 digits";
  }

  if (!values.nomineeName.trim()) {
    errors.nomineeName = "Nominee Name is required";
  }

  const cleanNomineeMobile = values.nomineeMobile.replace(/\D/g, "");
  if (!cleanNomineeMobile) {
    errors.nomineeMobile = "Nominee Mobile is required";
  } else if (cleanNomineeMobile.length !== 10) {
    errors.nomineeMobile = "Nominee Mobile must be 10 digits";
  }

  if (!values.employmentType) {
    errors.employmentType = "Employment Type is required";
  }

  if (
    values.employmentType === "salaried" &&
    values.monthlyIncome.trim() !== ""
  ) {
    const incomeNum = Number(values.monthlyIncome);
    if (!Number.isFinite(incomeNum) || incomeNum < 15000) {
      errors.monthlyIncome = "Monthly income must be at least ₹15,000";
    }
  }

  return errors;
}

export function extractFibePaymentUrl(raw: any): string {
  const root = raw?.data ?? raw ?? {};
  const d = Array.isArray(root) ? root[0] || {} : root;
  return String(
    d?.fibe_url ||
      d?.payment_url ||
      d?.paymentLink ||
      d?.redirect_url ||
      d?.url ||
      d?.data?.fibe_url ||
      d?.data?.payment_url ||
      d?.data?.url ||
      ""
  ).trim();
}

export function formatFibeDateParts(
  parts?: { day?: string; month?: string; year?: string } | string
): string {
  if (!parts) return "";
  if (typeof parts === "string") return parts.trim();
  const dd = String(parts.day || "").trim();
  const mm = String(parts.month || "").trim();
  const yyyy = String(parts.year || "").trim();
  if (!dd || !mm || !yyyy) return "";
  return `${dd.padStart(2, "0")}-${mm.padStart(2, "0")}-${yyyy}`;
}

export function extractFibeReceiptSummary(
  sources: Array<Record<string, any> | null | undefined>,
  defaults?: {
    premiumAmount?: number | string;
    riskManager?: string;
    approvedOn?: string;
  }
): FibeReceiptSummary {
  const pick = (...keys: string[]): string => {
    for (const src of sources) {
      if (!src || typeof src !== "object") continue;
      for (const k of keys) {
        const val = src[k];
        if (val !== undefined && val !== null) {
          const str = String(val).trim();
          if (str && str !== "—" && str !== "-") return str;
        }
      }
    }
    return "";
  };

  const fibeEsStatus = pick(
    "fibe_esStatus",
    "fibe_es_status",
    "es_status",
    "esStatus",
    "ES_status"
  ).toUpperCase();
  const fibeOrderStatus = pick(
    "fibe_order_status",
    "order_status",
    "loan_status"
  ).toUpperCase();

  const isDisbursed =
    fibeEsStatus === "ES_DISBURSED" || fibeOrderStatus === "DISBURSED";

  return {
    fibeEsStatus,
    fibeOrderStatus,
    isDisbursed,
    statusBadge: isDisbursed ? "DISBURSED" : "Disbursement Pending",
    premiumAmount:
      pick(
        "premium_amount",
        "total_payable_premium",
        "payment_amount",
        "basic_premium",
        "amount"
      ) ||
      defaults?.premiumAmount ||
      0,
    emiAmount: pick("fibe_emi_amount", "emi_amount"),
    emiTenure: pick("fibe_emi_tenure", "emi_tenure"),
    downpaymentAmount: pick("fibe_downpayment_amount", "downpayment_amount"),
    loanId: pick("fibe_loan_id", "loan_id"),
    transactionId: pick(
      "fibe_transaction_id",
      "transaction_id",
      "payment_transaction_id",
      "txnid"
    ),
    orderId: pick(
      "fibe_order_id",
      "fibe_application_no",
      "order_id",
      "application_no"
    ),
    customerRefId: pick("fibe_customer_refid", "customer_ref_id", "customer_refid"),
    approvedOn:
      pick("approved_on", "payment_date", "paid_at", "updated_at") ||
      defaults?.approvedOn ||
      "",
    riskManager:
      pick("risk_manager_name", "risk_manager", "rm_name") ||
      defaults?.riskManager ||
      "",
  };
}
