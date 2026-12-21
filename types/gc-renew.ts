import type {
  GcCkycState,
  GcPaymentReceipt,
  GcPolicyIssuanceResult,
  GcProposalRecord,
  GcStep41Values,
  GcStep4MemberValues,
} from "@/types/gc-proposal";

export type GcRenewStandardStep = 1 | 2 | 3 | 4;
export type GcRenewManualStep = 1 | 2 | 3 | 4 | "4.1" | 5;
export type GcRenewViewStep = 1 | 2 | 3 | 4 | "4.1" | 5;

export type GcRenewZone = "" | "Zone1" | "Zone2";

export interface GcRenewStep41Values extends GcStep41Values {
  basic_premium: string;
}

export interface GcRenewSearchResult {
  policy_uuid: string;
  client_uuid?: string;
  client_member_uuid?: string;
  policy_number: string;
  end_date: string;
  mobile_number: string;
  risk_manager_uuid: string;
  ipp_type?: string;
  policy_create_by?: string;
  is_manual?: boolean;
  zone?: GcRenewZone;
  raw: Record<string, any>;
  record: GcProposalRecord;
  step41: GcRenewStep41Values;
  policyPDF?: string;
}

export interface GcRenewStandardData {
  policy_uuid: string;
  old_policy_number: string;
  new_policy_number?: string;
  end_date: string;
  mobile_number: string;
  risk_manager_uuid: string;
  zone: GcRenewZone;
  zone_decision: GcRenewZone;
  basic_premium?: number;
  gst?: number;
  total_payable_premium?: number;
  proposal_number?: string;
  raw?: Record<string, any>;
}

export type GcRenewFibeViewState =
  | "idle"
  | "fibe_loan_approved"
  | "fibe_status_pending"
  | "processing"
  | "confirming"
  | "failed"
  | "success";

export interface GcRenewParentState {
  policyUuid: string;
  clientUuid: string;
  clientMemberUuid: string;
  policyPDF: string;
  record: GcProposalRecord;
  step41: GcRenewStep41Values;
  prefilledFields: Set<string>;
  standardData: GcRenewStandardData;
  ckyc: GcCkycState;
  paymentReceipt: GcPaymentReceipt | null;
  issuance: GcPolicyIssuanceResult | null;
}

export type GcRenewMemberRow = GcStep4MemberValues;
