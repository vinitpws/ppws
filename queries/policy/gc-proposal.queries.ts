import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { APP_ENV } from "@/lib/config/env";
import { GC_PROPOSAL_ENDPOINTS } from "@/lib/api/endpoints/gc-proposal.endpoints";
import { getAgencies } from "@/queries/master/agency.queries";
import { mapProposalApiToRecord } from "@/components/policy/gc/gc-proposal.utils";
import {
  extractFibeReceiptSummary,
  type FibeReceiptSummary,
} from "@/helpers/fibePayment.utils";
import type {
  GcCkycState,
  GcFibeApplicationValues,
  GcPaymentReceipt,
  GcPayuLinkState,
  GcPayuPayInfo,
  GcPolicyIssuanceResult,
  GcPremiumBreakdown,
  GcProposalRecord,
  GcPublicPayuLinkStatus,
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
    {
      company_type: "GENERALI_CENTRAL",
      ...payload,
    }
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
    {
      company_type: "GENERALI_CENTRAL",
      ...payload,
    }
  );
  if (!res.success) {
    throw buildGcApiError(res, "Failed to send email to underwriter.");
  }
  return res.data;
}

function unwrapGcScalar(val: unknown): string {
  if (Array.isArray(val)) {
    return val.length > 0 && val[0] != null ? String(val[0]) : "";
  }
  return val != null ? String(val) : "";
}

function unwrapGcNum(val: unknown): number {
  return toNum(unwrapGcScalar(val));
}

