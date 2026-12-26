import { sanitizeDecimal, sanitizeDigits } from "@/lib/regex";

describe("numeric text input sanitizers", () => {
  it("strips non-digit characters in sanitizeDigits", () => {
    expect(sanitizeDigits("12abc34.56")).toBe("123456");
    expect(sanitizeDigits("  90px ", 2)).toBe("90");
    expect(sanitizeDigits("")).toBe("");
  });

  it("allows at most one decimal point and digits in sanitizeDecimal", () => {
    expect(sanitizeDecimal("15000.50")).toBe("15000.50");
    expect(sanitizeDecimal("15.5.25")).toBe("15.525");
    expect(sanitizeDecimal("abc12.34xyz")).toBe("12.34");
    expect(sanitizeDecimal("12.3456", 2)).toBe("12.34");
    expect(sanitizeDecimal("")).toBe("");
  });
});
