import {
  ageFromDob,
  computeBmi,
  parseStrictDob,
} from "@/helpers/quotation.helper";
import type { BajajFullBmiState } from "@/types/full-quotation";

/** Calculate member age in full years from `DD-MM-YYYY` / `DD/MM/YYYY` string or Date. */
export function calculateBajajMemberAge(dob?: Date | string | null): number {
  if (dob instanceof Date && !Number.isNaN(dob.getTime())) {
    const today = new Date();
    let age = today.getFullYear() - dob.getFullYear();
    const monthDiff = today.getMonth() - dob.getMonth();
    if (
      monthDiff < 0 ||
      (monthDiff === 0 && today.getDate() < dob.getDate())
    ) {
      age--;
    }
    return Math.max(0, age);
  }
  if (typeof dob === "string" && dob.trim()) {
    const parsed = parseStrictDob(dob);
    if (!parsed) return 0;
    const derived = Number(ageFromDob(dob));
    return Number.isFinite(derived) ? Math.max(0, derived) : 0;
  }
  return 0;
}

/** Classify BMI category and append `(Consult Dr.)` when member age >= 60 (matching GC UI). */
export function getBajajBmiCategory(
  bmiNumber: number,
  age = 0
): Pick<BajajFullBmiState, "category" | "colorClass"> {
  let category = "";
  let colorClass = "";

  if (bmiNumber < 21) {
    category = "Underweight";
    colorClass = "text-white bg-red-700 border-red-300";
  } else if (bmiNumber <= 32) {
    category = "Normal weight";
    colorClass = "text-white bg-green-500 border-green-300";
  } else {
    category = "Overweight";
    colorClass = "text-white bg-red-700 border-red-300";
  }

  if (age >= 60) {
    category += " (Consult Dr.)";
  }

  return { category, colorClass };
}

/** Compute live BMI state object for a Bajaj Full Quotation member. */
export function getBmiStateForMember(member: {
  height?: string | number;
  weight?: string | number;
  dob?: Date | string | null;
}): BajajFullBmiState | null {
  const bmi = computeBmi(
    member.height !== undefined ? String(member.height) : "",
    member.weight !== undefined ? String(member.weight) : ""
  );
  if (!bmi) return null;

  const age = calculateBajajMemberAge(member.dob);
  const { category, colorClass } = getBajajBmiCategory(Number(bmi), age);

  return {
    isLoading: false,
    bmi,
    category,
    colorClass,
  };
}

/** Convert feet + inches inputs into rounded centimeters string. */
export function feetInchesToCm(
  feet: string | number,
  inches: string | number
): string {
  const ft = Number.parseFloat(String(feet || "0")) || 0;
  const inc = Number.parseFloat(String(inches || "0")) || 0;
  const totalInches = ft * 12 + inc;
  if (totalInches <= 0) return "";
  return String(Math.round(totalInches * 2.54));
}

/** Convert centimeters string into feet + inches strings. */
export function cmToFeetInches(cmVal: string | number): {
  feet: string;
  inches: string;
} {
  const cm = Number.parseFloat(String(cmVal || ""));
  if (!(cm > 0)) return { feet: "", inches: "" };
  const totalInches = Math.round(cm / 2.54);
  const feet = Math.floor(totalInches / 12);
  const inches = totalInches % 12;
  return {
    feet: String(feet),
    inches: String(inches),
  };
}
