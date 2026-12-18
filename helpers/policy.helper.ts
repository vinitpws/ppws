import { formatCurrency } from "@/lib/formatters/currency";
import { downloadCsvFile, openPrintReportWindow } from "@/lib/utils/export";
import type { TagBadgeTone } from "@/components/ui/data-table/table-primitives";
import type { PolicyItem, PolicyStatusFilter } from "@/types/policy";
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
 * Formats INR premium or sum insured safely.
 */
export function formatPolicyAmount(
  value?: string | number | null,
  fallback = "—"
): string {
  if (value === null || value === undefined || value === "") return fallback;
  const cleaned = String(value).replace(/[₹,\s]/g, "").trim();
  const num = Number(cleaned);
  if (!isNaN(num) && num > 0) {
    return formatCurrency(num, "INR", "en-IN", fallback).replace(/\.00$/, "");
  }
  return String(value).trim() || fallback;
}

/**
 * Maps a raw policy stage/status string to a TagBadge tone and display label.
 */
export function getPolicyStageBadge(rawStatus?: string): {
  label: string;
  tone: TagBadgeTone;
  normalized: PolicyStatusFilter | "OTHER";
} {
  const upper = String(rawStatus || "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "_");

  if (
    upper === "ISSUED" ||
    upper === "COMPLETED" ||
    upper === "APPROVED" ||
    upper === "POLICY_ISSUED" ||
    upper === "ACTIVE"
  ) {
    return { label: "Issued", tone: "success", normalized: "ISSUED" };
  }

  if (
    upper === "SUBMITTED" ||
    upper === "PAYMENT_PENDING" ||
    upper === "UNDERWRITING" ||
    upper === "UNDER_PROCESS" ||
    upper === "PROPOSAL_SUBMITTED"
  ) {
    return { label: "Submitted", tone: "blue", normalized: "SUBMITTED" };
  }

  if (
    upper === "IN_PROCESS" ||
    upper === "IN_PROGRESS" ||
    upper === "PENDING" ||
    upper === "DRAFT"
  ) {
    return { label: "In Process", tone: "warning", normalized: "IN_PROCESS" };
  }

  if (
    upper === "LOST" ||
    upper === "CANCELLED" ||
    upper === "REJECTED" ||
    upper === "DECLINED" ||
    upper === "EXPIRED"
  ) {
    return {
      label: upper === "CANCELLED" ? "Cancelled" : upper === "REJECTED" ? "Rejected" : "Lost",
      tone: "error",
      normalized: "LOST",
    };
  }

  return {
    label: rawStatus?.trim() || "In Process",
    tone: "neutral",
    normalized: "OTHER",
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
 * Exports policy records to an Excel-compatible CSV file.
 */
export function exportPoliciesToExcel(items: PolicyItem[]) {
  downloadCsvFile(
    `policies-${new Date().toISOString().slice(0, 10)}.csv`,
    [
      "Policy / Code #",
      "Policy Number",
      "Date",
      "Customer Name",
      "Mobile",
      "Email",
      "Insurer",
      "Product",
      "Sum Insured",
      "Total Premium",
      "Duration",
      "Risk Manager",
      "Stage",
      "Status",
    ],
    items.map((r) => [
      r.unique_code || "—",
      r.policy_number || "—",
      formatPolicyDateEnIn(r.created_at),
      r.full_name,
      r.mobile,
      r.email || "—",
      r.company_name || (r.is_bajaj ? "BAJAJ" : "GENERALI"),
      r.product_name || "N/A",
      r.sum_insured || "—",
      r.total_premium || "—",
      r.duration || "—",
      r.rm_name || r.created_by || "—",
      getPolicyStageBadge(r.current_status).label,
      r.status,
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
      "#",
      "Code / Policy #",
      "Date",
      "Customer",
      "Mobile",
      "Insurer",
      "Product",
      "Sum Insured",
      "Premium",
      "RM",
      "Stage",
      "Status",
    ],
    bodyRowsHtml: items
      .map(
        (r, idx) => `
        <tr>
          <td>${idx + 1}</td>
          <td><strong>${r.policy_number || r.unique_code || "—"}</strong></td>
          <td>${formatPolicyDateEnIn(r.created_at)}</td>
          <td>${r.full_name}</td>
          <td>${r.mobile}</td>
          <td>${r.company_short_name || r.company_name || "—"}</td>
          <td>${r.product_name || "N/A"}</td>
          <td>${formatPolicyAmount(r.sum_insured)}</td>
          <td>${formatPolicyAmount(r.total_premium)}</td>
          <td>${r.rm_name || r.created_by || "—"}</td>
          <td>${getPolicyStageBadge(r.current_status).label}</td>
          <td>${r.status}</td>
        </tr>`
      )
      .join(""),
    hasRows: items.length > 0,
  });
}
