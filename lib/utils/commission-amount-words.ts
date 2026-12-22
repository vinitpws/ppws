const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];

const TENS = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
];

function convertTwoDigits(n: number): string {
  if (n === 0) return "";
  if (n < 20) return ONES[n];
  const t = Math.floor(n / 10);
  const o = n % 10;
  return o ? `${TENS[t]} ${ONES[o]}` : TENS[t];
}

function convertThreeDigits(n: number): string {
  if (n === 0) return "";
  const hundreds = Math.floor(n / 100);
  const remainder = n % 100;
  const parts: string[] = [];
  if (hundreds > 0) parts.push(`${ONES[hundreds]} Hundred`);
  if (remainder > 0) parts.push(convertTwoDigits(remainder));
  return parts.join(" ");
}

function convertIntegerIndian(num: number): string {
  if (num === 0) return "Zero";
  let n = Math.floor(Math.abs(num));
  const parts: string[] = [];

  const arab = Math.floor(n / 1000000000);
  if (arab > 0) {
    parts.push(`${convertIntegerIndian(arab)} Arab`);
    n %= 1000000000;
  }

  const crore = Math.floor(n / 10000000);
  if (crore > 0) {
    parts.push(`${convertIntegerIndian(crore)} Crore`);
    n %= 10000000;
  }

  const lakh = Math.floor(n / 100000);
  if (lakh > 0) {
    parts.push(`${convertTwoDigits(lakh)} Lakh`);
    n %= 100000;
  }

  const thousand = Math.floor(n / 1000);
  if (thousand > 0) {
    parts.push(`${convertTwoDigits(thousand)} Thousand`);
    n %= 1000;
  }

  if (n > 0) {
    parts.push(convertThreeDigits(n));
  }

  return parts.join(" ").trim();
}

/**
 * Formats a numeric rupee amount into Indian English words
 * (Thousand, Lakh, Crore, Arab, Rupees + Paise).
 */
export function commissionAmountToWords(amount: number | string | undefined): string {
  if (amount === undefined || amount === null || String(amount).trim() === "") {
    return "";
  }
  const clean = Number(String(amount).replace(/[₹,\s]/g, ""));
  if (!Number.isFinite(clean) || clean < 0) return "";
  if (clean === 0) return "Zero Rupees Only";

  const rounded = Math.round(clean * 100) / 100;
  const whole = Math.floor(rounded);
  const paise = Math.round((rounded - whole) * 100);

  const words: string[] = [];
  if (whole > 0) {
    words.push(`${convertIntegerIndian(whole)} ${whole === 1 ? "Rupee" : "Rupees"}`);
  }
  if (paise > 0) {
    words.push(`${convertTwoDigits(paise)} Paise`);
  }

  return `${words.join(" and ")} Only`;
}
