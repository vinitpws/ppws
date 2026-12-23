import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { APP_ENV, getEffectiveApiBaseUrl } from "@/lib/config/env";
import { getStoredToken } from "@/lib/auth/session";
import { AUTH_ENDPOINTS } from "@/lib/api/endpoints/auth.endpoints";
import { POLICY_ENDPOINTS } from "@/lib/api/endpoints/policy.endpoints";
import { UPLOAD_ENDPOINTS } from "@/lib/api/endpoints/app.endpoints";
import { mapBajajProposalApiToRecord } from "@/components/policy/bajaj/bajaj-proposal.utils";
import type {
  BajajProposalRecord,
  BajajScrutinyStatus,
} from "@/types/bajaj-proposal";
import type { RiskManagerOption } from "@/types/quick-quotation";

export class BajajProposalApiError extends Error {
  details: string[];

  constructor(message: string, details: string[] = []) {
    super(message);
    this.name = "BajajProposalApiError";
    this.details = details;
  }
}

export function buildBajajApiError(
  res: any,
  fallback: string
): BajajProposalApiError {
  const collected: string[] = [];
  if (res?.errors && typeof res.errors === "object") {
    const rawValues = Array.isArray(res.errors)
      ? res.errors
      : Object.values(res.errors);
    for (const v of rawValues) {
      if (typeof v === "string" && v.trim()) {
        collected.push(v.trim());
      } else if (v && typeof v === "object" && typeof (v as any).message === "string") {
        collected.push(String((v as any).message).trim());
      }
    }
  }
  const primary = String(res?.message || collected[0] || fallback).trim();
  const uniqueDetails = Array.from(
    new Set(collected.filter((msg) => msg && msg !== primary))
  );
  return new BajajProposalApiError(primary, uniqueDetails);
}

export async function getBajajProposalById(
  policyUuid: string
): Promise<BajajProposalRecord> {
  const res = await apiClient.get<any>(
    `${POLICY_ENDPOINTS.CUSTOMER}/${encodeURIComponent(policyUuid)}`
  );
  if (!res.success || !res.data) {
    throw buildBajajApiError(res, "Failed to load Bajaj proposal details.");
  }
  return mapBajajProposalApiToRecord(res.data, policyUuid);
}

export async function saveBajajProposalStep(
  policyUuid: string,
  payload: Record<string, any>
): Promise<any> {
  const res = await apiClient.post<any>(
    `${POLICY_ENDPOINTS.CUSTOMER}/${encodeURIComponent(policyUuid)}`,
    {
      company_type: "BAJAJ",
      ...payload,
    }
  );
  if (!res.success) {
    throw buildBajajApiError(res, "Failed to save Bajaj proposal step.");
  }
  return res.data;
}

export async function createBajajManualPolicyApi(
  payload: Record<string, any>
): Promise<any> {
  const res = await apiClient.post<any>(POLICY_ENDPOINTS.NEW_POLICY, {
    company_type: "BAJAJ",
    ...payload,
  });
  if (!res.success) {
    throw buildBajajApiError(res, "Failed to save Bajaj manual policy.");
  }
  return res.data;
}

export async function getBajajRiskManagersDropdown(
  status = "ACTIVE"
): Promise<RiskManagerOption[]> {
  const res = await apiClient.get<any>(AUTH_ENDPOINTS.RISK_MANAGERS_DROPDOWN, {
    params: { status },
  });
  if (!res.success) return [];
  const raw = res.data?.data ?? res.data ?? [];
  const rows = Array.isArray(raw)
    ? raw
    : Array.isArray(raw?.rows)
      ? raw.rows
      : Array.isArray(raw?.list)
        ? raw.list
        : [];
  return rows
    .map((rm: any): RiskManagerOption => {
      const nameParts = [rm?.first_name, rm?.middle_name, rm?.last_name]
        .filter((x) => typeof x === "string" && x.trim())
        .map((x: string) => x.trim());
      return {
        uuid: String(rm?.uuid || rm?.id || rm?.rm_uuid || ""),
        name:
          nameParts.join(" ") ||
          String(rm?.name || rm?.full_name || rm?.rm_name || "").trim(),
        email: String(rm?.office_email || rm?.email || "").trim(),
        phone: String(rm?.office_mobile || rm?.mobile || "")
          .replace(/\D/g, "")
          .slice(-10),
        branch: String(
          (Array.isArray(rm?.user_branches) && rm.user_branches[0]) ||
            rm?.branch_name ||
            ""
        ).trim(),
      };
    })
    .filter((rm: RiskManagerOption) => Boolean(rm.uuid && rm.name));
}

