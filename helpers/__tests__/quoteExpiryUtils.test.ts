import {
  checkQuoteExpiry,
  extractUpdatedAtFromPolicyPayload,
  isQuoteExpiredGatewayError,
} from "@/helpers/quoteExpiryUtils";

describe("quoteExpiryUtils", () => {
  describe("extractUpdatedAtFromPolicyPayload", () => {
    it("extracts updated_at from root and nested payload structures", () => {
      expect(
        extractUpdatedAtFromPolicyPayload({ updated_at: "2026-12-25T10:00:00Z" })
      ).toBe("2026-12-25T10:00:00Z");

      expect(
        extractUpdatedAtFromPolicyPayload({
          data: { updated_at: "2026-12-24T09:15:00Z" },
        })
      ).toBe("2026-12-24T09:15:00Z");

      expect(
        extractUpdatedAtFromPolicyPayload({
          proposal_data: { updated_at: "2026-12-23" },
        })
      ).toBe("2026-12-23");

      expect(
        extractUpdatedAtFromPolicyPayload({
          bajaj_json_policy: { updated_at: "2026-12-22 18:45:00" },
        })
      ).toBe("2026-12-22 18:45:00");

      expect(
        extractUpdatedAtFromPolicyPayload({
          raw: { bajaj_json_policy: { updated_at: "2026-12-21" } },
        })
      ).toBe("2026-12-21");

      expect(extractUpdatedAtFromPolicyPayload(null)).toBeUndefined();
      expect(extractUpdatedAtFromPolicyPayload({})).toBeUndefined();
    });
  });

  describe("checkQuoteExpiry", () => {
    it("marks same local calendar day as valid (isExpired: false)", () => {
      const now = new Date(2026, 11, 26, 18, 30, 0); // 26 Dec 2026 18:30 local
      const updatedSameDay = new Date(2026, 11, 26, 0, 5, 0); // 26 Dec 2026 00:05 local

      const res = checkQuoteExpiry(updatedSameDay, now);
      expect(res.isExpired).toBe(false);
      expect(res.generatedDateLabel).toBe("26 Dec 2026");
      expect(res.currentDateLabel).toBe("26 Dec 2026");
    });

    it("marks previous local calendar day as expired even when under 24 hours elapsed", () => {
      const now = new Date(2026, 11, 26, 0, 5, 0); // 26 Dec 2026 00:05 local
      const updatedYesterdayLate = new Date(2026, 11, 25, 23, 55, 0); // 25 Dec 2026 23:55 local

      const res = checkQuoteExpiry(updatedYesterdayLate, now);
      expect(res.isExpired).toBe(true);
      expect(res.generatedDateLabel).toBe("25 Dec 2026");
      expect(res.currentDateLabel).toBe("26 Dec 2026");
    });

    it("handles YYYY-MM-DD strings accurately without UTC drift", () => {
      const now = new Date(2026, 11, 26, 10, 0, 0);

      expect(checkQuoteExpiry("2026-12-26", now)).toEqual(
        expect.objectContaining({
          isExpired: false,
          generatedDateLabel: "26 Dec 2026",
          currentDateLabel: "26 Dec 2026",
        })
      );

      expect(checkQuoteExpiry("2026-12-25", now)).toEqual(
        expect.objectContaining({
          isExpired: true,
          generatedDateLabel: "25 Dec 2026",
          currentDateLabel: "26 Dec 2026",
        })
      );
    });

    it("safely returns isExpired: false for missing or invalid dates", () => {
      const now = new Date(2026, 11, 26, 10, 0, 0);

      expect(checkQuoteExpiry(undefined, now)).toEqual({
        isExpired: false,
        generatedDateLabel: "—",
        currentDateLabel: "26 Dec 2026",
        updatedAtRaw: undefined,
      });

      expect(checkQuoteExpiry("not-a-date", now)).toEqual({
        isExpired: false,
        generatedDateLabel: "—",
        currentDateLabel: "26 Dec 2026",
        updatedAtRaw: "not-a-date",
      });
    });
  });

  describe("isQuoteExpiredGatewayError", () => {
    it("detects backend and gateway quote expiry messages", () => {
      expect(isQuoteExpiredGatewayError("Quote expired for this proposal")).toBe(
        true
      );
      expect(
        isQuoteExpiredGatewayError("Error: Quotation Expired, please retry")
      ).toBe(true);
      expect(
        isQuoteExpiredGatewayError("Quotation is valid till midnight only")
      ).toBe(true);
      expect(
        isQuoteExpiredGatewayError("Cannot process payment for previous date")
      ).toBe(true);
      expect(
        isQuoteExpiredGatewayError("Please recalculate quote before payment")
      ).toBe(true);
    });

    it("returns false for unrelated error messages", () => {
      expect(isQuoteExpiredGatewayError("Invalid checksum received")).toBe(
        false
      );
      expect(isQuoteExpiredGatewayError("")).toBe(false);
      expect(isQuoteExpiredGatewayError(null)).toBe(false);
    });
  });
});
