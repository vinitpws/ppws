export const EXTERNAL_MEDICAL_AID_RATE = 0.1; // 10% of Sum Insured
export const EXTERNAL_MEDICAL_AID_MAX_CAP = 500_000; // ₹5,00,000 max
export const EXTERNAL_MEDICAL_AID_FALLBACK = "200000"; // ₹2,00,000 fallback

export interface ExternalMedicalAidPayload {
  costOfPrescribedExternalMedicalAid: string;
  costOfPrescribedExternalMedicalAid1: "Y" | "N";
}

/**
 * Parse numeric Sum Insured from number or formatted string (e.g. "10,00,000" or "₹10,00,000").
 */
export const parseNumericSumInsured = (
  sumInsured?: string | number | null
): number => {
  if (sumInsured === undefined || sumInsured === null) return 0;
  const cleaned = String(sumInsured).replace(/[₹,\s]/g, "").trim();
  const num = Number(cleaned);
  return Number.isFinite(num) && num > 0 ? Math.round(num) : 0;
};

/**
 * Calculate Cost of Prescribed External Medical Aid amount:
 * 10% of Sum Insured, capped at ₹5,00,000.
 */
export const calculateExternalMedicalAidAmount = (
  sumInsured?: string | number | null,
  fallback = EXTERNAL_MEDICAL_AID_FALLBACK
): string => {
  const numericSI = parseNumericSumInsured(sumInsured);
  if (numericSI <= 0) return fallback;
  const aidAmount = Math.min(
    Math.round(numericSI * EXTERNAL_MEDICAL_AID_RATE),
    EXTERNAL_MEDICAL_AID_MAX_CAP
  );
  return String(aidAmount);
};

/**
 * Build the Bajaj Plan 9 payload fields for Cost of Prescribed External Medical Aid.
 * Returns empty fields for Plan 1 (not included).
 */
export const buildExternalMedicalAidPayload = (
  isPlanNine: boolean,
  sumInsured?: string | number | null
): ExternalMedicalAidPayload => {
  if (!isPlanNine) {
    return {
      costOfPrescribedExternalMedicalAid: "",
      costOfPrescribedExternalMedicalAid1: "N",
    };
  }
  return {
    costOfPrescribedExternalMedicalAid:
      calculateExternalMedicalAidAmount(sumInsured),
    costOfPrescribedExternalMedicalAid1: "Y",
  };
};

/**
 * Format display subtitle / badge text for UI & PDF.
 */
export const formatExternalMedicalAidDisplay = (
  sumInsured?: string | number | null,
  explicitValue?: string | number | null
): string => {
  const explicitNum = parseNumericSumInsured(explicitValue);
  const amount =
    explicitNum > 0
      ? explicitNum
      : Number(calculateExternalMedicalAidAmount(sumInsured, "0"));
  return amount > 0
    ? `₹${amount.toLocaleString("en-IN")} (10% SI max ₹5L)`
    : "Included (10% SI max ₹5L)";
};

/**
 * Checks whether a rider corresponds to Cost of Prescribed External Medical Aid.
 */
export const isExternalMedicalAidRider = (rider: {
  name?: string;
  flagKey?: string;
  code?: string;
}): boolean => {
  const key = (rider.flagKey || "").trim();
  const haystack = `${rider.name || ""} ${rider.code || ""}`.toLowerCase();
  return (
    key === "costOfPrescribedExternalMedicalAid1" ||
    key === "costOfPrescribedExternalMedicalAid" ||
    haystack.includes("external medical")
  );
};

/**
 * Checks whether a rider should be hidden in the UI only (while still preserved in payloads).
 */
export const isHiddenBajajUiRider = (rider: {
  name?: string;
  flagKey?: string;
  code?: string;
}): boolean => {
  const key = (rider.flagKey || "").trim().toLowerCase();
  const code = (rider.code || "").trim().toLowerCase();
  const name = (rider.name || "").trim().toLowerCase();
  return key === "addon135" || code === "addon135" || name.includes("addon135");
};
