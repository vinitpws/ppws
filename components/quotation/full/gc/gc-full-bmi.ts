import { parseStrictDob } from "@/helpers/quotation.helper";
import type { GcBmiInput, GcBmiState } from "@/types/full-quotation";

/** Calculate member age in full years from birth_date (Date or DD-MM-YYYY / DD/MM/YYYY string). */
export function calculateMemberAge(birthDate?: Date | string | null): number {
  const parsed =
    birthDate instanceof Date
      ? birthDate
      : typeof birthDate === "string"
        ? parseStrictDob(birthDate)
        : null;

  if (!parsed || Number.isNaN(parsed.getTime())) return 0;

  const today = new Date();
  let age = today.getFullYear() - parsed.getFullYear();
  const monthDiff = today.getMonth() - parsed.getMonth();

  if (
    monthDiff < 0 ||
    (monthDiff === 0 && today.getDate() < parsed.getDate())
  ) {
    age--;
  }
  return Math.max(0, age);
}

/** Classify GC BMI value and append doctor consultation note for age >= 60. */
export function getGcBmiCategory(
  bmiNumber: number,
  age = 0
): Pick<GcBmiState, "category" | "colorClass"> {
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

/** Calculate raw numeric BMI string (e.g. "24.22") for GC payload submission. */
export function calculateGcBmiValue(
  heightCm?: string | number,
  weightKg?: string | number
): string {
  const h = Number.parseFloat(String(heightCm ?? ""));
  const w = Number.parseFloat(String(weightKg ?? ""));
  if (!(h > 0 && w > 0)) return "";

  const heightMeters = h / 100;
  return (w / (heightMeters * heightMeters)).toFixed(2);
}

/** Compute full GC BMI display state (value, category, badge color) for a member. */
export function calculateGcBmiState(
  member: GcBmiInput & { birth_date?: Date | string | null }
): GcBmiState | null {
  const bmi = calculateGcBmiValue(member.height, member.weight);
  if (!bmi) return null;

  const age = calculateMemberAge(member.birth_date);
  const { category, colorClass } = getGcBmiCategory(Number(bmi), age);

  return {
    isLoading: false,
    bmi,
    category,
    colorClass,
  };
}

/** Converts feet + inches to rounded centimeters string. */
export function feetInchesToCm(feet: string | number, inches: string | number): string {
  const ft = Number.parseFloat(String(feet || "0")) || 0;
  const inc = Number.parseFloat(String(inches || "0")) || 0;
  const totalInches = ft * 12 + inc;
  if (totalInches <= 0) return "";
  return String(Math.round(totalInches * 2.54));
}

/** Converts centimeters string to whole feet and inches strings. */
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
