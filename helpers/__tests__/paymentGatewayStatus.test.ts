import {
  extractFibeEsStatus,
  getPaymentGatewayStatusTone,
  resolvePaymentGatewayStatus,
} from "@/helpers/policy.helper";

describe("Payment Gateway Status helpers for Fibe & non-Fibe", () => {
  describe("extractFibeEsStatus", () => {
    it("checks all supported ES status keys in order across sources", () => {
      expect(
        extractFibeEsStatus({ fibe_esStatus: "es_disbursed" })
      ).toBe("ES_DISBURSED");

      expect(
        extractFibeEsStatus(
          { fibe_esStatus: "" },
          { fibe_es_status: "DISBURSED" }
        )
      ).toBe("DISBURSED");

      expect(
        extractFibeEsStatus({ es_status: "ES_PENDING" })
      ).toBe("ES_PENDING");

      expect(
        extractFibeEsStatus({ esStatus: "REJECTED" })
      ).toBe("REJECTED");

      expect(
        extractFibeEsStatus({ ES_status: "INITIATED" })
      ).toBe("INITIATED");
    });

    it("ignores empty, null, undefined, dash, and em-dash values", () => {
      expect(
        extractFibeEsStatus(
          null,
          undefined,
          {
            fibe_esStatus: "",
            fibe_es_status: null,
            es_status: undefined,
            esStatus: "—",
            ES_status: "-",
          },
          {
            fibe_esStatus: "null",
            es_status: "undefined",
          },
          {
            esStatus: "  ES_DISBURSED  ",
          }
        )
      ).toBe("ES_DISBURSED");

      expect(
        extractFibeEsStatus({ fibe_esStatus: "—", es_status: "-" })
      ).toBe("");
    });
  });

  describe("resolvePaymentGatewayStatus", () => {
    it("preserves FAILED and CANCELLED for FIBE even when esStatus is present", () => {
      expect(
        resolvePaymentGatewayStatus("FIBE", "FAILED", "SUCCESS", "ES_DISBURSED")
      ).toBe("FAILED");
      expect(
        resolvePaymentGatewayStatus("fibe", "CANCELLED", "SUCCESS", "DISBURSED")
      ).toBe("CANCELLED");
    });

    it("resolves esStatus for FIBE (mapping DISBURSED/ES_DISBURSED to ES_DISBURSED)", () => {
      expect(
        resolvePaymentGatewayStatus("FIBE", "PENDING", "SUCCESS", "ES_DISBURSED")
      ).toBe("ES_DISBURSED");
      expect(
        resolvePaymentGatewayStatus("FIBE", "SUCCESS", "SUCCESS", "DISBURSED")
      ).toBe("ES_DISBURSED");
      expect(
        resolvePaymentGatewayStatus("FIBE", "SUCCESS", "SUCCESS", "ES_PENDING")
      ).toBe("ES_PENDING");
      expect(
        resolvePaymentGatewayStatus("FIBE", "PENDING", "SUCCESS", "REJECTED")
      ).toBe("REJECTED");
    });

    it("falls back cleanly for FIBE when esStatus is absent", () => {
      expect(
        resolvePaymentGatewayStatus("FIBE", "ES_DISBURSED", "SUCCESS", "")
      ).toBe("ES_DISBURSED");
      expect(
        resolvePaymentGatewayStatus("FIBE", "PENDING", "SUCCESS", "")
      ).toBe("PENDING");
      expect(
        resolvePaymentGatewayStatus("FIBE", "SUCCESS", "SUCCESS", "")
      ).toBe("DISBURSED");
      expect(
        resolvePaymentGatewayStatus("FIBE", "", "SUCCESS", "")
      ).toBe("DISBURSED");
    });

    it("returns paymentStatus || defaultStatus for non-Fibe payment types", () => {
      expect(resolvePaymentGatewayStatus("PAYU", "SUCCESS")).toBe("SUCCESS");
      expect(resolvePaymentGatewayStatus("BAGIC", "PENDING")).toBe("PENDING");
      expect(resolvePaymentGatewayStatus("PAYU", "", "PENDING")).toBe("PENDING");
      expect(resolvePaymentGatewayStatus("PAYU", undefined)).toBe("SUCCESS");
    });
  });

  describe("getPaymentGatewayStatusTone", () => {
    it("returns warning (amber) for pending, failed, cancelled, or rejected statuses", () => {
      expect(getPaymentGatewayStatusTone("PENDING")).toBe("warning");
      expect(getPaymentGatewayStatusTone("ES_PENDING")).toBe("warning");
      expect(getPaymentGatewayStatusTone("FAILED")).toBe("warning");
      expect(getPaymentGatewayStatusTone("CANCELLED")).toBe("warning");
      expect(getPaymentGatewayStatusTone("REJECTED")).toBe("warning");
    });

    it("returns success (green) for disbursed and success statuses", () => {
      expect(getPaymentGatewayStatusTone("SUCCESS")).toBe("success");
      expect(getPaymentGatewayStatusTone("DISBURSED")).toBe("success");
      expect(getPaymentGatewayStatusTone("ES_DISBURSED")).toBe("success");
    });
  });
});
