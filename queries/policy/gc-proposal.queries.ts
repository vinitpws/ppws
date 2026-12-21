import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { GC_PROPOSAL_ENDPOINTS } from "@/lib/api/endpoints/gc-proposal.endpoints";
import { getAgencies } from "@/queries/master/agency.queries";
import { mapProposalApiToRecord } from "@/components/policy/gc/gc-proposal.utils";
import type {
  GcCkycState,
  GcFibeApplicationValues,
  GcPaymentReceipt,
  GcPayuLinkState,
  GcPolicyIssuanceResult,
  GcPremiumBreakdown,
  GcProposalRecord,
} from "@/types/gc-proposal";

function toNum(val: unknown): number {
  const n = Number(String(val ?? 0).replace(/[₹,\s]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

export class GcApiError extends Error {
  details: string[];

  constructor(message: string, details: string[] = []) {
    super(message);
    this.name = "GcApiError";
    this.details = details;
  }
}

export function buildGcApiError(res: any, fallback: string): GcApiError {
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

  return new GcApiError(primary, uniqueDetails);
}

export async function getGcProposalById(
  policyUuid: string
): Promise<GcProposalRecord> {
  const res = await apiClient.get<any>(
    `${GC_PROPOSAL_ENDPOINTS.POLICY_BASE}/${encodeURIComponent(policyUuid)}`
  );
  if (!res.success || !res.data) {
    throw buildGcApiError(res, "Failed to load proposal details");
  }
  return mapProposalApiToRecord(res.data, policyUuid);
}

export async function saveGcProposalStep(
  policyUuid: string,
  payload: Record<string, any>
): Promise<any> {
  const res = await apiClient.post<any>(
    `${GC_PROPOSAL_ENDPOINTS.POLICY_BASE}/${encodeURIComponent(policyUuid)}`,
    payload
  );

  if (!res.success) {
    throw buildGcApiError(res, "Failed to save proposal step");
  }

  return res.data;
}

export interface GcGroupOption {
  uuid: string;
  group_name: string;
  group_code: string;
}

export async function getGroupList(
  search?: string
): Promise<GcGroupOption[]> {
  const res = await apiClient.get<any>(GC_PROPOSAL_ENDPOINTS.GROUP_LIST, {
    params: search?.trim() ? { search: search.trim() } : undefined,
  });
  if (!res.success) return [];

  const raw = res.data?.data ?? res.data ?? [];
  const rows = Array.isArray(raw) ? raw : Array.isArray(raw?.rows) ? raw.rows : [];

  return rows
    .map((g: any): GcGroupOption => ({
      uuid: String(g?.uuid || g?.id || ""),
      group_name: String(g?.group_name || g?.name || "")
        .trim()
        .toUpperCase(),
      group_code: String(g?.group_code || g?.code || "")
        .trim()
        .toUpperCase(),
    }))
    .filter((g: GcGroupOption) =>
      Boolean(g.uuid && (g.group_name || g.group_code))
    );
}

export type GcKycDocType =
  | "adhar_front"
  | "adhar_back"
  | "pan_file"
  | "ped_disease_report"
  | "ped_rating_sheet"
  | "payment_screenshot";

export async function uploadGcKycDocument(
  file: File,
  docType: GcKycDocType
): Promise<{ url: string; uuid: string }> {
  const isMobile =
    typeof navigator !== "undefined" &&
    /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

  const uploadFile = isMobile
    ? file
    : new File([file], `${docType}_${Date.now()}_${file.name}`, {
        type: file.type,
      });

  const formData = new FormData();
  formData.append("files", uploadFile);

  const res = await apiClient.upload<any>(GC_PROPOSAL_ENDPOINTS.UPLOAD, formData, {
    params: { type: docType },
  });

  if (!res.success) {
    throw buildGcApiError(res, "Failed to upload KYC document");
  }

  const raw = res.data?.data ?? res.data ?? res;
  const d = Array.isArray(raw) ? raw[0] || {} : raw || {};
  const url = String(
    d?.url ||
      d?.aws_path ||
      d?.file_url ||
      d?.image_url ||
      d?.location ||
      d?.path ||
      (typeof d === "string" ? d : "")
  ).trim();
  const rawUuid = String(
    d?.uuid ||
      d?.file_uuid ||
      d?.image_uuid ||
      d?.document_uuid ||
      d?.s3_uuid ||
      d?.rating_sheet_uuid ||
      d?.id ||
      ""
  ).trim();
  const uuid = /^https?:\/\//i.test(rawUuid) ? "" : rawUuid;

  if (!url && !uuid) {
    throw new Error("Document uploaded but server did not return file URL or UUID.");
  }

  if (docType === "ped_rating_sheet" && !uuid) {
    throw new Error(
      "Rating sheet uploaded to S3, but server did not return a valid file UUID."
    );
  }

  return { url, uuid };
}

export async function deleteGcKycDocument(uuid: string): Promise<void> {
  if (!uuid.trim()) return;
  const res = await apiClient.delete<any>(
    `${GC_PROPOSAL_ENDPOINTS.DELETE_UPLOAD}/${encodeURIComponent(uuid.trim())}`
  );
  if (!res.success) {
    throw buildGcApiError(res, "Failed to delete KYC document");
  }
}

export async function sendGcUnderwriterEmailApi(
  payload: Record<string, any>
): Promise<any> {
  const res = await apiClient.post<any>(
    GC_PROPOSAL_ENDPOINTS.SEND_UNDERWRITER,
    payload
  );
  if (!res.success) {
    throw buildGcApiError(res, "Failed to send email to underwriter.");
  }
  return res.data;
}

export function normalizePremiumBreakdown(rawInput: any): GcPremiumBreakdown {
  const root = rawInput?.data ?? rawInput ?? {};
  const d = Array.isArray(root) ? root[0] || {} : root;
  const breakdown = d?.premium_details || d?.premium_breakdown || d;

  const base_premium = toNum(
    breakdown?.base_premium ?? breakdown?.bene_base_premium ?? breakdown?.net_base
  );
  const long_term_discount = toNum(
    breakdown?.long_term_discount ?? breakdown?.longterm_discount
  );
  const copay_adjustment = toNum(
    breakdown?.copay_adjustment ?? breakdown?.copay_discount ?? breakdown?.copay_amount
  );
  const medical_loading = toNum(
    breakdown?.medical_loading ?? breakdown?.ped_loading
  );
  const smoking_loading = toNum(breakdown?.smoking_loading);
  const tobacco_loading = toNum(
    breakdown?.tobacco_loading ?? breakdown?.gutkha_loading
  );
  const family_discount = toNum(
    breakdown?.family_discount ?? breakdown?.floater_discount
  );
  const premium_after_loading = toNum(
    breakdown?.premium_after_loading ??
      breakdown?.net_premium ??
      breakdown?.prem_without_service_tax ??
      base_premium - long_term_discount - family_discount + medical_loading + smoking_loading + tobacco_loading
  );
  const gst_rate = toNum(breakdown?.gst_rate ?? breakdown?.service_tax_rate) || 18;
  const gst_amount = toNum(
    breakdown?.gst_amount ?? breakdown?.service_tax ?? breakdown?.tax_amount
  );
  const final_premium = toNum(
    breakdown?.final_premium ??
      breakdown?.total_premium ??
      breakdown?.amount ??
      premium_after_loading + gst_amount
  );

  const rawMembers: any[] = Array.isArray(d?.members)
    ? d.members
    : Array.isArray(breakdown?.members)
      ? breakdown.members
      : [];

  const members = rawMembers
    .filter(
      (m) =>
        !m?.is_proposer_only &&
        String(m?.relation || "").toUpperCase() !== "PROPOSER"
    )
    .map((m, idx) => ({
      id: String(m?.uuid || m?.id || `prem-member-${idx}`),
      name:
        [m?.first_name, m?.middle_name, m?.last_name]
          .filter(Boolean)
          .join(" ")
          .trim() ||
        String(m?.full_name || m?.insured_name || m?.name || `Member ${idx + 1}`),
      relation: String(m?.relation || "SELF").toUpperCase(),
      age: String(m?.age ?? "—"),
      sum_insured: toNum(m?.sum_insured),
      premium: toNum(m?.premium ?? m?.per_person_premium ?? m?.member_premium),
    }));

  return {
    base_premium,
    long_term_discount,
    copay_adjustment,
    medical_loading,
    smoking_loading,
    tobacco_loading,
    family_discount,
    premium_after_loading,
    gst_rate,
    gst_amount,
    final_premium,
    members,
  };
}

export async function calculateGcPremium(
  policyUuid: string
): Promise<GcPremiumBreakdown> {
  let res = await apiClient.post<any>(
    GC_PROPOSAL_ENDPOINTS.CALCULATE_PREMIUM(policyUuid)
  );

  if (!res.success && (res.statusCode === 404 || res.statusCode === 405)) {
    res = await apiClient.post<any>(
      GC_PROPOSAL_ENDPOINTS.CALCULATE_PREMIUM_ALT(policyUuid)
    );
  }

  if (!res.success && (res.statusCode === 404 || res.statusCode === 405)) {
    res = await apiClient.post<any>(
      `${GC_PROPOSAL_ENDPOINTS.POLICY_BASE}/${encodeURIComponent(policyUuid)}`,
      { step: "5" }
    );
  }

  if (!res.success) {
    throw buildGcApiError(
      res,
      "Failed to calculate proposal premium. Check member details."
    );
  }

  return normalizePremiumBreakdown(res.data);
}

export async function fetchGcCkycStatusAndLink(
  policyUuid: string
): Promise<GcCkycState> {
  const statusRes = await apiClient.get<any>(
    GC_PROPOSAL_ENDPOINTS.CKYC_STATUS(policyUuid)
  );

  const d = statusRes.data?.data ?? statusRes.data ?? {};
  const verified = Boolean(
    d?.verified ||
      d?.is_ckyc_verified ||
      String(d?.ckyc_status || d?.status || "").toUpperCase() === "VERIFIED" ||
      String(d?.ckyc_status || "").toUpperCase() === "COMPLETED"
  );

  let kycUrl = String(d?.kyc_url || d?.ckyc_url || d?.link || "").trim();

  if (!verified && !kycUrl) {
    const linkRes = await apiClient.get<any>(
      GC_PROPOSAL_ENDPOINTS.CKYC_LINK(policyUuid)
    );
    const ld = linkRes.data?.data ?? linkRes.data ?? {};
    kycUrl = String(ld?.kyc_url || ld?.ckyc_url || ld?.link || ld?.url || "").trim();
  }

  return {
    verified,
    status: verified ? "VERIFIED" : kycUrl ? "PENDING" : "NOT_STARTED",
    ckyc_number: d?.ckyc_number ? String(d.ckyc_number) : undefined,
    kyc_url: kycUrl || undefined,
    message: d?.message || statusRes.message || undefined,
  };
}

export async function runGcPreCrtValidation(policyUuid: string): Promise<any> {
  let res = await apiClient.post<any>(GC_PROPOSAL_ENDPOINTS.PRE_CRT(policyUuid));

  if (!res.success && (res.statusCode === 404 || res.statusCode === 405)) {
    res = await apiClient.post<any>(
      GC_PROPOSAL_ENDPOINTS.PRE_CRT_ALT(policyUuid)
    );
  }

  if (!res.success) {
    throw buildGcApiError(
      res,
      "PRE-CRT validation failed. Please review proposal details."
    );
  }

  return res.data;
}

export async function generateGcPayuPaymentLink(payload: {
  policy_uuid: string;
  amount: number;
  customer_name: string;
  email: string;
  mobile: string;
}): Promise<GcPayuLinkState> {
  const res = await apiClient.post<any>(GC_PROPOSAL_ENDPOINTS.PAYU_LINK, payload);
  if (!res.success) {
    throw buildGcApiError(res, "Failed to generate PayU payment link.");
  }

  const d = res.data?.data ?? res.data ?? {};
  return {
    link_url: String(d?.payment_link || d?.link || d?.url || "").trim(),
    status: "ISSUED",
    expires_at: d?.expires_at || d?.expiry_time || undefined,
  };
}

export async function initiateGcPayuGateway(policyUuid: string): Promise<string> {
  const res = await apiClient.post<any>(
    GC_PROPOSAL_ENDPOINTS.PAYU_GATEWAY(policyUuid)
  );
  if (!res.success) {
    throw buildGcApiError(res, "Failed to initiate PayU gateway.");
  }
  const d = res.data?.data ?? res.data ?? {};
  const url = String(d?.payment_url || d?.gateway_url || d?.url || "").trim();
  if (!url) {
    throw new Error("Payment gateway URL was not returned.");
  }
  return url;
}

export async function fetchGcPaymentStatus(policyUuid: string): Promise<{
  status: "PENDING" | "SUCCESS" | "FAILED";
  link_state?: Partial<GcPayuLinkState>;
  receipt?: GcPaymentReceipt;
}> {
  const res = await apiClient.get<any>(GC_PROPOSAL_ENDPOINTS.PAYU_LINK_DETAILS, {
    params: { policy_uuid: policyUuid },
  });

  if (!res.success) {
    return { status: "PENDING" };
  }

  const d = res.data?.data ?? res.data ?? {};
  const rawSt = String(d?.payment_status || d?.status || "").toUpperCase();
  const isSuccess =
    rawSt === "SUCCESS" || rawSt === "PAID" || rawSt === "COMPLETED";
  const isFailed = rawSt === "FAILED" || rawSt === "FAILURE";

  const rawLinkStatus = String(d?.link_status || "").toUpperCase();
  const linkStatus: GcPayuLinkState["status"] =
    rawLinkStatus === "CONSUMED" || isSuccess
      ? "CONSUMED"
      : rawLinkStatus === "EXPIRED"
        ? "EXPIRED"
        : d?.payment_link || d?.link
          ? "ISSUED"
          : "NOT_ISSUED";

  return {
    status: isSuccess ? "SUCCESS" : isFailed ? "FAILED" : "PENDING",
    link_state: {
      link_url: String(d?.payment_link || d?.link || "").trim(),
      status: linkStatus,
      expires_at: d?.expires_at || d?.expiry_time || undefined,
    },
    receipt: isSuccess
      ? {
          customer_name: String(d?.customer_name || d?.client_name || "—"),
          transaction_id: String(d?.transaction_id || d?.txnid || "—"),
          amount: toNum(d?.amount),
          proposal_number: String(d?.proposal_number || d?.unique_code || "—"),
          gateway_id: String(d?.gateway_id || d?.mihpayid || d?.payment_id || "—"),
          payment_mode:
            String(d?.payment_mode || "").toUpperCase() === "FIBE"
              ? "FIBE"
              : "PAYU",
          paid_at: String(d?.paid_at || d?.updated_at || new Date().toISOString()),
        }
      : undefined,
  };
}

export async function submitGcFibeApplication(
  policyUuid: string,
  values: GcFibeApplicationValues
): Promise<any> {
  const res = await apiClient.post<any>(GC_PROPOSAL_ENDPOINTS.FIBE_CREATE, {
    policy_uuid: policyUuid,
    ...values,
  });
  if (!res.success) {
    throw buildGcApiError(res, "Failed to submit Fibe EMI application.");
  }
  return res.data;
}

export async function verifyGcFibeStatus(policyUuid: string): Promise<{
  status: "PENDING" | "SUCCESS" | "DISBURSED" | "REJECTED";
  message?: string;
  receipt?: GcPaymentReceipt;
}> {
  const res = await apiClient.get<any>(GC_PROPOSAL_ENDPOINTS.FIBE_STATUS, {
    params: { policy_uuid: policyUuid },
  });
  if (!res.success) {
    throw buildGcApiError(res, "Failed to check Fibe loan status.");
  }
  const d = res.data?.data ?? res.data ?? {};
  const rawSt = String(d?.loan_status || d?.payment_status || d?.status || "").toUpperCase();
  if (rawSt === "DISBURSED" || rawSt === "SUCCESS" || rawSt === "APPROVED") {
    return {
      status: rawSt === "DISBURSED" ? "DISBURSED" : "SUCCESS",
      message: d?.message,
      receipt: {
        customer_name: String(d?.customer_name || d?.applicant_name || "—"),
        transaction_id: String(d?.transaction_id || d?.loan_id || "—"),
        amount: toNum(d?.amount),
        proposal_number: String(d?.proposal_number || "—"),
        gateway_id: String(d?.fibe_id || d?.loan_id || "FIBE"),
        payment_mode: "FIBE",
        paid_at: String(d?.updated_at || new Date().toISOString()),
      },
    };
  }
  if (rawSt === "REJECTED" || rawSt === "FAILED") {
    return { status: "REJECTED", message: d?.message || "Loan application rejected." };
  }
  return { status: "PENDING", message: d?.message || "Loan verification in progress." };
}

export async function issueGcPolicyApi(
  policyUuid: string
): Promise<GcPolicyIssuanceResult> {
  let res = await apiClient.post<any>(
    GC_PROPOSAL_ENDPOINTS.ISSUE_POLICY(policyUuid)
  );

  if (!res.success && (res.statusCode === 404 || res.statusCode === 405)) {
    res = await apiClient.post<any>(
      `${GC_PROPOSAL_ENDPOINTS.POLICY_BASE}/${encodeURIComponent(policyUuid)}`,
      { step: "9" }
    );
  }

  if (!res.success) {
    throw buildGcApiError(res, "Policy issuance failed.");
  }

  const root = res.data?.data ?? res.data ?? {};
  const d = Array.isArray(root) ? root[0] || {} : root;

  return {
    policy_number: String(
      d?.policy_number || d?.policy_no || "ISSUED"
    ).trim(),
    policy_pdf_url: String(
      d?.policy_pdf || d?.pdf_url || d?.aws_path || ""
    ).trim() || undefined,
    issued_at: String(d?.issued_at || d?.login_date || new Date().toISOString()),
    start_date: d?.policy_start_date ? String(d.policy_start_date) : undefined,
    end_date: d?.policy_end_date ? String(d.policy_end_date) : undefined,
    client_name: d?.client_name ? String(d.client_name) : undefined,
    premium: toNum(d?.amount ?? d?.total_premium) || undefined,
  };
}

export async function downloadGcPolicyPdf(
  policyUuid: string,
  directUrl?: string
) {
  if (directUrl) {
    window.open(directUrl, "_blank", "noopener,noreferrer");
    return;
  }

  const res = await apiClient.get<any>(GC_PROPOSAL_ENDPOINTS.DOWNLOAD_PDF, {
    params: { policy_uuid: policyUuid },
  });
  const d = res.data?.data ?? res.data ?? {};
  const url = String(d?.pdf_url || d?.aws_path || d?.url || "").trim();
  if (!url) {
    throw new Error(res.message || "Policy PDF is not available yet.");
  }
  window.open(url, "_blank", "noopener,noreferrer");
}

/* -------------------------------------------------------------------------- */
/* TanStack React Query Hooks                                                  */
/* -------------------------------------------------------------------------- */

export function useGcProposalQuery(policyUuid: string, enabled = true) {
  return useQuery({
    queryKey: ["gc-proposal", policyUuid],
    enabled: Boolean(policyUuid) && enabled,
    queryFn: () => getGcProposalById(policyUuid),
  });
}

export function useSaveGcProposalStepMutation(policyUuid: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: Record<string, any>) =>
      saveGcProposalStep(policyUuid, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["gc-proposal", policyUuid],
      });
      void queryClient.invalidateQueries({ queryKey: ["policies"] });
    },
  });
}

