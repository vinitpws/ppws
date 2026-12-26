const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export interface QuoteExpiryResult {
  isExpired: boolean;
  generatedDateLabel: string;
  currentDateLabel: string;
  updatedAtRaw?: string;
}

/**
 * Formats a Date into a deterministic human-readable label like "25 Dec 2026".
 */
export function formatExpiryDateLabel(date: Date): string {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return "—";
  const day = String(date.getDate()).padStart(2, "0");
  const month = SHORT_MONTHS[date.getMonth()];
  const year = date.getFullYear();
  return `${day} ${month} ${year}`;
}

/**
 * Parses a timestamp or date string into a local calendar Date (year, month, day).
 * Returns null when missing or invalid so callers safely treat unknown dates as non-expired.
 */
export function parseLocalCalendarDate(
  raw: string | Date | null | undefined
): Date | null {
  if (!raw) return null;

  if (raw instanceof Date) {
    if (Number.isNaN(raw.getTime())) return null;
    return new Date(raw.getFullYear(), raw.getMonth(), raw.getDate());
  }

  const trimmed = String(raw).trim();
  if (!trimmed) return null;

  // Date-only ISO string: YYYY-MM-DD (avoid UTC midnight timezone drift)
  const isoDateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoDateOnly) {
    const year = Number(isoDateOnly[1]);
    const month = Number(isoDateOnly[2]);
    const day = Number(isoDateOnly[3]);
    const d = new Date(year, month - 1, day);
    if (
      d.getFullYear() === year &&
      d.getMonth() === month - 1 &&
      d.getDate() === day
    ) {
      return d;
    }
    return null;
  }

  // DD-MM-YYYY or DD/MM/YYYY (with optional time suffix)
  const dmyMatch = /^(\d{2})[-\/](\d{2})[-\/](\d{4})(?:\s+.*)?$/.exec(trimmed);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = Number(dmyMatch[2]);
    const year = Number(dmyMatch[3]);
    const d = new Date(year, month - 1, day);
    if (
      d.getFullYear() === year &&
      d.getMonth() === month - 1 &&
      d.getDate() === day
    ) {
      return d;
    }
    return null;
  }

  // Full ISO timestamp or SQL timestamp (YYYY-MM-DD HH:mm:ss)
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
}

/**
 * Safely extracts `updated_at` from root or nested policy/proposal response objects.
 */
export function extractUpdatedAtFromPolicyPayload(
  payload: unknown
): string | undefined {
  if (!payload || typeof payload !== "object") return undefined;
  const obj = payload as Record<string, any>;

  const dataNode = Array.isArray(obj.data) ? obj.data[0] : obj.data;

  const candidates: unknown[] = [
    obj.updated_at,
    dataNode?.updated_at,
    obj.proposal_data?.updated_at,
    dataNode?.proposal_data?.updated_at,
    obj.bajaj_json_policy?.updated_at,
    dataNode?.bajaj_json_policy?.updated_at,
    obj.raw?.updated_at,
    obj.raw?.proposal_data?.updated_at,
    obj.raw?.bajaj_json_policy?.updated_at,
    obj.policy?.updated_at,
    obj.customer?.updated_at,
    obj.quotation?.updated_at,
    obj.Quotation_details?.updated_at,
  ];

  for (const candidate of candidates) {
    if (typeof candidate === "string" && candidate.trim().length > 0) {
      return candidate.trim();
    }
    if (candidate instanceof Date && !Number.isNaN(candidate.getTime())) {
      return candidate.toISOString();
    }
  }

  return undefined;
}

/**
 * Compares local calendar dates (start-of-day) to detect quotes generated before today.
 */
export function checkQuoteExpiry(
  updatedAtRaw?: string | Date | null,
  now: Date = new Date()
): QuoteExpiryResult {
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const currentDateLabel = formatExpiryDateLabel(todayStart);

  const updatedDate = parseLocalCalendarDate(updatedAtRaw);
  if (!updatedDate) {
    return {
      isExpired: false,
      generatedDateLabel: "—",
      currentDateLabel,
      updatedAtRaw:
        typeof updatedAtRaw === "string" ? updatedAtRaw : undefined,
    };
  }

  const isExpired = updatedDate.getTime() < todayStart.getTime();
  return {
    isExpired,
    generatedDateLabel: formatExpiryDateLabel(updatedDate),
    currentDateLabel,
    updatedAtRaw:
      updatedAtRaw instanceof Date
        ? updatedAtRaw.toISOString()
        : String(updatedAtRaw),
  };
}

const QUOTE_EXPIRED_PATTERNS = [
  /quote\s+(?:has\s+)?expired/i,
  /quotation\s+(?:has\s+)?expired/i,
  /expired\s+quot(?:e|ation)/i,
  /valid\s+till/i,
  /previous\s+date/i,
  /recalculate\s+quote/i,
];

/**
 * Fallback detection for backend or gateway error messages indicating an expired quotation.
 */
export function isQuoteExpiredGatewayError(message?: unknown): boolean {
  const text = String(message ?? "").trim();
  if (!text) return false;
  return QUOTE_EXPIRED_PATTERNS.some((pattern) => pattern.test(text));
}
