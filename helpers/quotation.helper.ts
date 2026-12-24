import { z } from "zod";

/**
 * Pure quotation helper functions for dates, age/DOB calculations, BMI, and numeric coercion.
 */

export function toNumericValue(val: unknown): number {
  const num = Number(String(val ?? "").replace(/[₹,\s]/g, ""));
  return Number.isFinite(num) ? num : 0;
}

export function formatInrAmount(val: number | string | undefined): string {
  const num = toNumericValue(val);
  return `₹${Math.round(num).toLocaleString("en-IN")}`;
}

export function formatDateDDMMYYYY(date: Date): string {
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const yyyy = date.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function computeDefaultPolicyDates(durationYears = 1): {
  policy_start_date: string;
  policy_end_date: string;
} {
  const start = new Date();
  const years =
    Number.isFinite(durationYears) && durationYears > 0 ? durationYears : 1;
  const end = new Date(start);
  end.setFullYear(end.getFullYear() + years);
  end.setDate(end.getDate() - 1);
  return {
    policy_start_date: formatDateDDMMYYYY(start),
    policy_end_date: formatDateDDMMYYYY(end),
  };
}

export function computeBmi(heightCm?: string, weightKg?: string): string {
  const h = Number(heightCm);
  const w = Number(weightKg);
  if (!Number.isFinite(h) || !Number.isFinite(w) || h <= 0 || w <= 0) return "";
  const meters = h / 100;
  return (w / (meters * meters)).toFixed(2);
}

export function parseStrictDob(dob: string): Date | null {
  const m = /^(\d{2})[-\/](\d{2})[-\/](\d{4})$/.exec(dob.trim());
  if (!m) return null;
  const day = Number(m[1]);
  const month = Number(m[2]);
  const year = Number(m[3]);
  const birth = new Date(year, month - 1, day);
  if (
    isNaN(birth.getTime()) ||
    birth.getFullYear() !== year ||
    birth.getMonth() !== month - 1 ||
    birth.getDate() !== day
  ) {
    return null;
  }
  const today = new Date();
  today.setHours(23, 59, 59, 999);
  if (birth > today) return null;
  return birth;
}

export function ageInDaysFromDob(dob: string): number | null {
  const birth = parseStrictDob(dob);
  if (!birth) return null;
  const now = new Date();
  const birthMidnight = new Date(
    birth.getFullYear(),
    birth.getMonth(),
    birth.getDate()
  );
  const todayMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );
  return Math.floor(
    (todayMidnight.getTime() - birthMidnight.getTime()) / (1000 * 60 * 60 * 24)
  );
}

export function ageFromDob(dob: string): string {
  const birth = parseStrictDob(dob);
  if (!birth) return "";
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const diff = now.getMonth() - birth.getMonth();
  if (diff < 0 || (diff === 0 && now.getDate() < birth.getDate())) age--;
  return age >= 0 ? String(age) : "";
}

export function dobFromAge(ageStr: string): string {
  const n = Number(ageStr);
  if (!Number.isFinite(n) || n < 0) return "01/01/1995";
  const yr = new Date().getFullYear() - Math.floor(n);
  return `01/01/${yr}`;
}

/**
 * Generates a valid random `DD-MM-YYYY` date of birth whose completed age today equals `ageVal`.
 */
export function generateRandomDobFromAge(
  ageVal: string | number,
  minDaysForZero = 92
): string {
  const trimmed = String(ageVal ?? "").trim();
  if (!trimmed) return "";
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < 0 || num > 120) return "";

  const age = Math.floor(num);
  const today = new Date();
  const latest =
    age === 0
      ? new Date(
          today.getFullYear(),
          today.getMonth(),
          today.getDate() - minDaysForZero,
          12,
          0,
          0
        )
      : new Date(
          today.getFullYear() - age,
          today.getMonth(),
          today.getDate(),
          12,
          0,
          0
        );

  const earliest = new Date(
    today.getFullYear() - age - 1,
    today.getMonth(),
    today.getDate() + 1,
    12,
    0,
    0
  );

  const totalDays = Math.max(
    0,
    Math.floor((latest.getTime() - earliest.getTime()) / (1000 * 60 * 60 * 24))
  );
  const offset = totalDays > 0 ? Math.floor(Math.random() * (totalDays + 1)) : 0;
  const chosen = new Date(
    earliest.getFullYear(),
    earliest.getMonth(),
    earliest.getDate() + offset
  );

  const dd = String(chosen.getDate()).padStart(2, "0");
  const mm = String(chosen.getMonth() + 1).padStart(2, "0");
  const yyyy = chosen.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

/**
 * Converts UI DOB (`DD-MM-YYYY` or `DD/MM/YYYY`) to DB ISO format (`YYYY-MM-DD`).
 */
export function formatDobIso(dob: string): string {
  const trimmed = String(dob ?? "").trim();
  const isoMatch = /^(\d{4})[-\/](\d{2})[-\/](\d{2})$/.exec(trimmed);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  }
  const dmyMatch = /^(\d{2})[-\/](\d{2})[-\/](\d{4})$/.exec(trimmed);
  if (dmyMatch) {
    return `${dmyMatch[3]}-${dmyMatch[2]}-${dmyMatch[1]}`;
  }
  return trimmed;
}

export function getNumericSumInsured(
  val: string | undefined,
  sumInsuredOptions: Array<{ label: string; value: string }> = []
): number {
  const raw = String(val ?? "").trim();
  if (!raw || raw === "__") return 0;

  const matched = sumInsuredOptions.find((opt) => opt.value === raw);
  const candidate = matched ? matched.value || matched.label : raw;
  return toNumericValue(candidate);
}

const MULTI_ALLOWED_RELATIONS = new Set([
  "SON",
  "DAUG",
  "DAUGHTER",
  "BROTHER",
  "SISTER",
  "CHILD",
  "GRANDSON",
  "GRANDDAUGHTER",
]);

const RELATION_LABEL_READABLE: Record<string, string> = {
  SELF: "Self",
  SPOU: "Spouse",
  SPOUSE: "Spouse",
  FATH: "Father",
  FATHER: "Father",
  MOTH: "Mother",
  MOTHER: "Mother",
  FIL: "Father-in-Law",
  FATHERINLAW: "Father-in-Law",
  MIL: "Mother-in-Law",
  MOTHERINLAW: "Mother-in-Law",
  UNCLE: "Uncle",
  AUNT: "Aunt",
  SON: "Son",
  DAUG: "Daughter",
  DAUGHTER: "Daughter",
};

export function validateMemberRelationDuplicates(
  members: Array<{ relation?: string }>,
  ctx: z.RefinementCtx
): void {
  const seen = new Map<string, number>();

  members.forEach((m, idx) => {
    const norm = String(m.relation ?? "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z]/g, "");
    if (!norm) return;
    if (MULTI_ALLOWED_RELATIONS.has(norm)) return;

    if (seen.has(norm)) {
      const label = RELATION_LABEL_READABLE[norm] || norm;
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["members", idx, "relation"],
        message: `Only one ${label} can be added`,
      });
    } else {
      seen.set(norm, idx);
    }
  });
}
