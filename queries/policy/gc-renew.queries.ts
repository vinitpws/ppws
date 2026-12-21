import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { AUTH_ENDPOINTS } from "@/lib/api/endpoints/auth.endpoints";
import { POLICY_ENDPOINTS } from "@/lib/api/endpoints/policy.endpoints";
import { buildGcApiError } from "@/queries/policy/gc-proposal.queries";
import {
  extractPolicyPdfFromRaw,
  mapPolicyDetailsToRenewState,
} from "@/components/policy/renew/gc/gc-renew.utils";
import type { GcRenewStep41Values } from "@/types/gc-renew";
import type { GcCkycState, GcProposalRecord } from "@/types/gc-proposal";

export interface GcRenewDetailsPayload {
  raw: Record<string, any>;
  record: GcProposalRecord;
  step41: GcRenewStep41Values;
  client_uuid: string;
  client_member_uuid: string;
  policyPDF: string;
  policy_create_by: string;
  is_manual: boolean;
  raw_step: unknown;
}

export async function findGcPolicyApi(
  payload: Record<string, any>
): Promise<Record<string, any>> {
  const res = await apiClient.post<any>(POLICY_ENDPOINTS.FIND_POLICY, payload);
  if (!res.success) {
    throw buildGcApiError(res, "Policy not found. Please check policy number.");
  }
  return (res.data ?? {}) as Record<string, any>;
}

export async function renewGcPolicyApi(
  payload: Record<string, any>
): Promise<Record<string, any>> {
  const res = await apiClient.post<any>(POLICY_ENDPOINTS.RENEW_POLICY, {
    company_type: "GENERALI_CENTRAL",
    ...payload,
  });
  if (!res.success) {
    throw buildGcApiError(res, "Renewal request failed.");
  }
  return (res.data ?? {}) as Record<string, any>;
}

export async function getGcRenewDetailsApi(
  policyUuid: string
): Promise<GcRenewDetailsPayload> {
  const res = await apiClient.get<any>(
    `${POLICY_ENDPOINTS.CUSTOMER}/${encodeURIComponent(policyUuid)}`
  );
  if (!res.success || !res.data) {
    throw buildGcApiError(res, "Failed to load renewal policy details.");
  }
  return mapPolicyDetailsToRenewState(res.data, policyUuid);
}

export async function refreshGcSessionMeApi(): Promise<Record<string, any> | null> {
  const res = await apiClient.get<any>(AUTH_ENDPOINTS.GETME);
  if (!res.success) return null;
  return (res.data ?? null) as Record<string, any> | null;
}

export async function getGcRenewKycUrlApi(
  policyUuid: string
): Promise<GcCkycState> {
  const res = await apiClient.post<any>(POLICY_ENDPOINTS.RENEW_POLICY, {
    step: "2",
    company_name: "GENERALI_CENTRAL",
    company_type: "GENERALI_CENTRAL",
    policy_uuid: policyUuid,
  });
  if (!res.success) {
    throw buildGcApiError(res, "Unable to initiate CKYC verification.");
  }

  const outer = res.data?.data ?? res.data ?? {};
  const d = Array.isArray(outer) ? outer[0] || {} : outer;
  const kycData = d?.kyc_data ?? d?.ckyc_data ?? {};

  const kycUrl = String(
    d?.KYC_URL ||
      kycData?.KYC_URL ||
      kycData?.url ||
      d?.kyc_url ||
      d?.ckyc_url ||
      ""
  ).trim();

  const proposalId = String(
    d?.PROPOSAL_ID ||
      kycData?.PROPOSAL_ID ||
      kycData?.proposal_id ||
      d?.proposal_id ||
      d?.proposal_number ||
      d?.unique_code ||
      ""
  ).trim();

  const verified = Boolean(
    d?.is_kyc_done ||
      d?.is_kyc_verified ||
      d?.ckyc_verified ||
      kycData?.is_kyc_done ||
      String(d?.ckyc_status || "").toUpperCase() === "VERIFIED"
  );

  return {
    verified,
    status: verified ? "VERIFIED" : kycUrl ? "PENDING" : "NOT_STARTED",
    kyc_url: kycUrl || undefined,
    proposal_id: proposalId || undefined,
    ckyc_number: d?.ckyc_number || d?.ckyc_no ? String(d.ckyc_number || d.ckyc_no) : undefined,
    message: String(res.message || d?.message || "").trim() || undefined,
  };
}

export async function updateGcRenewLoanDecisionApi(payload: {
  policy_uuid: string;
  consent_type: "APPROVED" | "REJECT";
}): Promise<Record<string, any>> {
  const res = await apiClient.post<any>(POLICY_ENDPOINTS.REJECT_LOAN, {
    company_type: "GENERALI_CENTRAL",
    ...payload,
  });
  if (!res.success) {
    throw buildGcApiError(res, "Failed to update Fibe loan decision.");
  }
  return (res.data ?? {}) as Record<string, any>;
}

