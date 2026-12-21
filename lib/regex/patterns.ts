/**
 * Centralized regex patterns used across authentication, master data,
 * quotation, and policy proposal forms.
 */
export const REGEX_PATTERNS = {
  /** Standard email format with at least a 2-character TLD */
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
  /** Any 10-digit numeric phone number */
  PHONE_10: /^\d{10}$/,
  /** Standard 10-digit Indian mobile number starting with 6-9 */
  INDIAN_MOBILE: /^[6-9]\d{9}$/,
  /** 6-digit postal pincode */
  PINCODE: /^\d{6}$/,
  /** Indian postal pincode (cannot start with 0) */
  INDIAN_PINCODE: /^[1-9]\d{5}$/,
  /** 12-digit Aadhaar number format */
  AADHAAR: /^\d{12}$/,
  /** Strict UIDAI Aadhaar format (12 digits, starts with 2-9) */
  AADHAAR_STRICT: /^[2-9]\d{11}$/,
  /** Indian Permanent Account Number (e.g. ABCDE1234F) */
  PAN: /^[A-Z]{5}[0-9]{4}[A-Z]$/,
  /** Indian GSTIN (15 characters) */
  GST: /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/,
  /** Indian Bank IFSC Code (e.g. SBIN0001234) */
  IFSC: /^[A-Z]{4}0[A-Z0-9]{6}$/,
  /** Alphabetic name with spaces */
  ALPHA_NAME: /^[a-zA-Z\s]+$/,
  /** Alphanumeric code with dashes/underscores (2-20 chars) */
  ALPHANUMERIC_CODE: /^[A-Za-z0-9_-]{2,20}$/,
  /** Positive integer or decimal number */
  DECIMAL_NUMBER: /^\d+(\.\d+)?$/,
  /** Digits only */
  NUMERIC_ONLY: /^\d+$/,
  /** Password strength rules */
  PASSWORD_UPPER: /[A-Z]/,
  PASSWORD_LOWER: /[a-z]/,
  PASSWORD_DIGIT: /[0-9]/,
  PASSWORD_SPECIAL: /[^A-Za-z0-9]/,
  /** Standard UUID / GUID (v1-v5) */
  UUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
  /** Date formats */
  DATE_ISO: /^(\d{4})[-\/](\d{2})[-\/](\d{2})$/,
  DATE_DMY: /^(\d{2})[-\/](\d{2})[-\/](\d{4})$/,
  DATE_DMY_FLEX: /^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})$/,
} as const;