export interface BajajGroupOption {
  uuid: string;
  group_name: string;
  group_code: string;
}

export async function getBajajGroupList(
  group_name = "",
  group_code = ""
): Promise<BajajGroupOption[]> {
  const res = await apiClient.get<any>(POLICY_ENDPOINTS.GROUP, {
    params: {
      group_name: group_name.trim(),
      group_code: group_code.trim(),
      ...(group_name.trim() ? { search: group_name.trim() } : {}),
    },
  });
  if (!res.success) return [];
  const raw = res.data?.data ?? res.data ?? [];
  const rows = Array.isArray(raw)
    ? raw
    : Array.isArray(raw?.rows)
      ? raw.rows
      : [];
  return rows
    .map((g: any): BajajGroupOption => ({
      uuid: String(g?.uuid || g?.id || ""),
      group_name: String(g?.group_name || g?.name || "")
        .trim()
        .toUpperCase(),
      group_code: String(g?.group_code || g?.code || "")
        .trim()
        .toUpperCase(),
    }))
    .filter((g: BajajGroupOption) =>
      Boolean(g.uuid && (g.group_name || g.group_code))
    );
}

export async function getBajajPolicyDropdowns(): Promise<Record<string, any>> {
  const res = await apiClient.get<any>(POLICY_ENDPOINTS.BAJAJ_POLICY_DROPDOWN);
  if (!res.success) return {};
  return (res.data?.data ?? res.data ?? {}) as Record<string, any>;
}

export type BajajUploadDocType =
  | "aadhaar_front"
  | "aadhaar_back"
  | "pan_image"
  | "document";

export async function uploadBajajDocument(
  file: File,
  docType: BajajUploadDocType
): Promise<{ url: string; uuid: string }> {
  const formData = new FormData();
  formData.append("files", file);

  const res = await apiClient.upload<any>(UPLOAD_ENDPOINTS.IMAGE, formData, {
    params: { type: docType },
  });
  if (!res.success) {
    throw buildBajajApiError(res, "Failed to upload document.");
  }

  const raw = res.data?.data ?? res.data ?? res;
  const d = Array.isArray(raw) ? raw[0] || {} : raw || {};
  const url = String(
    d?.url || d?.aws_path || d?.file_url || d?.image_url || d?.location || ""
  ).trim();
  const rawUuid = String(
    d?.uuid || d?.file_uuid || d?.document_uuid || d?.s3_uuid || d?.id || ""
  ).trim();
  const uuid = /^https?:\/\//i.test(rawUuid) ? "" : rawUuid;

  if (!url && !uuid) {
    throw new Error("Document uploaded but server did not return URL or UUID.");
  }
  return { url, uuid };
}

export async function deleteBajajDocument(uuid: string): Promise<void> {
  if (!uuid.trim()) return;
  const res = await apiClient.delete<any>(
    `${UPLOAD_ENDPOINTS.DELETE_IMAGE}/${encodeURIComponent(uuid.trim())}`
  );
  if (!res.success) {
    throw buildBajajApiError(res, "Failed to delete document.");
  }
}

export async function checkBajajPgStatus(quoteNo: string): Promise<{
  status: "SUCCESS" | "PENDING" | "FAILED";
  pPolicyRef: string;
  transactionId: string;
  amount: string;
  raw: Record<string, any>;
}> {
  const response = await fetch(APP_ENV.bajaj.paymentStatusUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      pRequestId: quoteNo,
      flag: "HEALTH_WS",
    }),
  });
  const json = await response.json().catch(() => ({}));
  const d = json?.data ?? json ?? {};
  const transStatus = String(d?.pTransStatus || "").trim().toUpperCase();
  const pPolicyRef = String(d?.pPolicyRef || "").trim();
  const isPaid =
    (transStatus === "SUCCESS" || transStatus === "PAID") ||
    (Boolean(pPolicyRef) && transStatus !== "PENDING" && transStatus !== "FAILED");

  return {
    status: isPaid
      ? "SUCCESS"
      : transStatus === "FAILED"
        ? "FAILED"
        : "PENDING",
    pPolicyRef,
    transactionId: String(d?.pTransId || d?.transactionId || quoteNo).trim(),
    amount: String(d?.pAmt || d?.amt || "").trim(),
    raw: d,
  };
}

