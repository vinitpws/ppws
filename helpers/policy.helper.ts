import { formatCurrency } from "@/lib/formatters/currency";
import { sanitizeNonUuidText } from "@/lib/regex";
import { downloadCsvFile, openPrintReportWindow } from "@/lib/utils/export";
import type { TagBadgeTone } from "@/components/ui/data-table/table-primitives";
import type {
  CompanyStatItem,
  PolicyItem,
  PolicyStatusFilter,
} from "@/types/policy";
import { toast } from "sonner";

/**
 * Formats an ISO/date string into `DD Mon YYYY` (en-IN) with safe fallback.
 */
export function formatPolicyDateEnIn(input?: string): string {
  if (!input) return "—";
  const d = new Date(input);
  if (isNaN(d.getTime())) return input.trim() || "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

/**
 * Formats INR premium or sum insured safely with exact decimals when present.
 */
export function formatPolicyAmount(
  value?: string | number | null,
  fallback = "—"
): string {
  if (value === null || value === undefined || value === "") return fallback;
  const cleaned = String(value).replace(/[₹,\s]/g, "").trim();
  const num = Number(cleaned);
  if (!isNaN(num) && num > 0) {
    return formatCurrency(num, "INR", "en-IN", fallback);
  }
  return String(value).trim() || fallback;
}

/**
 * Formats compact numbers for KPI cards (e.g. 12480 -> "12.5K").
 */
export function formatCompactNumber(value: number): string {
  if (!Number.isFinite(value)) return "0";
  if (Math.abs(value) < 1000) return value.toLocaleString("en-IN");
  return new Intl.NumberFormat("en-IN", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

/**
 * Formats compact Indian currency for KPI REV display (e.g. 1450000 -> "₹14.5L").
 */
export function formatCompactCurrency(value: number): string {
  if (!Number.isFinite(value) || value === 0) return "₹0";
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 10000000) {
    return `${sign}₹${(abs / 10000000).toFixed(2).replace(/\.00$/, "")}Cr`;
  }
  if (abs >= 100000) {
    return `${sign}₹${(abs / 100000).toFixed(2).replace(/\.00$/, "")}L`;
  }
  if (abs >= 1000) {
    return `${sign}₹${(abs / 1000).toFixed(1).replace(/\.0$/, "")}K`;
  }
  return `${sign}₹${abs.toLocaleString("en-IN")}`;
}

/**
 * Formats exact INR currency for hover tooltips.
 */
export function formatExactCurrency(value: number): string {
  if (!Number.isFinite(value)) return "₹0.00";
  return formatCurrency(value, "INR", "en-IN", "₹0.00");
}

/**
 * Resolves the query params passed to `listPolicyapi` for a given `PolicyStatusFilter`.
 */
export function mapStatusFilterToApiParams(statusFilter: PolicyStatusFilter): {
  ipp_type?: string;
  current_status?: string;
  status?: "ACTIVE" | "DEACTIVE";
} {
  switch (statusFilter) {
    case "PENDING":
      return { ipp_type: undefined, current_status: "PENDING", status: "ACTIVE" };
    case "ACTIVE":
      return { ipp_type: "POLICY", current_status: "POLICY", status: "ACTIVE" };
    case "DEACTIVE":
      return { ipp_type: undefined, current_status: undefined, status: "DEACTIVE" };
    case "CANCELLED":
      return { ipp_type: "CANCELLED", current_status: "CANCELLED", status: "ACTIVE" };
    case "ALL":
    default:
      return { ipp_type: undefined, current_status: undefined, status: undefined };
  }
}

/**
 * Returns true if the policy is already terminally cancelled (case-insensitive).
 */
export function isPolicyTerminallyCancelled(policy: PolicyItem): boolean {
  const ippUpper = String(policy.ipp_type || policy.raw?.ipp_type || "")
    .trim()
    .toUpperCase();
  const currentUpper = String(policy.current_status || "")
    .trim()
    .toUpperCase();
  const rawStatusUpper = String(policy.raw?.status ?? policy.status ?? "")
    .trim()
    .toUpperCase();

  return (
    ippUpper === "CANCELLED" ||
    currentUpper === "CANCELLED" ||
    rawStatusUpper === "CANCELLED" ||
    rawStatusUpper === "CANCEL"
  );
}

/**
 * Returns true when Cancel Policy action should be offered in the status dropdown.
 */
export function isPolicyCancelAllowed(policy: PolicyItem): boolean {
  if (isPolicyTerminallyCancelled(policy)) return false;
  const stepNum = Number(policy.step);
  return (
    (Number.isFinite(stepNum) && stepNum >= 9) ||
    Boolean(policy.policy_number?.trim()) ||
    Boolean(policy.can_cancel || policy.raw?.canCancel || policy.raw?.can_cancel)
  );
}

/**
 * Finds the matching `CompanyStatItem` when a specific company filter is selected.
 */
export function findSelectedCompanyStat(
  companyFilter: string,
  companiesStatsList: CompanyStatItem[],
  gcCompanyCard: CompanyStatItem | null,
  bajajCompanyCard: CompanyStatItem | null
): CompanyStatItem | null {
  if (!companyFilter || companyFilter === "PARALLEL" || companyFilter === "ALL") {
    return null;
  }

  const upper = companyFilter.trim().toUpperCase();
  if (upper === "BAJAJ" && bajajCompanyCard) return bajajCompanyCard;
  if (
    (upper === "GENERALI_CENTRAL" || upper === "GENERALI" || upper === "GC") &&
    gcCompanyCard
  ) {
    return gcCompanyCard;
  }

  return (
    companiesStatsList.find((item) => {
      if (item.company_uuid && item.company_uuid === companyFilter) return true;
      if (item.company_type === upper) return true;
      if (item.short_name.toUpperCase() === upper) return true;
      if (item.company_name.toUpperCase() === upper) return true;
      return false;
    }) || null
  );
}

/**
 * Maps a raw policy stage/status string to a TagBadge tone and display label.
 */
export function getPolicyStageBadge(rawStatus?: string): {
  label: string;
  tone: TagBadgeTone;
} {
  const upper = String(rawStatus || "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "_");

  if (
    upper === "POLICY" ||
    upper === "ISSUED" ||
    upper === "COMPLETED" ||
    upper === "APPROVED" ||
    upper === "POLICY_ISSUED" ||
    upper === "ACTIVE"
  ) {
    return { label: "Active", tone: "success" };
  }

  if (
    upper === "SUBMITTED" ||
    upper === "PAYMENT_PENDING" ||
    upper === "UNDERWRITING" ||
    upper === "UNDER_PROCESS" ||
    upper === "PROPOSAL_SUBMITTED"
  ) {
    return { label: "Submitted", tone: "blue" };
  }

  if (
    upper === "PENDING" ||
    upper === "PROPOSAL" ||
    upper === "IN_PROCESS" ||
    upper === "IN_PROGRESS" ||
    upper === "DRAFT"
  ) {
    return { label: "Proposal", tone: "warning" };
  }

  if (
    upper === "CANCELLED" ||
    upper === "CANCEL" ||
    upper === "LOST" ||
    upper === "REJECTED" ||
    upper === "DECLINED" ||
    upper === "EXPIRED"
  ) {
    return {
      label: upper === "REJECTED" ? "Rejected" : "Cancelled",
      tone: "error",
    };
  }

  return {
    label: rawStatus?.trim() || "Proposal",
    tone: "neutral",
  };
}

/**
 * Copies a value to the clipboard and shows toast feedback.
 */
export async function copyPolicyText(
  value: string,
  label = "Value"
): Promise<boolean> {
  const clean = String(value || "").trim();
  if (!clean || clean === "—") {
    toast.error(`No ${label.toLowerCase()} available to copy.`);
    return false;
  }

  try {
    await navigator.clipboard.writeText(clean);
    toast.success(`${label} copied: ${clean}`);
    return true;
  } catch {
    toast.error(`Unable to copy ${label.toLowerCase()}.`);
    return false;
  }
}

/**
 * Returns a clean policy or quotation display code, stripping any raw UUID fallback.
 */
export function getPolicyDisplayCode(
  policy?: Pick<PolicyItem, "policy_number" | "unique_code"> | null
): string {
  if (!policy) return "";
  const policyNo = sanitizeNonUuidText(policy.policy_number);
  if (policyNo) return policyNo;
  return sanitizeNonUuidText(policy.unique_code === "—" ? "" : policy.unique_code);
}

const FIBE_ES_STATUS_KEYS = [
  "fibe_esStatus",
  "fibe_es_status",
  "es_status",
  "esStatus",
  "ES_status",
] as const;

function normalizeGatewayStatusToken(value: unknown): string {
  if (value === null || value === undefined) return "";
  const trimmed = String(value).trim();
  if (
    !trimmed ||
    trimmed === "—" ||
    trimmed === "-" ||
    trimmed.toLowerCase() === "null" ||
    trimmed.toLowerCase() === "undefined"
  ) {
    return "";
  }
  return trimmed.toUpperCase();
}

/**
 * Extracts Fibe eSign / disbursement status across one or more candidate payload objects.
 */
export function extractFibeEsStatus(
  ...sources: Array<Record<string, any> | null | undefined>
): string {
  for (const source of sources) {
    if (!source || typeof source !== "object") continue;
    for (const key of FIBE_ES_STATUS_KEYS) {
      const normalized = normalizeGatewayStatusToken(source[key]);
      if (normalized) return normalized;
    }
  }
  return "";
}

/**
 * Resolves the displayed Payment Gateway Status for Fibe and non-Fibe gateways.
 */
export function resolvePaymentGatewayStatus(
  paymentType?: string | null,
  paymentStatus?: string | null,
  defaultStatus = "SUCCESS",
  esStatus?: string | null
): string {
  const cleanType = normalizeGatewayStatusToken(paymentType);
  const cleanPayStatus = normalizeGatewayStatusToken(paymentStatus);
  const cleanEsStatus = normalizeGatewayStatusToken(esStatus);

  if (cleanType === "FIBE") {
    if (cleanPayStatus === "FAILED" || cleanPayStatus === "CANCELLED") {
      return cleanPayStatus;
    }
    if (cleanEsStatus) {
      return cleanEsStatus === "ES_DISBURSED" || cleanEsStatus === "DISBURSED"
        ? "ES_DISBURSED"
        : cleanEsStatus;
    }
    if (cleanPayStatus === "ES_DISBURSED") {
      return "ES_DISBURSED";
    }
    if (cleanPayStatus === "PENDING") {
      return "PENDING";
    }
    return "DISBURSED";
  }

  return cleanPayStatus || defaultStatus;
}

/**
 * Maps a resolved Payment Gateway Status to amber (`warning`) for pending/negative states or green (`success`) otherwise.
 */
export function getPaymentGatewayStatusTone(
  status?: string | null
): "warning" | "success" {
  const upper = normalizeGatewayStatusToken(status);
  if (!upper) return "warning";
  if (/(PENDING|FAIL|CANCEL|REJECT|EXPIRED|DECLINED)/.test(upper)) {
    return "warning";
  }
  return "success";
}

/**
 * Exports policy records to an Excel-compatible CSV file.
 */
export function exportPoliciesToExcel(items: PolicyItem[]) {
  downloadCsvFile(
    `policies-${new Date().toISOString().slice(0, 10)}.csv`,
    [
      "Policy Number",
      "Policy Holder Name",
      "Product Name",
      "Category",
      "Business Type",
      "Risk Manager",
      "Login Date",
      "Source",
      "Step",
      "Status",
      "Premium",
      "Company",
      "Payment",
    ],
    items.map((r) => [
      getPolicyDisplayCode(r) || "—",
      r.full_name,
      r.product_name || "N/A",
      r.product_category_name || "—",
      r.business_type || "—",
      sanitizeNonUuidText(r.rm_name, "—"),
      formatPolicyDateEnIn(r.login_date),
      r.source || "—",
      r.step ? `${r.step}${r.total_steps ? `/${r.total_steps}` : ""}` : "—",
      r.status,
      r.total_premium || "—",
      r.company_name || "—",
      r.payment_mode || "—",
    ]),
    "Exported policies to Excel CSV."
  );
}

/**
 * Opens a printable PDF report window for the currently visible policies.
 */
export function exportPoliciesToPdf(items: PolicyItem[]) {
  openPrintReportWindow({
    title: "Policy Dashboard - Prime Wealth Care",
    heading: "Prime Wealth Care — Policy Dashboard",
    subtitle: `Generated on ${new Date().toLocaleString("en-IN")} | Policies exported: ${items.length}`,
    headers: [
      "Sr.",
      "Policy Number",
      "Policy Holder Name",
      "Product Name",
      "Category",
      "Business Type",
      "Risk Manager",
      "Login Date",
      "Source",
      "Step",
      "Status",
      "Premium",
      "Company",
      "Payment",
    ],
    bodyRowsHtml: items
      .map(
        (r, idx) => `
        <tr>
          <td>${idx + 1}</td>
          <td><strong>${getPolicyDisplayCode(r) || "—"}</strong></td>
          <td>${r.full_name}</td>
          <td>${r.product_name || "N/A"}</td>
          <td>${r.product_category_name || "—"}</td>
          <td>${r.business_type || "—"}</td>
          <td>${sanitizeNonUuidText(r.rm_name, "—")}</td>
          <td>${formatPolicyDateEnIn(r.login_date)}</td>
          <td>${r.source || "—"}</td>
          <td>${r.step ? `${r.step}${r.total_steps ? `/${r.total_steps}` : ""}` : "—"}</td>
          <td>${r.status}</td>
          <td>${formatPolicyAmount(r.total_premium)}</td>
          <td>${r.company_name || "—"}</td>
          <td>${r.payment_mode || "—"}</td>
        </tr>`
      )
      .join(""),
    hasRows: items.length > 0,
  });
}
