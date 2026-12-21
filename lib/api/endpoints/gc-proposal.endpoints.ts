import { MASTER_ENDPOINTS } from "./master.endpoints";
import { PAYMENT_ENDPOINTS } from "./payment.endpoints";
import { POLICY_ENDPOINTS } from "./policy.endpoints";
import { QUOTATION_ENDPOINTS } from "./quotation.endpoints";
import { UPLOAD_ENDPOINTS } from "./app.endpoints";

export const GC_PROPOSAL_ENDPOINTS = {
  POLICY_BASE: POLICY_ENDPOINTS.CUSTOMER,
  GROUP_LIST: POLICY_ENDPOINTS.GROUP,
  PINCODE: MASTER_ENDPOINTS.PINCODE,
  OCCUPATION: MASTER_ENDPOINTS.OCCUPATION,
  AGENCY: MASTER_ENDPOINTS.AGENCY,
  SUB_PRODUCT: QUOTATION_ENDPOINTS.SUB_PRODUCT,
  SUM_INSURED: QUOTATION_ENDPOINTS.SUM_INSURED,
  UPLOAD: UPLOAD_ENDPOINTS.IMAGE,
  DELETE_UPLOAD: UPLOAD_ENDPOINTS.DELETE_IMAGE,
  CALCULATE_PREMIUM: (id: string) => `/policy/${encodeURIComponent(id)}`,
  CALCULATE_PREMIUM_ALT: (id: string) => `/policy/calculate_premium/${id}`,
  CKYC_STATUS: (id: string) => `/policy/${encodeURIComponent(id)}`,
  CKYC_LINK: (id: string) => `/policy/${encodeURIComponent(id)}`,
  PRE_CRT: (id: string) => `/policy/${encodeURIComponent(id)}`,
  PRE_CRT_ALT: (id: string) => `/policy/pre_crt/${id}`,
  PAYU_LINK: PAYMENT_ENDPOINTS.PAYU_PAYMENT_LINK,
  PAYU_LINK_DETAILS: PAYMENT_ENDPOINTS.PAYU_PAYMENT_LINK_DETAILS,
  PAYU_GATEWAY: (id: string) => `/policy/${encodeURIComponent(id)}`,
  FIBE_CREATE: "/policy/fibe/create",
  FIBE_STATUS: POLICY_ENDPOINTS.CHECKFIBE_STATUS,
  FIBE_DECISION: POLICY_ENDPOINTS.REJECT_LOAN,
  ISSUE_POLICY: (id: string) => `/policy/${encodeURIComponent(id)}`,
  SEND_UNDERWRITER: POLICY_ENDPOINTS.SEND_UNDERWRITER,
  DOWNLOAD_PDF: POLICY_ENDPOINTS.PDF,
} as const;