export function useGcProposalGroupsQuery(search = "", enabled = true) {
  return useQuery({
    queryKey: ["gc-proposal", "groups", search.trim()],
    enabled,
    staleTime: 60 * 1000,
    queryFn: () => getGroupList(search),
  });
}

export function useGcProposalAgenciesQuery() {
  return useQuery({
    queryKey: ["gc-proposal", "agencies"],
    staleTime: 5 * 60 * 1000,
    queryFn: () => getAgencies(1, 200, "ACTIVE"),
  });
}

export function useGcUploadKycMutation() {
  return useMutation({
    mutationFn: ({
      file,
      docType,
    }: {
      file: File;
      docType: GcKycDocType;
    }) => uploadGcKycDocument(file, docType),
  });
}

export function useGcDeleteKycMutation() {
  return useMutation({
    mutationFn: (uuid: string) => deleteGcKycDocument(uuid),
  });
}

export function useGcSendUnderwriterEmailMutation() {
  return useMutation({
    mutationFn: (payload: Record<string, any>) =>
      sendGcUnderwriterEmailApi(payload),
  });
}

export function useGcCalculatePremiumMutation(policyUuid: string) {
  return useMutation({
    mutationFn: () => calculateGcPremium(policyUuid),
  });
}

export function useGcCkycCheckMutation(policyUuid: string) {
  return useMutation({
    mutationFn: () => fetchGcCkycStatusAndLink(policyUuid),
  });
}

