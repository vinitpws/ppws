import type { CommissionRecordStatus } from "@/types/commission";

/**
 * Formats a Date into local YYYY-MM-DD without UTC timezone shift.
 */
export function formatLocalYmd(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Returns today's date in local YYYY-MM-DD format.
 */
export function todayYmd(): string {
  return formatLocalYmd(new Date());
}

/**
 * Safely parses YYYY-MM-DD into a local Date (noon to avoid DST drift), or returns null.
 */
export function parseYmdSafe(value?: string | null): Date | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value).trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const d = new Date(year, month - 1, day, 12, 0, 0, 0);
  if (
    d.getFullYear() !== year ||
    d.getMonth() !== month - 1 ||
    d.getDate() !== day
  ) {
    return null;
  }
  return d;
}

/**
 * Normalizes any ISO or YYYY-MM-DD string to YYYY-MM-DD safely.
 */
export function normalizeToYmd(value?: string | null): string {
  if (!value) return "";
  const str = String(value).trim();
  const direct = /^(\d{4}-\d{2}-\d{2})/.exec(str);
  if (direct) return direct[1];
  const d = new Date(str);
  if (Number.isNaN(d.getTime())) return "";
  return formatLocalYmd(d);
}

/**
 * Adds months to a YYYY-MM-DD date string safely while clamping month-end days.
 */
export function addMonthsYmd(startYmd: string, months: number): string {
  const parsed = parseYmdSafe(startYmd);
  if (!parsed || !Number.isFinite(months)) return "";
  const targetDay = parsed.getDate();
  const moved = new Date(
    parsed.getFullYear(),
    parsed.getMonth() + Math.trunc(months),
    1,
    12,
    0,
    0,
    0
  );
  const lastDayOfTargetMonth = new Date(
    moved.getFullYear(),
    moved.getMonth() + 1,
    0,
    12,
    0,
    0,
    0
  ).getDate();
  moved.setDate(Math.min(targetDay, lastDayOfTargetMonth));
  return formatLocalYmd(moved);
}

/**
 * Adds days to a YYYY-MM-DD date string safely.
 */
export function addDaysYmd(startYmd: string, days: number): string {
  const parsed = parseYmdSafe(startYmd);
  if (!parsed || !Number.isFinite(days)) return "";
  const moved = new Date(parsed);
  moved.setDate(moved.getDate() + Math.trunc(days));
  return formatLocalYmd(moved);
}

/**
 * Formats YYYY-MM-DD into a human-friendly Indian display date (e.g. 22 Dec 2026).
 */
export function formatDisplayDate(value?: string | null): string {
  if (!value) return "—";
  const parsed = parseYmdSafe(value) ?? new Date(String(value));
  if (!parsed || Number.isNaN(parsed.getTime())) return String(value);
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

/**
 * Formats INR values cleanly in en-IN locale.
 */
export function formatInrCurrency(value: number | string | undefined | null): string {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n)) return "₹0";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: n % 1 === 0 ? 0 : 2,
  }).format(n);
}

/**
 * Resolves ACTIVE / DEACTIVE status by reading explicit API status/is_active first,
 * then falling back to checking whether any fix/range slab has no end_date or end_date >= today.
 */
export function resolveCommissionStatus(raw: any): CommissionRecordStatus {
  const rawStatus = String(raw?.status ?? "").trim().toUpperCase();
  if (rawStatus === "DEACTIVE" || rawStatus === "INACTIVE" || rawStatus === "0") {
    return "DEACTIVE";
  }
  if (rawStatus === "ACTIVE" || rawStatus === "1") {
    return "ACTIVE";
  }

  if (typeof raw?.is_active === "boolean") {
    return raw.is_active ? "ACTIVE" : "DEACTIVE";
  }
  if (raw?.is_active === 0 || raw?.is_active === "0" || raw?.is_active === "false") {
    return "DEACTIVE";
  }
  if (raw?.is_active === 1 || raw?.is_active === "1" || raw?.is_active === "true") {
    return "ACTIVE";
  }

  const today = todayYmd();
  const candidates: any[] = [
    ...(Array.isArray(raw?.fix_ranges) ? raw.fix_ranges : []),
    ...(Array.isArray(raw?.fix_percentage_range) ? raw.fix_percentage_range : []),
    ...(Array.isArray(raw?.range_wise_percentage) ? raw.range_wise_percentage : []),
    ...(Array.isArray(raw?.ranges) ? raw.ranges : []),
  ];

  if (candidates.length > 0) {
    const hasOngoing = candidates.some((entry) => {
      const end = normalizeToYmd(entry?.end_date);
      return !end || end >= today;
    });
    return hasOngoing ? "ACTIVE" : "DEACTIVE";
  }

  return "ACTIVE";
}

/**
 * Resolves both API shapes (`is_age_criteria`/`age_percentage` and `age_criteria`/`age_band_percentage`).
 */
export function resolveCommissionAgeCriteria(raw: any): {
  enabled: boolean;
  maxAge: string;
  ageBandPercentage: string;
} {
  const enabled = Boolean(
    raw?.age_criteria ??
      raw?.is_age_criteria ??
      (Number(raw?.max_age) > 0 &&
        (raw?.age_band_percentage !== undefined || raw?.age_percentage !== undefined))
  );
  const maxAgeRaw = raw?.max_age ?? raw?.age_limit ?? "";
  const pctRaw =
    raw?.age_band_percentage ?? raw?.age_percentage ?? raw?.age_band ?? "";

  return {
    enabled,
    maxAge:
      maxAgeRaw !== undefined && maxAgeRaw !== null && String(maxAgeRaw).trim() !== ""
        ? String(maxAgeRaw).trim()
        : "",
    ageBandPercentage:
      pctRaw !== undefined && pctRaw !== null && String(pctRaw).trim() !== ""
        ? String(pctRaw).trim()
        : "",
  };
}

/**
 * Returns ConfirmDialog props for toggling ACTIVE / DEACTIVE status cleanly.
 */
export function getStatusToggleDialogProps(
  entityName: string,
  currentStatus: CommissionRecordStatus
) {
  const nextStatus: CommissionRecordStatus =
    currentStatus === "ACTIVE" ? "DEACTIVE" : "ACTIVE";
  const isDeactivating = nextStatus === "DEACTIVE";

  return {
    nextStatus,
    title: isDeactivating
      ? `Deactivate ${entityName}`
      : `Activate ${entityName}`,
    description: isDeactivating
      ? `Are you sure you want to deactivate this ${entityName.toLowerCase()} record? You can reactivate it anytime.`
      : `Are you sure you want to activate this ${entityName.toLowerCase()} record again?`,
    confirmText: isDeactivating ? "Yes, Deactivate" : "Yes, Activate",
    cancelText: "No, Cancel",
    variant: (isDeactivating ? "danger" : "info") as "danger" | "info",
  };
}