export async function checkGcRenewFibeStatusApi(
  policyUuid: string,
  companyType = "GENERALI_CENTRAL"
): Promise<{
  status: "DISBURSED" | "APPROVED" | "PENDING" | "REJECTED";
  fibe_order_status: string;
  fibe_esStatus: string;
  message?: string;
  amount?: number;
  loan_id?: string;
  transaction_id?: string;
  raw: Record<string, any>;
}> {
  let res = await apiClient.post<any>(POLICY_ENDPOINTS.CHECKFIBE_STATUS, {
    policy_uuid: policyUuid,
    company_type: companyType,
  });

  if (!res.success && res.statusCode === 405) {
    res = await apiClient.get<any>(POLICY_ENDPOINTS.CHECKFIBE_STATUS, {
      params: { policy_uuid: policyUuid, company_type: companyType },
    });
  }

  if (!res.success) {
    throw buildGcApiError(res, "Unable to check Fibe status.");
  }

  const root = res.data?.data ?? res.data ?? {};
  const d = Array.isArray(root) ? root[0] || {} : root;
  const orderSt = String(
    d?.fibe_order_status || d?.order_status || d?.loan_status || d?.status || ""
  )
    .trim()
    .toUpperCase();
  const esSt = String(d?.fibe_esStatus || d?.es_status || d?.payment_status || "")
    .trim()
    .toUpperCase();

  let status: "DISBURSED" | "APPROVED" | "PENDING" | "REJECTED" = "PENDING";
  if (
    esSt === "ES_DISBURSED" ||
    esSt === "DISBURSED" ||
    orderSt === "DISBURSED" ||
    orderSt === "SUCCESS" ||
    esSt === "SUCCESS"
  ) {
    status = "DISBURSED";
  } else if (
    orderSt === "APPROVED" ||
    orderSt === "ES_APPROVED" ||
    esSt === "ES_APPROVED" ||
    orderSt === "SANCTIONED"
  ) {
    status = "APPROVED";
  } else if (
    orderSt === "REJECTED" ||
    orderSt === "REJECT" ||
    orderSt === "FAILED" ||
    esSt === "REJECTED" ||
    esSt === "FAILED"
  ) {
    status = "REJECTED";
  }

  return {
    status,
    fibe_order_status: orderSt,
    fibe_esStatus: esSt,
    message: d?.message || res.message,
    amount: Number(d?.amount || d?.total_payable_premium || d?.payment_amount || 0) || 0,
    loan_id: String(d?.fibe_loan_id || d?.loan_id || "").trim() || undefined,
    transaction_id:
      String(d?.transaction_id || d?.fibe_transaction_id || "").trim() || undefined,
    raw: d,
  };
}

export function extractGcRenewPdfUrl(raw: Record<string, any>): string {
  return extractPolicyPdfFromRaw(raw);
}

/* -------------------------------------------------------------------------- */
/* React Query Hooks                                                          */
/* -------------------------------------------------------------------------- */

export function useGcRenewDetailsQuery(policyUuid: string, enabled = true) {
  return useQuery({
    queryKey: ["gc-renew", "details", policyUuid],
    enabled: Boolean(policyUuid) && !policyUuid.startsWith("MANUAL_") && enabled,
    queryFn: () => getGcRenewDetailsApi(policyUuid),
    staleTime: 15 * 1000,
  });
}

export function useFindGcPolicyMutation() {
  return useMutation({
    mutationFn: (payload: Record<string, any>) => findGcPolicyApi(payload),
  });
}

export function useRenewGcPolicyMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: Record<string, any>) => renewGcPolicyApi(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["policies"] });
      void queryClient.invalidateQueries({ queryKey: ["policyCardsCount"] });
    },
  });
}

export function useGcRenewKycUrlMutation() {
  return useMutation({
    mutationFn: (policyUuid: string) => getGcRenewKycUrlApi(policyUuid),
  });
}

export function useGcRenewLoanDecisionMutation() {
  return useMutation({
    mutationFn: (payload: {
      policy_uuid: string;
      consent_type: "APPROVED" | "REJECT";
    }) => updateGcRenewLoanDecisionApi(payload),
  });
}

export function useGcRenewFibeStatusMutation() {
  return useMutation({
    mutationFn: ({
      policyUuid,
      companyType = "GENERALI_CENTRAL",
    }: {
      policyUuid: string;
      companyType?: string;
    }) => checkGcRenewFibeStatusApi(policyUuid, companyType),
  });
}
