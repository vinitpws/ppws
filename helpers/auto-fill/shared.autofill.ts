import type { AppSelectOption } from "@/components/ui/app-select";

/**
 * Generates a short alphanumeric suffix so repeated local test creations
 * avoid duplicate code/name collisions on the backend.
 */
export function createAutoFillTag(): string {
  const num = Math.floor(100 + Math.random() * 900);
  return String(num);
}

/**
 * Picks the first usable option from an AppSelectOption list.
 */
export function pickFirstOptionValue(
  options: AppSelectOption[],
  preferredKeywords: string[] = []
): string {
  const valid = options.filter(
    (opt) => Boolean(opt.value) && opt.value !== "__" && !opt.disabled
  );
  if (valid.length === 0) return "";

  for (const kw of preferredKeywords) {
    const upperKw = kw.toUpperCase();
    const matched = valid.find((opt) =>
      `${opt.label} ${opt.value}`.toUpperCase().includes(upperKw)
    );
    if (matched) return matched.value;
  }

  return valid[0].value;
}

/**
 * Picks a sensible default Sum Insured (preferring 5L / 10L when present).
 */
export function pickPreferredSumInsured(options: AppSelectOption[]): string {
  const valid = options.filter((opt) => Boolean(opt.value) && opt.value !== "__");
  if (valid.length === 0) return "";

  const preferredTargets = ["500000", "5,00,000", "5 LAC", "1000000", "10,00,000"];
  for (const target of preferredTargets) {
    const found = valid.find((opt) => {
      const normalizedVal = opt.value.replace(/[₹,\s]/g, "").toUpperCase();
      const normalizedLbl = opt.label.replace(/[₹,\s]/g, "").toUpperCase();
      const t = target.replace(/[₹,\s]/g, "").toUpperCase();
      return normalizedVal === t || normalizedLbl.includes(t);
    });
    if (found) return found.value;
  }

  return valid[0].value;
}

/**
 * Formats a Date as ISO `YYYY-MM-DD` for DatePicker fields.
 */
export function formatIsoDate(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Creates a small valid PNG File in memory for image upload fields (e.g. company logo).
 */
export function createSampleLogoPngFile(filename = "sample-company-logo.png"): File {
  // Valid 1x1 transparent PNG binary
  const pngBytes = new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
    0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
    0x89, 0x00, 0x00, 0x00, 0x0a, 0x49, 0x44, 0x41,
    0x54, 0x78, 0x9c, 0x63, 0x60, 0x00, 0x02, 0x00,
    0x00, 0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4,
    0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44,
    0xae, 0x42, 0x60, 0x82,
  ]);
  return new File([pngBytes], filename, { type: "image/png" });
}