export function useGcPreCrtMutation(policyUuid: string) {
  return useMutation({
    mutationFn: () => runGcPreCrtValidation(policyUuid),
  });
}

export function useGcPayuLinkMutation() {
  return useMutation({
    mutationFn: generateGcPayuPaymentLink,
  });
}

export function useGcPayuGatewayMutation(policyUuid: string) {
  return useMutation({
    mutationFn: () => initiateGcPayuGateway(policyUuid),
  });
}

export function useGcPaymentStatusQuery(
  policyUuid: string,
  enabled = false
) {
  return useQuery({
    queryKey: ["gc-proposal", "payment-status", policyUuid],
    enabled: Boolean(policyUuid) && enabled,
    refetchInterval: enabled ? 5000 : false,
    queryFn: () => fetchGcPaymentStatus(policyUuid),
  });
}

export function useGcFibeApplyMutation(policyUuid: string) {
  return useMutation({
    mutationFn: (values: GcFibeApplicationValues) =>
      submitGcFibeApplication(policyUuid, values),
  });
}

export function useGcFibeStatusMutation(policyUuid: string) {
  return useMutation({
    mutationFn: () => verifyGcFibeStatus(policyUuid),
  });
}

export function useGcIssuePolicyMutation(policyUuid: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => issueGcPolicyApi(policyUuid),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["gc-proposal", policyUuid],
      });
      void queryClient.invalidateQueries({ queryKey: ["policies"] });
      void queryClient.invalidateQueries({ queryKey: ["policyCardsCount"] });
    },
  });
}