export function normalizePremiumBreakdown(rawInput: any): GcPremiumBreakdown {
  const outerLayer = rawInput?.data ?? rawInput ?? {};
  const innerData = outerLayer?.data ?? outerLayer;
  const d = Array.isArray(innerData) ? innerData[0] || {} : innerData;

  const outputRes = Array.isArray(d?.OutputRes)
    ? d.OutputRes[0] || null
    : d?.OutputRes || null;
  const inputParams = Array.isArray(d?.InputParameters)
    ? d.InputParameters[0] || {}
    : d?.InputParameters || {};

  // Handle Generali Central XML-to-JSON response format (InputParameters + OutputRes)
  if (outputRes) {
    const errorMsg = unwrapGcScalar(outputRes?.ErrorMsg).trim();
    if (errorMsg) {
      throw new GcApiError(errorMsg);
    }

    const beneficiaryContainer = Array.isArray(inputParams?.BeneficiaryDetails)
      ? inputParams.BeneficiaryDetails[0] || {}
      : inputParams?.BeneficiaryDetails || {};
    const gcMembers: any[] = Array.isArray(beneficiaryContainer?.Member)
      ? beneficiaryContainer.Member
      : [];

    const base_premium = unwrapGcNum(
      outputRes?.BasePremium ?? outputRes?.TermPremium
    );
    const long_term_discount = unwrapGcNum(outputRes?.LngTrmDisc);
    const smoking_loading = unwrapGcNum(outputRes?.SmokingLoading);
    const tobacco_loading = unwrapGcNum(outputRes?.GutkhaLoading);
    const family_discount =
      gcMembers.reduce(
        (sum, m) => sum + unwrapGcNum(m?.FloaterDiscount),
        0
      ) || unwrapGcNum(outputRes?.FloaterDiscount);
    const medical_loading = gcMembers.reduce(
      (sum, m) =>
        sum +
        unwrapGcNum(m?.BMILoadAmount) +
        unwrapGcNum(m?.MedicalLoading),
      0
    );
    const copay_adjustment = unwrapGcNum(
      outputRes?.CopayDiscount ?? outputRes?.CopayAdjustment
    );
    const premium_after_loading =
      unwrapGcNum(outputRes?.PremWithLoad ?? outputRes?.PremWithoutServTax) ||
      base_premium -
        long_term_discount -
        family_discount +
        medical_loading +
        smoking_loading +
        tobacco_loading;

    const rawTaxRate = unwrapGcScalar(outputRes?.ServiceTaxRate).trim();
    const gst_rate = rawTaxRate !== "" ? toNum(rawTaxRate) : 18;
    const gst_amount = unwrapGcNum(outputRes?.ServiceTax);
    const final_premium =
      unwrapGcNum(outputRes?.PremWithServTax) ||
      unwrapGcNum(outputRes?.PremiumAmt) ||
      premium_after_loading + gst_amount;

    const members = gcMembers
      .filter(
        (m) => unwrapGcScalar(m?.Relation).trim().toUpperCase() !== "PROPOSER"
      )
      .map((m, idx) => ({
        id: unwrapGcScalar(m?.MemberId).trim() || `prem-member-${idx}`,
        name:
          unwrapGcScalar(m?.InsuredName).replace(/\s+/g, " ").trim() ||
          `Member ${idx + 1}`,
        relation: unwrapGcScalar(m?.Relation).trim().toUpperCase() || "SELF",
        age: unwrapGcScalar(m?.Age).trim() || "—",
        sum_insured: unwrapGcNum(m?.SumInsured),
        premium: unwrapGcNum(m?.PerPersonPremium ?? m?.BeneBasePremium),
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
  const rawFlatTaxRate = breakdown?.gst_rate ?? breakdown?.service_tax_rate;
  const gst_rate =
    rawFlatTaxRate !== undefined && rawFlatTaxRate !== null && String(rawFlatTaxRate).trim() !== ""
      ? toNum(rawFlatTaxRate)
      : 18;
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
  const payload = {
    step: "5",
    company_type: "GENERALI_CENTRAL",
    policy_uuid: policyUuid,
  };

  let res = await apiClient.post<any>(
    GC_PROPOSAL_ENDPOINTS.CALCULATE_PREMIUM(policyUuid),
    payload
  );

  if (!res.success && (res.statusCode === 404 || res.statusCode === 405)) {
    res = await apiClient.post<any>(
      GC_PROPOSAL_ENDPOINTS.CALCULATE_PREMIUM_ALT(policyUuid),
      payload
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
  const res = await apiClient.post<any>(
    GC_PROPOSAL_ENDPOINTS.CKYC_STATUS(policyUuid),
    {
      step: "6",
      company_type: "GENERALI_CENTRAL",
    }
  );

  if (!res.success) {
    throw buildGcApiError(res, "Unable to fetch CKYC details.");
  }

  const rawD = res.data?.data ?? res.data ?? {};
  const d = Array.isArray(rawD) ? rawD[0] || {} : rawD;
  const kycData = d?.kyc_data ?? d;

  const verified = Boolean(
    kycData?.is_kyc_done === true ||
      d?.is_kyc_done === true ||
      d?.verified === true ||
      d?.is_ckyc_verified === true ||
      d?.ckyc_verified === true ||
      String(
        kycData?.ckyc_status || d?.ckyc_status || d?.ckyc?.status || ""
      ).toUpperCase() === "VERIFIED" ||
      String(
        kycData?.ckyc_status || d?.ckyc_status || d?.ckyc?.status || ""
      ).toUpperCase() === "COMPLETED"
  );

  const kycUrl = String(
    kycData?.url ||
      kycData?.kyc_url ||
      d?.kyc_url ||
      d?.ckyc_url ||
      d?.url ||
      d?.link ||
      ""
  ).trim();

  const proposalId = String(
    kycData?.proposal_id ||
      d?.proposal_id ||
      d?.proposal_number ||
      d?.unique_code ||
      ""
  ).trim();

  const ckycNumber =
    kycData?.ckyc_number || d?.ckyc_number || d?.ckyc_no || d?.ckyc?.ckyc_number;

  return {
    verified,
    status: verified ? "VERIFIED" : kycUrl ? "PENDING" : "NOT_STARTED",
    ckyc_number: ckycNumber ? String(ckycNumber) : undefined,
    kyc_url: kycUrl || undefined,
    proposal_id: proposalId || undefined,
    message: d?.message || res.message || undefined,
  };
}

export async function runGcPreCrtValidation(policyUuid: string): Promise<any> {
  const payload = {
    step: "7",
    company_type: "GENERALI_CENTRAL",
    policy_uuid: policyUuid,
  };
  let res = await apiClient.post<any>(
    GC_PROPOSAL_ENDPOINTS.PRE_CRT(policyUuid),
    payload
  );

  if (!res.success && (res.statusCode === 404 || res.statusCode === 405)) {
    res = await apiClient.post<any>(
      GC_PROPOSAL_ENDPOINTS.PRE_CRT_ALT(policyUuid),
      payload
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

export function extractPayuPayInfo(rawInput: any): GcPayuPayInfo | null {
  const firstLayer = rawInput?.data ?? rawInput ?? {};
  const secondLayer = firstLayer?.data ?? firstLayer;
  const d1 = Array.isArray(firstLayer) ? firstLayer[0] || {} : firstLayer;
  const d2 = Array.isArray(secondLayer) ? secondLayer[0] || {} : secondLayer;

  // Unwrap pay_info safely across direct body or Axios-wrapped response shapes
  const info =
    rawInput?.data?.data?.pay_info ??
    rawInput?.data?.pay_info ??
    rawInput?.pay_info ??
    d2?.pay_info ??
    d1?.pay_info ??
    d2 ??
    d1;

  if (!info || typeof info !== "object") return null;

  const parentData =
    d2 && typeof d2 === "object"
      ? d2
      : d1 && typeof d1 === "object"
        ? d1
        : {};

  const resolvedCheckSum = String(
    info?.CheckSum ??
      info?.checkSum ??
      info?.checksum ??
      info?.check_sum ??
      info?.Checksum ??
      parentData?.CheckSum ??
      parentData?.checkSum ??
      parentData?.checksum ??
      parentData?.check_sum ??
      parentData?.Checksum ??
      rawInput?.data?.CheckSum ??
      rawInput?.data?.checkSum ??
      rawInput?.CheckSum ??
      ""
  ).trim();

  const resolvedPaymentLink = String(
    info?.paymentLink ??
      info?.payment_link ??
      parentData?.paymentLink ??
      ""
  ).trim();

  const resolvedTxnId = String(
    info?.TransactionID ??
      info?.transaction_id ??
      info?.txnid ??
      info?.TID ??
      ""
  ).trim();

  const resolvedProposalNo = String(
    info?.ProposalNumber ??
      info?.proposal_number ??
      info?.proposalNo ??
      ""
  ).trim();

  const hasPayuFields = Boolean(
    resolvedTxnId ||
      resolvedProposalNo ||
      resolvedCheckSum ||
      resolvedPaymentLink
  );
  if (!hasPayuFields) return null;

  return {
    TransactionID: resolvedTxnId,
    PaymentOption: String(
      info?.PaymentOption ?? info?.payment_option ?? ""
    ).trim(),
    ResponseURL: String(info?.ResponseURL ?? info?.response_url ?? "").trim(),
    ProposalNumber: resolvedProposalNo,
    PremiumAmount: String(
      info?.PremiumAmount ?? info?.premium_amount ?? info?.amount ?? ""
    ).trim(),
    UserIdentifier: String(
      info?.UserIdentifier ?? info?.user_identifier ?? ""
    ).trim(),
    UserId: String(info?.UserId ?? info?.user_id ?? "").trim(),
    FirstName: String(info?.FirstName ?? info?.first_name ?? "").trim(),
    LastName: String(info?.LastName ?? info?.last_name ?? "").trim(),
    Mobile: String(info?.Mobile ?? info?.mobile ?? info?.mobile_number ?? "").trim(),
    Email: String(info?.Email ?? info?.email ?? info?.email_address ?? "").trim(),
    Vendor: String(info?.Vendor ?? info?.vendor ?? "").trim(),
    CheckSum: resolvedCheckSum,
    GatewayURL:
      info?.GatewayURL || info?.gateway_url || info?.gatewayUrl
        ? String(info?.GatewayURL ?? info?.gateway_url ?? info?.gatewayUrl).trim()
        : undefined,
    paymentLink: resolvedPaymentLink || undefined,
  };
}

export async function initiateGcPayuDirectCheckout(
  policyUuid: string
): Promise<{
  payInfo: GcPayuPayInfo | null;
  fallbackUrl?: string;
  serverMessage?: string;
  responseKeys?: string[];
  infoKeys?: string[];
}> {
  const res = await apiClient.post<any>(
    GC_PROPOSAL_ENDPOINTS.PAYU_GATEWAY(policyUuid),
    {
      step: "8",
      company_type: "GENERALI_CENTRAL",
      payment_type: "PAYU",
    }
  );
  if (!res.success) {
    throw buildGcApiError(res, "Failed to initiate PayU gateway.");
  }

  const payInfo = extractPayuPayInfo(res);
  const rawD = res?.data?.data ?? res?.data ?? {};
  const d = Array.isArray(rawD) ? rawD[0] || {} : rawD;
  const rawInfo =
    res?.data?.data?.pay_info ??
    res?.data?.pay_info ??
    (res as any)?.pay_info ??
    d?.pay_info ??
    d;

  const fallbackUrl = String(
    d?.payment_url ||
      d?.gateway_url ||
      d?.payu_url ||
      d?.payment_link ||
      d?.link ||
      d?.url ||
      ""
  ).trim();

  if (!payInfo && !fallbackUrl) {
    throw new Error(
      res?.message ||
        res?.data?.message ||
        "PayU checkout parameters were not returned."
    );
  }

  return {
    payInfo,
    fallbackUrl: fallbackUrl || undefined,
    serverMessage:
      String(res?.message || res?.data?.message || "").trim() || undefined,
    responseKeys: Object.keys(res?.data || res || {}),
    infoKeys:
      rawInfo && typeof rawInfo === "object" ? Object.keys(rawInfo) : [],
  };
}

export async function confirmGcPayuDirectPayment(
  policyUuid: string
): Promise<GcProposalRecord> {
  const res = await apiClient.post<any>(
    GC_PROPOSAL_ENDPOINTS.PAYU_GATEWAY(policyUuid),
    {
      step: "8",
      company_type: "GENERALI_CENTRAL",
      payment_status: "success",
      payment_type: "PAYU",
    }
  );

  if (!res.success) {
    throw buildGcApiError(res, "Failed to confirm PayU payment.");
  }

  return getGcProposalById(policyUuid);
}

export async function generateGcPayuShareLink(
  policyUuid: string
): Promise<GcPayuLinkState> {
  const res = await apiClient.post<any>(
    GC_PROPOSAL_ENDPOINTS.PAYU_GATEWAY(policyUuid),
    {
      step: "8",
      company_type: "GENERALI_CENTRAL",
      payment_type: "PAYU",
      isSharedlink: true,
    }
  );

  if (!res.success) {
    throw buildGcApiError(res, "Failed to generate shareable payment link.");
  }

  const payInfo = extractPayuPayInfo(res);
  const rawD = res.data?.data ?? res.data ?? {};
  const d = Array.isArray(rawD) ? rawD[0] || {} : rawD;
  const rawSegment = String(
    payInfo?.paymentLink ||
      d?.pay_info?.paymentLink ||
      d?.paymentLink ||
      d?.payment_link ||
      d?.link ||
      ""
  ).trim();

  if (!rawSegment) {
    throw new Error("Shareable payment link was not returned by server.");
  }

  const baseFrontend = APP_ENV.frontendUrl.replace(/\/$/, "");
  const linkUrl = /^https?:\/\//i.test(rawSegment)
    ? rawSegment
    : `${baseFrontend}/payupayment/${encodeURIComponent(policyUuid)}${
        rawSegment.startsWith("/") || rawSegment.startsWith("?")
          ? rawSegment
          : `/${rawSegment}`
      }`;

  // Fetch policy / link details to get authoritative link_expires_at & link_status
  let expiresAt: string | undefined =
    d?.link_expires_at || d?.expires_at || d?.expiry_time || undefined;
  let linkStatus: GcPayuLinkState["status"] = "ISSUED";

  try {
    const [policyDetails, linkDetails] = await Promise.all([
      getGcProposalById(policyUuid).catch(() => null),
      fetchGcPaymentStatus(policyUuid).catch(() => null),
    ]);
    const policyExpires = policyDetails?.raw?.link_expires_at;
    expiresAt =
      linkDetails?.link_state?.expires_at || policyExpires || expiresAt;
    const resolvedSt = String(
      linkDetails?.link_state?.status ||
        policyDetails?.raw?.link_status ||
        "ISSUED"
    ).toUpperCase();
    if (resolvedSt === "CONSUMED") linkStatus = "CONSUMED";
    else if (resolvedSt === "EXPIRED") linkStatus = "EXPIRED";
  } catch {
    // Proceed with default ISSUED state and whatever expiresAt was returned
  }

  return {
    link_url: linkUrl,
    status: linkStatus,
    expires_at: expiresAt,
  };
}

export async function generateGcPayuPaymentLink(payload: {
  policy_uuid: string;
  amount: number;
  customer_name: string;
  email: string;
  mobile: string;
}): Promise<GcPayuLinkState> {
  return generateGcPayuShareLink(payload.policy_uuid);
}

export async function initiateGcPayuGateway(policyUuid: string): Promise<string> {
  const { fallbackUrl } = await initiateGcPayuDirectCheckout(policyUuid);
  if (!fallbackUrl) {
    throw new Error("Payment gateway URL was not returned.");
  }
  return fallbackUrl;
}

export async function validatePublicPayuLink(params: {
  proposalId: string;
  jti: string;
  token: string;
}): Promise<GcPublicPayuLinkStatus> {
  let res = await apiClient.post<any>(
    GC_PROPOSAL_ENDPOINTS.PAYU_LINK_DETAILS,
    {
      proposalId: params.proposalId,
      proposal_id: params.proposalId,
      policy_uuid: params.proposalId,
      jwtId: params.jti,
      jti: params.jti,
      token: params.token,
    },
    { skipAuth: true }
  );

  if (!res.success && res.statusCode === 405) {
    res = await apiClient.get<any>(
      GC_PROPOSAL_ENDPOINTS.PAYU_LINK_DETAILS,
      {
        params: {
          policy_uuid: params.proposalId,
          proposal_id: params.proposalId,
          jti: params.jti,
          token: params.token,
        },
        skipAuth: true,
      }
    );
  }

  if (res.statusCode === 404) {
    return {
      link_status: "expired",
      payment_status: "PENDING",
    };
  }

  if (!res.success) {
    throw buildGcApiError(res, "Unable to validate payment link.");
  }

  const rawD = res.data?.data ?? res.data ?? {};
  const d = Array.isArray(rawD) ? rawD[0] || {} : rawD;

  const rawPaySt = String(
    d?.payment_status || d?.status || ""
  ).toUpperCase();
  const payment_status: GcPublicPayuLinkStatus["payment_status"] =
    rawPaySt === "SUCCESS" || rawPaySt === "PAID" || rawPaySt === "COMPLETED"
      ? "SUCCESS"
      : rawPaySt === "FAILED" || rawPaySt === "FAILURE"
        ? "FAILED"
        : "PENDING";

  const rawLinkSt = String(d?.link_status || "").toLowerCase();
  const link_status: GcPublicPayuLinkStatus["link_status"] =
    rawLinkSt === "consumed"
      ? "consumed"
      : rawLinkSt === "expired"
        ? "expired"
        : rawLinkSt === "invalid"
          ? "invalid"
          : "issued";

  return {
    link_status,
    payment_status,
    link_expires_at: d?.link_expires_at || d?.expires_at || undefined,
    customer_name:
      String(
        d?.customer_name ||
          d?.client_name ||
          [d?.first_name, d?.middle_name, d?.last_name]
            .filter(Boolean)
            .join(" ")
      ).trim() || undefined,
    amount:
      toNum(
        d?.amount ??
          d?.total_payable_premium ??
          d?.payment_amount ??
          d?.basic_premium
      ) || undefined,
    proposal_number:
      String(
        d?.proposal_number || d?.proposal_id || d?.unique_code || ""
      ).trim() || undefined,
    transaction_id:
      String(d?.transaction_id || d?.txnid || "").trim() || undefined,
    gateway_id:
      String(
        d?.pg_transaction_id ||
          d?.fg_transaction_id ||
          d?.gateway_id ||
          d?.mihpayid ||
          d?.payment_id ||
          ""
      ).trim() || undefined,
    paid_at: d?.payment_date || d?.paid_at || d?.updated_at || undefined,
    step: d?.step ? String(d.step) : undefined,
    raw: d,
  };
}

export async function startPublicPayuPayment(params: {
  step: string;
  token: string;
  proposalId: string;
  jti: string;
}): Promise<GcPayuPayInfo> {
  const payload = {
    step: params.step,
    company_type: "GENERALI_CENTRAL",
    company_name: "GENERALI_CENTRAL",
    payment_type: "PAYU",
    token: params.token,
    start_payment: true,
    policy_uuid: params.proposalId,
    proposal_id: params.proposalId,
    jti: params.jti,
  };

  let res = await apiClient.post<any>(
    GC_PROPOSAL_ENDPOINTS.PAYU_LINK,
    payload,
    { skipAuth: true }
  );

  if (!res.success && (res.statusCode === 404 || res.statusCode === 405)) {
    res = await apiClient.post<any>(
      GC_PROPOSAL_ENDPOINTS.PAYU_GATEWAY(params.proposalId),
      payload,
      { skipAuth: true }
    );
  }

  if (!res.success) {
    throw buildGcApiError(res, "Failed to start PayU payment.");
  }

  const payInfo = extractPayuPayInfo(res);
  if (!payInfo) {
    throw new Error(
      res?.message ||
        res?.data?.message ||
        "PayU payment parameters were not returned."
    );
  }

  if (process.env.NODE_ENV !== "production" && !payInfo.paymentLink && !payInfo.CheckSum) {
    const rawInfo =
      res?.data?.data?.pay_info ??
      res?.data?.pay_info ??
      (res as any)?.pay_info ??
      res?.data?.data ??
      res?.data;
    console.warn("[PayU Public] Missing CheckSum in initiation response", {
      dataKeys: Object.keys(res?.data || res || {}),
      infoKeys:
        rawInfo && typeof rawInfo === "object" ? Object.keys(rawInfo) : [],
      message: res?.message || res?.data?.message,
    });
  }

  return payInfo;
}

export async function confirmPublicPayuPayment(params: {
  step: string;
  token: string;
  proposalId: string;
}): Promise<any> {
  const payload = {
    step: params.step,
    company_type: "GENERALI_CENTRAL",
    company_name: "GENERALI_CENTRAL",
    confirm_payment: true,
    payment_status: "SUCCESS",
    payment_type: "PAYU",
    token: params.token,
    policy_uuid: params.proposalId,
    proposal_id: params.proposalId,
  };

  let res = await apiClient.post<any>(
    GC_PROPOSAL_ENDPOINTS.PAYU_LINK,
    payload,
    { skipAuth: true }
  );

  if (!res.success && (res.statusCode === 404 || res.statusCode === 405)) {
    res = await apiClient.post<any>(
      GC_PROPOSAL_ENDPOINTS.PAYU_GATEWAY(params.proposalId),
      payload,
      { skipAuth: true }
    );
  }

  if (!res.success) {
    throw buildGcApiError(res, "Failed to confirm payment.");
  }

  return res.data;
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
    throw buildGcApiError(res, "Unable to check PayU payment status.");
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
  fibeDetails: FibeReceiptSummary;
  raw: Record<string, any>;
  receipt?: GcPaymentReceipt;
}> {
  let res = await apiClient.post<any>(GC_PROPOSAL_ENDPOINTS.FIBE_STATUS, {
    policy_uuid: policyUuid,
    company_type: "GENERALI_CENTRAL",
  });

  if (!res.success && res.statusCode === 405) {
    res = await apiClient.get<any>(GC_PROPOSAL_ENDPOINTS.FIBE_STATUS, {
      params: { policy_uuid: policyUuid, company_type: "GENERALI_CENTRAL" },
    });
  }

  if (!res.success) {
    throw buildGcApiError(res, "Failed to check Fibe loan status.");
  }

  const root = res.data?.data ?? res.data ?? {};
  const d = Array.isArray(root) ? root[0] || {} : root;
  const fibeDetails = extractFibeReceiptSummary([d]);

  const rawSt = String(
    fibeDetails.fibeEsStatus ||
      fibeDetails.fibeOrderStatus ||
      d?.loan_status ||
      d?.payment_status ||
      d?.status ||
      ""
  )
    .trim()
    .toUpperCase();

  if (
    fibeDetails.isDisbursed ||
    rawSt === "ES_DISBURSED" ||
    rawSt === "DISBURSED" ||
    rawSt === "SUCCESS" ||
    rawSt === "APPROVED"
  ) {
    const isDisbursed =
      fibeDetails.isDisbursed ||
      rawSt === "ES_DISBURSED" ||
      rawSt === "DISBURSED";
    return {
      status: isDisbursed ? "DISBURSED" : "SUCCESS",
      message: d?.message || res.message,
      fibeDetails,
      raw: d,
      receipt: {
        customer_name: String(d?.customer_name || d?.applicant_name || "—"),
        transaction_id:
          fibeDetails.transactionId ||
          fibeDetails.loanId ||
          String(d?.transaction_id || d?.loan_id || "—"),
        amount: toNum(d?.amount || fibeDetails.premiumAmount),
        proposal_number: String(d?.proposal_number || "—"),
        gateway_id: String(
          fibeDetails.loanId ||
            fibeDetails.orderId ||
            d?.fibe_id ||
            "FIBE"
        ),
        payment_mode: "FIBE",
        paid_at: String(
          fibeDetails.approvedOn || d?.updated_at || new Date().toISOString()
        ),
        fibe_details: fibeDetails,
      },
    };
  }
  if (rawSt === "REJECTED" || rawSt === "REJECT" || rawSt === "FAILED") {
    return {
      status: "REJECTED",
      message: d?.message || "Loan application rejected.",
      fibeDetails,
      raw: d,
    };
  }
  return {
    status: "PENDING",
    message: d?.message || "Loan verification in progress.",
    fibeDetails,
    raw: d,
  };
}

export async function issueGcPolicyApi(
  policyUuid: string
): Promise<GcPolicyIssuanceResult> {
  const res = await apiClient.post<any>(
    GC_PROPOSAL_ENDPOINTS.ISSUE_POLICY(policyUuid),
    { step: "9", company_type: "GENERALI_CENTRAL" }
  );

  if (!res.success) {
    throw buildGcApiError(res, "Policy issuance failed.");
  }

  const root = res.data?.data ?? res.data ?? {};
  const d = Array.isArray(root) ? root[0] || {} : root;

  return {
    policy_number: String(
      d?.policy_number || d?.policy_no || d?.PolicyNo || ""
    ).trim(),
    policy_pdf_url: String(
      d?.policy_pdf || d?.pdf_url || d?.aws_path || ""
    ).trim() || undefined,
    issued_at: String(d?.issued_at || d?.login_date || new Date().toISOString()),
    start_date: d?.policy_start_date ? String(d.policy_start_date) : undefined,
    end_date: d?.policy_end_date ? String(d.policy_end_date) : undefined,
    client_name: d?.client_name ? String(d.client_name) : undefined,
    premium: toNum(d?.amount ?? d?.total_premium) || undefined,
    message: String(d?.message || res.message || "").trim() || undefined,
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
    refetchOnMount: "always",
  });
}

export function useSaveGcProposalStepMutation(policyUuid: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: Record<string, any>) =>
      saveGcProposalStep(policyUuid, payload),
    onSuccess: () => {
      // Mark cached proposal stale without triggering an active GET while the wizard holds local state
      void queryClient.invalidateQueries({
        queryKey: ["gc-proposal", policyUuid],
        refetchType: "none",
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
  _enabled = false
) {
  return useQuery({
    queryKey: ["gc-proposal", "payment-status", policyUuid],
    enabled: false,
    refetchInterval: false,
    queryFn: () => fetchGcPaymentStatus(policyUuid),
  });
}

export function useGcPayuStatusMutation(policyUuid: string) {
  return useMutation({
    mutationFn: () => fetchGcPaymentStatus(policyUuid),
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
        refetchType: "none",
      });
      void queryClient.invalidateQueries({ queryKey: ["policies"] });
      void queryClient.invalidateQueries({ queryKey: ["policyCardsCount"] });
    },
  });
}