export async function checkBajajFibeStatus(policyUuid: string): Promise<{
  status: "DISBURSED" | "PENDING" | "FAILED";
  loanId: string;
  raw: Record<string, any>;
}> {
  const res = await apiClient.post<any>(POLICY_ENDPOINTS.CHECKFIBE_STATUS, {
    policy_uuid: policyUuid,
    company_type: "bajaj",
  });
  if (!res.success) {
    throw buildBajajApiError(res, "Unable to verify Fibe loan status.");
  }
  const d = res.data?.data ?? res.data ?? {};
  const statusStr = String(
    d?.fibe_esStatus || d?.fibe_order_status || d?.status || ""
  )
    .trim()
    .toUpperCase();
  const isDisbursed =
    statusStr === "ES_DISBURSED" || statusStr === "DISBURSED";
  return {
    status: isDisbursed
      ? "DISBURSED"
      : statusStr === "FAILED" || statusStr === "REJECTED"
        ? "FAILED"
        : "PENDING",
    loanId: String(d?.fibe_loan_id || d?.loan_id || "").trim(),
    raw: d,
  };
}

export async function checkBajajScrutinyStatus(params: {
  p_req_id: string;
  p_scrutiny_number?: string;
  p_policy_ref: string;
}): Promise<BajajScrutinyStatus> {
  const response = await fetch(APP_ENV.bajaj.scrutinyStatusUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      p_req_id: params.p_req_id,
      p_scrutiny_number: params.p_scrutiny_number || "",
      p_policy_ref: params.p_policy_ref,
    }),
  });
  const json = await response.json().catch(() => ({}));
  const d = json?.data ?? json ?? {};
  const details = Array.isArray(d?.p_statusdetails)
    ? d.p_statusdetails[0] || {}
    : d?.p_statusdetails || d;

  const primaryStatus = String(details?.stringval6 || "").trim();
  const approvedPolicyNumber = String(details?.stringval4 || "").trim();
  const isApproved =
    primaryStatus.toLowerCase() === "approved" ||
    (Boolean(approvedPolicyNumber) && !approvedPolicyNumber.startsWith("54"));

  return {
    p_error_code: d?.p_error_code !== undefined ? String(d.p_error_code) : undefined,
    primaryStatus: primaryStatus || "Under Review",
    secondaryStatus: String(details?.stringval7 || "").trim(),
    stage: String(details?.stringval5 || "").trim(),
    startDate: String(details?.stringval9 || "").trim(),
    endDate: String(details?.stringval10 || "").trim(),
    approvedPolicyNumber,
    scrutinyNumber: String(details?.stringval8 || params.p_scrutiny_number || "").trim(),
    isApproved,
    raw: d,
  };
}

function base64ToPdfBlob(base64: string): Blob {
  const clean = base64.replace(/^data:application\/pdf;base64,/, "").trim();
  const byteChars = atob(clean);
  const byteArrays = new Uint8Array(byteChars.length);
  for (let i = 0; i < byteChars.length; i++) {
    byteArrays[i] = byteChars.charCodeAt(i);
  }
  return new Blob([byteArrays], { type: "application/pdf" });
}

