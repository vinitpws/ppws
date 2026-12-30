import { apiClient } from "@/lib/api/client";
import { POLICY_ENDPOINTS } from "@/lib/api/endpoints/policy.endpoints";
import {
  getPolicyDisplayCode,
  mapStatusFilterToApiParams,
} from "@/helpers/policy.helper";
import {
  getPolicyCardsCount,
  listPolicyapi,
  normalizePolicy,
} from "@/queries/policy/policy.queries";

jest.mock("@/lib/api/client", () => ({
  apiClient: {
    get: jest.fn(),
  },
}));

const mockedGet = apiClient.get as jest.MockedFunction<typeof apiClient.get>;

describe("policy list and count status query params", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("maps PENDING status to current_status='PENDING' without ipp_type", () => {
    expect(mapStatusFilterToApiParams("PENDING")).toEqual({
      ipp_type: undefined,
      current_status: "PENDING",
      status: "ACTIVE",
    });

    expect(mapStatusFilterToApiParams("ACTIVE")).toEqual({
      ipp_type: "POLICY",
      current_status: "POLICY",
      status: "ACTIVE",
    });

    expect(mapStatusFilterToApiParams("CANCELLED")).toEqual({
      ipp_type: "CANCELLED",
      current_status: "CANCELLED",
      status: "ACTIVE",
    });
  });

  it("does not send ipp_type='PENDING' in listPolicyapi and sends current_status='PENDING'", async () => {
    mockedGet.mockResolvedValueOnce({
      success: true,
      data: { data: [], total_rows: 0 },
    });

    const statusParams = mapStatusFilterToApiParams("PENDING");
    await listPolicyapi({
      page: 1,
      per_page: 10,
      current_status: statusParams.current_status ?? statusParams.ipp_type ?? "",
      ipp_type: statusParams.ipp_type,
      status: statusParams.status,
    });

    expect(mockedGet).toHaveBeenCalledWith(
      POLICY_ENDPOINTS.CUSTOMER,
      expect.objectContaining({
        params: expect.objectContaining({
          current_status: "PENDING",
          ipp_type: undefined,
          status: "ACTIVE",
        }),
      })
    );

    // Even if a caller passes ipp_type: "PENDING", it is omitted
    mockedGet.mockResolvedValueOnce({
      success: true,
      data: { data: [], total_rows: 0 },
    });

    await listPolicyapi({
      page: 1,
      per_page: 10,
      current_status: "PENDING",
      ipp_type: "PENDING",
    });

    expect(mockedGet).toHaveBeenLastCalledWith(
      POLICY_ENDPOINTS.CUSTOMER,
      expect.objectContaining({
        params: expect.objectContaining({
          current_status: "PENDING",
          ipp_type: undefined,
        }),
      })
    );
  });

  it("sends only company_uuid and omits insurance_company_uuid, company_type, and company in listPolicyapi", async () => {
    mockedGet.mockResolvedValueOnce({
      success: true,
      data: { data: [], total_rows: 0 },
    });

    const companyUuid = "c673e0c7-0531-4445-9b6c-f4d84cda0bb4";
    await listPolicyapi({
      page: 1,
      per_page: 1000,
      current_status: "POLICY",
      status: "ACTIVE",
      search: "120000022222",
      company_uuid: companyUuid,
      company_filter: "GENERALI_CENTRAL",
      company: "generali_central",
    });

    const callParams = mockedGet.mock.calls[0]?.[1]?.params as Record<
      string,
      unknown
    >;
    expect(callParams.company_uuid).toBe(companyUuid);
    expect(callParams).not.toHaveProperty("insurance_company_uuid");
    expect(callParams).not.toHaveProperty("company_type");
    expect(callParams).not.toHaveProperty("company");
  });

  it("sends current_status='PENDING' in getPolicyCardsCount query params", async () => {
    mockedGet.mockResolvedValueOnce({
      success: true,
      data: [],
    });

    await getPolicyCardsCount({
      user_uuid: "rm-123",
      status_filter: "PENDING",
    });

    expect(mockedGet).toHaveBeenCalledWith(
      POLICY_ENDPOINTS.DASHBOARD,
      expect.objectContaining({
        params: expect.objectContaining({
          user_uuid: "rm-123",
          current_status: "PENDING",
        }),
      })
    );

    mockedGet.mockResolvedValueOnce({
      success: true,
      data: [],
    });

    await getPolicyCardsCount();

    expect(mockedGet).toHaveBeenLastCalledWith(
      POLICY_ENDPOINTS.DASHBOARD,
      expect.objectContaining({
        params: {
          current_status: "PENDING",
        },
      })
    );
  });

  it("strips raw UUIDs from policy display codes and RM names", () => {
    const rawUuid = "c673e0c7-0531-4445-9b6c-f4d84cda0bb4";
    const normalized = normalizePolicy({
      uuid: rawUuid,
      unique_code: rawUuid,
      policy_number: rawUuid,
      proposal_number: rawUuid,
      created_by: rawUuid,
      client_name: "Sai Parikh",
    });

    expect(normalized.uuid).toBe(rawUuid);
    expect(normalized.unique_code).toBe("—");
    expect(normalized.policy_number).toBe("");
    expect(normalized.proposal_number).toBe("");
    expect(normalized.rm_name).toBe("");
    expect(getPolicyDisplayCode(normalized)).toBe("");

    const validNormalized = normalizePolicy({
      uuid: rawUuid,
      unique_code: "POL-2026-001",
      rm_name: "Ankit Patel",
      client_name: "Sai Parikh",
    });
    expect(getPolicyDisplayCode(validNormalized)).toBe("POL-2026-001");
    expect(validNormalized.rm_name).toBe("Ankit Patel");
  });
});
