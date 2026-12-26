import { REGEX_PATTERNS } from "./patterns";

export interface FieldValidationOptions {
  required?: boolean;
  label?: string;
}

export function sanitizeDigits(value: string, maxLength?: number): string {
  const digits = String(value ?? "").replace(/\D/g, "");
  return maxLength !== undefined ? digits.slice(0, maxLength) : digits;
}

export function sanitizeDecimal(value: string, maxDecimals?: number): string {
  const cleaned = String(value ?? "").replace(/[^0-9.]/g, "");
  const dotIdx = cleaned.indexOf(".");
  if (dotIdx === -1) return cleaned;
  const intPart = cleaned.slice(0, dotIdx);
  const rawFrac = cleaned.slice(dotIdx + 1).replace(/\./g, "");
  const fracPart =
    maxDecimals !== undefined ? rawFrac.slice(0, maxDecimals) : rawFrac;
  return `${intPart}.${fracPart}`;
}

export function sanitizeAadhaar(value: string): string {
  return sanitizeDigits(value, 12);
}

export function sanitizePan(value: string): string {
  const clean = String(value ?? "")
    .replace(/[^a-zA-Z0-9]/g, "")
    .toUpperCase();
  let result = "";
  for (const ch of clean) {
    const idx = result.length;
    if (idx >= 10) break;
    // Enforce Indian PAN structure: 5 letters (0-4), 4 digits (5-8), 1 letter (9)
    if (idx < 5 || idx === 9) {
      if (/[A-Z]/.test(ch)) result += ch;
    } else if (/[0-9]/.test(ch)) {
      result += ch;
    }
  }
  return result;
}

export function isValidEmail(value: string): boolean {
  return REGEX_PATTERNS.EMAIL.test(value.trim());
}

export function isValidPhone10(value: string): boolean {
  return REGEX_PATTERNS.PHONE_10.test(value.trim());
}

export function isValidIndianMobile(value: string): boolean {
  return REGEX_PATTERNS.INDIAN_MOBILE.test(value.trim());
}

export function isValidPincode(value: string): boolean {
  return REGEX_PATTERNS.PINCODE.test(value.trim());
}

export function isValidAadhaar(value: string): boolean {
  const clean = value.trim();
  if (!REGEX_PATTERNS.AADHAAR.test(clean)) return false;
  // Reject trivial repeated-digit placeholders such as 000000000000
  return !/^(\d)\1{11}$/.test(clean);
}

export function isValidPan(value: string): boolean {
  return REGEX_PATTERNS.PAN.test(value.trim().toUpperCase());
}

export function isValidGst(value: string): boolean {
  return REGEX_PATTERNS.GST.test(value.trim().toUpperCase());
}

export function isValidIfsc(value: string): boolean {
  return REGEX_PATTERNS.IFSC.test(value.trim().toUpperCase());
}

export function isValidAlphaName(value: string): boolean {
  return REGEX_PATTERNS.ALPHA_NAME.test(value.trim());
}

export function isValidAlphanumericCode(value: string): boolean {
  return REGEX_PATTERNS.ALPHANUMERIC_CODE.test(value.trim());
}

export function isValidDecimalNumber(value: string): boolean {
  return REGEX_PATTERNS.DECIMAL_NUMBER.test(value.trim());
}

export function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function isValidUuid(value: string): boolean {
  return REGEX_PATTERNS.UUID.test(value.trim());
}

/**
 * Returns trimmed text if non-empty and not a raw UUID; otherwise returns `fallback`.
 */
export function sanitizeNonUuidText(value: unknown, fallback = ""): string {
  const str = String(value ?? "").trim();
  if (!str || isValidUuid(str)) return fallback;
  return str;
}

export function validateEmailField(
  value: string,
  { required = true, label = "Email Address" }: FieldValidationOptions = {}
): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) {
    return required ? `${label} is required.` : undefined;
  }
  if (!isValidEmail(trimmed)) {
    return `Enter a valid ${label.toLowerCase()} (e.g., name@example.com).`;
  }
  return undefined;
}

export function validatePhoneField(
  value: string,
  {
    required = true,
    strictIndian = false,
    label = "Mobile Number",
  }: FieldValidationOptions & { strictIndian?: boolean } = {}
): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) {
    return required ? `${label} is required.` : undefined;
  }
  const ok = strictIndian
    ? isValidIndianMobile(trimmed)
    : isValidPhone10(trimmed);
  if (!ok) {
    return strictIndian
      ? `${label} must be a valid 10-digit Indian number starting with 6-9.`
      : `${label} must be exactly 10 numeric digits.`;
  }
  return undefined;
}

export function validatePincodeField(
  value: string,
  { required = true, label = "Pincode" }: FieldValidationOptions = {}
): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) {
    return required ? `${label} is required.` : undefined;
  }
  if (!isValidPincode(trimmed)) {
    return `${label} must be exactly 6 numeric digits.`;
  }
  return undefined;
}

export function validateAadhaarField(
  value: string,
  { required = true, label = "Aadhaar Number" }: FieldValidationOptions = {}
): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) {
    return required ? `${label} is required.` : undefined;
  }
  if (!isValidAadhaar(trimmed)) {
    return `${label} must be a valid 12-digit number.`;
  }
  return undefined;
}

export function validatePanField(
  value: string,
  { required = false, label = "PAN Number" }: FieldValidationOptions = {}
): string | undefined {
  const trimmed = value.trim().toUpperCase();
  if (!trimmed) {
    return required ? `${label} is required.` : undefined;
  }
  if (!isValidPan(trimmed)) {
    return `${label} must be 5 letters, 4 digits, 1 letter (e.g., ADSDF1234Q).`;
  }
  return undefined;
}