export async function fetchBajajPolicyPdf(params: {
  policyNumber: string;
  policyUuid: string;
  existingUrl?: string;
}): Promise<{ url: string; isBlob: boolean }> {
  if (params.existingUrl && params.existingUrl.startsWith("http")) {
    return { url: params.existingUrl, isBlob: false };
  }

  // Tier 2: Bajaj PDF Gateway
  try {
    const gwRes = await fetch(APP_ENV.bajaj.pdfDownloadUrl, {
      method: "POST",
      headers: {
        businesscorelationid: "234",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        userid: APP_ENV.bajaj.userId,
        password: APP_ENV.bajaj.password,
        pdfmode: "health",
        policynum: params.policyNumber,
      }),
    });

    if (gwRes.ok) {
      const contentType = gwRes.headers.get("content-type") || "";
      if (contentType.includes("application/pdf")) {
        const blob = await gwRes.blob();
        return { url: URL.createObjectURL(blob), isBlob: true };
      }
      const json = await gwRes.json().catch(() => ({}));
      const rawUrl = String(json?.pdfUrl || json?.url || "").trim();
      if (rawUrl.startsWith("http")) {
        return { url: rawUrl, isBlob: false };
      }
      const b64 = String(
        json?.fileByteObj || json?.pdfData || json?.fileContent || json?.data || ""
      ).trim();
      if (b64.length > 100) {
        const blob = base64ToPdfBlob(b64);
        return { url: URL.createObjectURL(blob), isBlob: true };
      }
    }
  } catch {
    // Fall through to backend fallback
  }

  // Tier 3: Backend Fallback POST /policy/download/pdf (blob)
  const token = getStoredToken();
  const baseUrl = getEffectiveApiBaseUrl();
  const fallbackRes = await fetch(`${baseUrl}${POLICY_ENDPOINTS.PDF}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({
      policy_number: params.policyNumber,
      policy_uuid: params.policyUuid,
    }),
  });

  if (!fallbackRes.ok) {
    throw new Error("Unable to download Bajaj Policy PDF.");
  }

  const contentType = fallbackRes.headers.get("content-type") || "";
  if (contentType.includes("application/pdf") || contentType.includes("octet-stream")) {
    const blob = await fallbackRes.blob();
    return { url: URL.createObjectURL(blob), isBlob: true };
  }

  const json = await fallbackRes.json().catch(() => ({}));
  const d = json?.data ?? json ?? {};
  const pdfUrl = String(d?.pdf_url || d?.aws_path || d?.url || "").trim();
  if (pdfUrl.startsWith("http")) {
    return { url: pdfUrl, isBlob: false };
  }
  const b64 = String(d?.fileByteObj || d?.pdfData || "").trim();
  if (b64.length > 100) {
    return { url: URL.createObjectURL(base64ToPdfBlob(b64)), isBlob: true };
  }

  throw new Error("Policy PDF is not available yet.");
}

/* -------------------------------------------------------------------------- */
/* TanStack Query Hooks                                                        */
/* -------------------------------------------------------------------------- */

export function useBajajProposalQuery(policyUuid: string, enabled = true) {
  return useQuery({
    queryKey: ["bajaj-proposal", policyUuid],
    enabled: Boolean(policyUuid) && enabled,
    queryFn: () => getBajajProposalById(policyUuid),
    refetchOnMount: "always",
  });
}

export function useSaveBajajProposalStepMutation(policyUuid: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: Record<string, any>) =>
      saveBajajProposalStep(policyUuid, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["bajaj-proposal", policyUuid],
        refetchType: "none",
      });
      void queryClient.invalidateQueries({ queryKey: ["policies"] });
    },
  });
}

export function useCreateBajajManualPolicyMutation(policyUuid: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: Record<string, any>) =>
      createBajajManualPolicyApi(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["bajaj-proposal", policyUuid],
        refetchType: "none",
      });
      void queryClient.invalidateQueries({ queryKey: ["policies"] });
      void queryClient.invalidateQueries({ queryKey: ["policyCardsCount"] });
    },
  });
}

export function useBajajRiskManagersQuery(enabled = true) {
  return useQuery({
    queryKey: ["bajaj-proposal", "risk-managers"],
    enabled,
    staleTime: 5 * 60 * 1000,
    queryFn: () => getBajajRiskManagersDropdown("ACTIVE"),
  });
}

export function useBajajGroupsQuery(
  groupName = "",
  groupCode = "",
  enabled = true
) {
  return useQuery({
    queryKey: ["bajaj-proposal", "groups", groupName.trim(), groupCode.trim()],
    enabled,
    staleTime: 60 * 1000,
    queryFn: () => getBajajGroupList(groupName, groupCode),
  });
}

export function useBajajPolicyDropdownsQuery() {
  return useQuery({
    queryKey: ["bajaj-proposal", "dropdowns"],
    staleTime: 10 * 60 * 1000,
    queryFn: getBajajPolicyDropdowns,
  });
}

export function useBajajUploadMutation() {
  return useMutation({
    mutationFn: ({
      file,
      docType,
    }: {
      file: File;
      docType: BajajUploadDocType;
    }) => uploadBajajDocument(file, docType),
  });
}

export function useBajajDeleteDocMutation() {
  return useMutation({
    mutationFn: (uuid: string) => deleteBajajDocument(uuid),
  });
}
