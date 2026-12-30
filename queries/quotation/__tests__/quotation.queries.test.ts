import { apiClient } from "@/lib/api/client";
import {
  deduplicateQuotations,
  listQuotationCustomers,
  normalizeQuotation,
} from "@/queries/quotation/quotation.queries";
import { getQuotationCompanyBadge } from "@/components/quotation/quotation-columns";

jest.mock("@/lib/api/client", () => ({
  apiClient: {
    get: jest.fn(),
  },
}));

const mockedGet = apiClient.get as jest.MockedFunction<typeof apiClient.get>;

describe("quotation queries & dashboard payload normalization", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("deduplicates duplicate uuid rows returned by GET /quotation/quotation_dashboard", async () => {
    const duplicateUuid = "2fdc6dc2-0699-46c7-900c-6308ee907db3";

    mockedGet.mockResolvedValueOnce({
      success: true,
      data: {
        status: "success",
        data: [
          {
            uuid: "2cea9161-6657-49bb-9f63-224394feb122",
            full_name: "VINIT AGRAWAL  AGRAWAL",
            mobile: "9898999999",
            created_at: "2026-12-25T05:01:36.000Z",
            current_status: "IN_PROCESS",
            product_name: "FG HEALTH ABSOLUTE",
            product_category_name: "HEALTH",
            insurance_company_name: "GENERALI CENTRAL INSURANCE COMPANY",
            unique_code: "Q-VA-2026-113C5520",
            is_policy_start: true,
            status: "QUOTATION",
            created_by: "MITSU PIYUSHBHAI PANDYA",
            duration: "3",
            sum_insured: "10000000",
          },
          {
            uuid: duplicateUuid,
            full_name: "RAHUL  RAO",
            mobile: "9638527418",
            created_at: "2026-12-24T05:12:12.000Z",
            current_status: "SUBMITTED",
            product_name: "My Health Care - Individual (8456)",
            product_category_name: "HEALTH",
            insurance_company_name: "BAJAJ GENERAL INSURANCE COMPANY",
            unique_code: "Q-RR-2026-B40618DD",
            is_policy_start: true,
            status: "POLICY",
            created_by: "DHRUV KAMLESHBHAI PANDYA",
            duration: "1",
            sum_insured: "2000000",
          },
          {
            uuid: duplicateUuid,
            full_name: "RAHUL  RAO",
            mobile: "9638527418",
            created_at: "2026-12-24T05:12:12.000Z",
            current_status: "SUBMITTED",
            product_name: "My Health Care - Individual (8456)",
            product_category_name: "HEALTH",
            insurance_company_name: "BAJAJ GENERAL INSURANCE COMPANY",
            unique_code: "Q-RR-2026-B40618DD",
            is_policy_start: true,
            status: "POLICY",
            created_by: "DHRUV KAMLESHBHAI PANDYA",
            duration: "1",
            sum_insured: "2000000",
          },
        ],
      },
    });

    const res = await listQuotationCustomers(1, 500);

    expect(res.items).toHaveLength(2);
    expect(res.total).toBe(2);
    expect(res.items[0].unique_code).toBe("Q-VA-2026-113C5520");
    expect(res.items[0].duration).toBe("3 Years");
    expect(res.items[0].is_bajaj).toBe(false);
    expect(getQuotationCompanyBadge(res.items[0])).toEqual({
      label: "GENERALI",
      tone: "error",
    });

    expect(res.items[1].uuid).toBe(duplicateUuid);
    expect(res.items[1].duration).toBe("1 Year");
    expect(res.items[1].is_bajaj).toBe(true);
    expect(res.items[1].current_status).toBe("SUBMITTED");
    expect(res.items[1].is_policy_start).toBe(true);
    expect(getQuotationCompanyBadge(res.items[1])).toEqual({
      label: "BAJAJ",
      tone: "blue",
    });
  });

  it("handles explicit null product, duration, sum_insured, and company fields without mislabeling as Generali", () => {
    const normalized = normalizeQuotation({
      uuid: "11111111-1111-4111-8111-111111111111",
      full_name: "INCOMPLETE  QUOTE",
      mobile: "9999999999",
      created_at: "2026-12-20T10:00:00.000Z",
      current_status: "LOST",
      product_name: null,
      product_category_name: null,
      insurance_company_name: null,
      unique_code: "Q-IQ-2026-00000001",
      is_policy_start: false,
      status: "QUOTATION",
      created_by: "SYSTEM",
      duration: null,
      sum_insured: null,
    });

    expect(normalized.product_name).toBeNull();
    expect(normalized.duration).toBe("—");
    expect(normalized.sum_insured).toBe("—");
    expect(normalized.company_name).toBe("—");
    expect(normalized.is_bajaj).toBe(false);
    expect(getQuotationCompanyBadge(normalized)).toEqual({
      label: "N/A",
      tone: "neutral",
    });

    const careNormalized = normalizeQuotation({
      uuid: "22222222-2222-4222-8222-222222222222",
      full_name: "CARE  CLIENT",
      insurance_company_name: "CARE HEALTH INSURANCE CO. LTD.",
      unique_code: "Q-CC-2026-00000002",
    });
    expect(getQuotationCompanyBadge(careNormalized)).toEqual({
      label: "CARE",
      tone: "teal",
    });

    const deduped = deduplicateQuotations([normalized, normalized, careNormalized]);
    expect(deduped).toHaveLength(2);
  });

  it("extracts explicit root/meta total_rows and sets hasExplicitTotal=true", async () => {
    const sampleRows = Array.from({ length: 500 }, (_, i) => ({
      uuid: `uuid-${i + 1}`,
      full_name: `Customer ${i + 1}`,
      mobile: "9876543210",
      unique_code: `Q-TEST-${i + 1}`,
    }));

    mockedGet.mockResolvedValueOnce({
      success: true,
      statusCode: 200,
      meta: { total_rows: 1624, total_pages: 4, page: 1, per_page: 500 },
      data: sampleRows,
    } as any);

    const res = await listQuotationCustomers(1, 500);
    expect(mockedGet).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        params: expect.objectContaining({ page: 1, per_page: 500 }),
      })
    );
    expect(res.items).toHaveLength(500);
    expect(res.total).toBe(1624);
    expect(res.totalPages).toBe(4);
    expect(res.hasExplicitTotal).toBe(true);
    expect(res.rawCount).toBe(500);
  });

  it("sets hasExplicitTotal=false when GET /quotation/quotation_dashboard omits total metadata", async () => {
    mockedGet.mockResolvedValueOnce({
      success: true,
      statusCode: 200,
      data: {
        status: "success",
        data: [
          {
            uuid: "uuid-only-1",
            full_name: "Customer 1",
            mobile: "9876543210",
            unique_code: "Q-TEST-1",
          },
        ],
      },
    } as any);

    const res = await listQuotationCustomers(1, 500);
    expect(res.items).toHaveLength(1);
    expect(res.total).toBe(1);
    expect(res.hasExplicitTotal).toBe(false);
    expect(res.rawCount).toBe(1);
  });
});
