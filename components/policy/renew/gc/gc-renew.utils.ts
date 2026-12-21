import {
  createEmptyMember,
  formatDatePartsToIso,
  mapProposalApiToRecord,
  normalizeProposalInput,
  parseAnyDateToParts,
} from "@/components/policy/gc/gc-proposal.utils";
import { validateAadhaarField, validatePanField } from "@/lib/regex";
import type {
  GcRenewDetailsPayload,
} from "@/queries/policy/gc-renew.queries";
import type {
  GcRenewSearchResult,
  GcRenewStep41Values,
  GcRenewViewStep,
  GcRenewZone,
} from "@/types/gc-renew";
import type {
  GcProposalRecord,
  GcStep1ProposerValues,
  GcStep2AddressValues,
  GcStep3PlanValues,
  GcStep4MemberValues,
} from "@/types/gc-proposal";

export function parseGcRenewViewStep(
  rawStep: unknown,
  isManual: boolean
): GcRenewViewStep {
  const s = String(rawStep ?? "").trim();
  if (isManual) {
    if (s === "4.1") return "4.1";
    const n = Number(s);
    if (!Number.isFinite(n) || n <= 1) return 1;
    if (n >= 5) return 5;
    return Math.trunc(n) as GcRenewViewStep;
  }
  const n = Number(s);
  if (!Number.isFinite(n) || n <= 1) return 1;
  if (n >= 4) return 4;
  return Math.trunc(n) as GcRenewViewStep;
}

export function normalizeRenewZone(rawZone: unknown): GcRenewZone {
  const cleaned = String(rawZone ?? "")
    .trim()
    .toUpperCase()
    .replace(/[\s_-]+/g, "");
  if (cleaned === "ZONE1" || cleaned === "1" || cleaned === "Z1") return "Zone1";
  if (cleaned === "ZONE2" || cleaned === "2" || cleaned === "Z2") return "Zone2";
  return "";
}

export function extractPolicyPdfFromRaw(raw: Record<string, any>): string {
  return String(
    raw?.policy_pdf ||
      raw?.pdf_url ||
      raw?.policy_upload ||
      raw?.aws_path ||
      raw?.document_url ||
      ""
  ).trim();
}

export function normalizeIsoDateString(raw: unknown): string {
  const s = String(raw ?? "").trim();
  if (!s) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const parts = parseAnyDateToParts(s);
  if (parts.day && parts.month && parts.year) {
    return `${parts.year}-${parts.month}-${parts.day}`;
  }
  return "";
}

/**
 * Ensures member relations are uppercased and auto-fills missing primary nominees
 * (SELF <-> SPOUSE bidirectional sync, and fallback to SELF for children/parents).
 */
export function fixStep4NomineesAndRelations(
  members: GcStep4MemberValues[],
  step1?: GcStep1ProposerValues
): GcStep4MemberValues[] {
  const normalized = members.map((m) => ({
    ...m,
    relation: String(m.relation || "").trim().toUpperCase(),
    nominees: Array.isArray(m.nominees) ? [...m.nominees] : [],
  }));

  const selfMember = normalized.find((m) => m.relation === "SELF") || normalized[0];
  const spouseMember = normalized.find(
    (m) => m.relation === "SPOU" || m.relation === "SPOUSE"
  );

  const getFullName = (m?: GcStep4MemberValues) =>
    m
      ? [m.first_name, m.middle_name, m.last_name]
          .map((x) => x.trim())
          .filter(Boolean)
          .join(" ")
          .toUpperCase()
      : "";

  const selfName =
    getFullName(selfMember) ||
    [step1?.first_name, step1?.middle_name, step1?.last_name]
      .filter(Boolean)
      .join(" ")
      .toUpperCase();
  const selfDob =
    selfMember?.dob?.day ? selfMember.dob : step1?.dob || { day: "", month: "", year: "" };

  return normalized.map((m) => {
    const primary = m.nominees[0];
    const hasNominee = Boolean(
      primary &&
        (primary.nominee_name.trim() ||
          primary.nominee_relation.trim() ||
          primary.nominee_dob?.day)
    );

    if (hasNominee) {
      return m;
    }

    if (m.relation === "SELF" && spouseMember) {
      return {
        ...m,
        nominees: [
          {
            id: primary?.id || `nom-${m.id}-0`,
            nominee_name: getFullName(spouseMember),
            nominee_dob: { ...spouseMember.dob },
            nominee_relation: "SPOUSE",
          },
        ],
      };
    }

    if ((m.relation === "SPOUSE" || m.relation === "SPOU") && selfMember) {
      return {
        ...m,
        nominees: [
          {
            id: primary?.id || `nom-${m.id}-0`,
            nominee_name: selfName,
            nominee_dob: { ...selfDob },
            nominee_relation: "SPOUSE",
          },
        ],
      };
    }

    if (m.relation !== "SELF" && selfName && selfDob.day) {
      return {
        ...m,
        nominees: [
          {
            id: primary?.id || `nom-${m.id}-0`,
            nominee_name: selfName,
            nominee_dob: { ...selfDob },
            nominee_relation: "",
          },
        ],
      };
    }

    return m;
  });
}

export function buildPrefilledFieldsSet(record: GcProposalRecord): Set<string> {
  const fields = new Set<string>();
  const s1 = record.step1;
  if (s1.first_name) fields.add("first_name");
  if (s1.last_name) fields.add("last_name");
  if (s1.mobile) fields.add("mobile");
  if (s1.email) fields.add("email");
  if (s1.rm_uuid) fields.add("rm_uuid");
  if (s1.pincode) fields.add("pincode");
  if (s1.gender) fields.add("gender");
  if (s1.dob.day && s1.dob.month && s1.dob.year) fields.add("dob");
  if (record.step2.home.pincode) fields.add("home.pincode");
  if (record.step3.sub_product_uuid) fields.add("sub_product_uuid");
  return fields;
}

export function mapPolicyDetailsToRenewState(
  rawInput: any,
  fallbackUuid = ""
): GcRenewDetailsPayload {
  const layer1 = rawInput?.data ?? rawInput ?? {};
  const d = Array.isArray(layer1) ? layer1[0] || {} : layer1;

  const mapped = mapProposalApiToRecord(rawInput, fallbackUuid);
  const fixedMembers = fixStep4NomineesAndRelations(mapped.members, mapped.step1);

  const policyCreateBy = String(d?.policy_create_by || "")
    .trim()
    .toUpperCase();
  const isManual = Boolean(
    d?.is_manual === true ||
      d?.is_manual === "true" ||
      d?.is_manual === 1 ||
      policyCreateBy === "MANUAL" ||
      policyCreateBy === "NEW"
  );

  const step41: GcRenewStep41Values = {
    ...mapped.step41,
    basic_premium: String(
      d?.basic_premium ?? d?.net_premium ?? mapped.step41.premium_amount ?? ""
    ).trim(),
  };

  const clientUuid = String(
    d?.client_uuid || d?.client?.uuid || d?.proposer?.client_uuid || ""
  ).trim();
  const clientMemberUuid = String(
    d?.client_member_uuid ||
      d?.members?.[0]?.client_member_uuid ||
      mapped.step1.client_member_uuid ||
      ""
  ).trim();

  return {
    raw: d,
    record: {
      ...mapped,
      step1: {
        ...mapped.step1,
        business_type: mapped.step1.business_type || "RENEW",
      },
      members: fixedMembers,
      step41,
    },
    step41,
    client_uuid: clientUuid,
    client_member_uuid: clientMemberUuid,
    policyPDF: extractPolicyPdfFromRaw(d),
    policy_create_by: policyCreateBy,
    is_manual: isManual,
    raw_step: d?.step,
  };
}

export function parsePolicySearchResponse(
  rawInput: any,
  fallbackPolicyNumber = ""
): GcRenewSearchResult {
  const layer1 = rawInput?.data ?? rawInput ?? {};
  const d = Array.isArray(layer1) ? layer1[0] || {} : layer1;

  const policyUuid = String(
    d?.policy_uuid || d?.uuid || d?.id || ""
  ).trim();
  const details = mapPolicyDetailsToRenewState(
    { data: d },
    policyUuid || `MANUAL_${Date.now()}`
  );

  const endDate =
    normalizeIsoDateString(
      d?.end_date || d?.policy_end_date || d?.expiry_date
    ) || "";
  const policyNumber = String(
    d?.policy_number || d?.old_policy_number || fallbackPolicyNumber
  )
    .trim()
    .toUpperCase();
  const mobileNumber = String(
    d?.mobile_number ||
      d?.contact_number ||
      d?.mobile ||
      details.record.step1.mobile ||
      ""
  )
    .replace(/\D/g, "")
    .slice(-10);
  const rmUuid = String(
    d?.riskmanager_uuid ||
      d?.risk_manager_uuid ||
      d?.rm_uuid ||
      details.record.step1.rm_uuid ||
      ""
  ).trim();

  return {
    policy_uuid: policyUuid,
    client_uuid: details.client_uuid || undefined,
    client_member_uuid: details.client_member_uuid || undefined,
    policy_number: policyNumber,
    end_date: endDate,
    mobile_number: mobileNumber,
    risk_manager_uuid: rmUuid,
    ipp_type: String(d?.ipp_type || "").trim(),
    policy_create_by: details.policy_create_by,
    is_manual: details.is_manual,
    zone: normalizeRenewZone(d?.zone),
    raw: d,
    record: {
      ...details.record,
      step1: {
        ...details.record.step1,
        business_type: "RENEW",
        mobile: mobileNumber || details.record.step1.mobile,
        rm_uuid: rmUuid || details.record.step1.rm_uuid,
      },
    },
    step41: details.step41,
    policyPDF: details.policyPDF,
  };
}

export interface StandardDocError {
  aadhar_front?: string;
  aadhar_back?: string;
  pan_file?: string;
  aadhaar_number?: string;
  pan_number?: string;
}

export function validateStandardStep1Documents(
  headMember: GcStep4MemberValues | undefined
): StandardDocError {
  const errs: StandardDocError = {};
  if (!headMember) {
    errs.aadhar_front = "Head member Aadhaar Front upload is required.";
    errs.aadhar_back = "Head member Aadhaar Back upload is required.";
    errs.pan_file = "Head member PAN upload is required.";
    return errs;
  }

  if (!headMember.aadhaar_front_uuid?.trim() && !headMember.aadhaar_front_url?.trim()) {
    errs.aadhar_front = "Aadhaar Front image upload is required.";
  }
  if (!headMember.aadhaar_back_uuid?.trim() && !headMember.aadhaar_back_url?.trim()) {
    errs.aadhar_back = "Aadhaar Back image upload is required.";
  }
  if (!headMember.pan_uuid?.trim() && !headMember.pan_url?.trim()) {
    errs.pan_file = "PAN Card image upload is required.";
  }

  if (headMember.aadhaar_number?.trim()) {
    const aErr = validateAadhaarField(headMember.aadhaar_number, {
      required: false,
      label: "Aadhaar Number",
    });
    if (aErr) errs.aadhaar_number = aErr;
  }
  if (headMember.pan_number?.trim()) {
    const pErr = validatePanField(headMember.pan_number, {
      required: false,
      label: "PAN Number",
    });
    if (pErr) errs.pan_number = pErr;
  }

  return errs;
}

/* -------------------------------------------------------------------------- */
/* Manual Renewal Step Payload Builders                                       */
/* -------------------------------------------------------------------------- */

export function buildManualStep1Payload(params: {
  values: GcStep1ProposerValues;
  policyUuid: string;
  policyNumber: string;
  endDate: string;
  clientMemberUuid?: string;
  optedZone?: GcRenewZone;
}): Record<string, any> {
  const {
    values,
    policyUuid,
    policyNumber,
    endDate,
    clientMemberUuid,
    optedZone,
  } = params;

  const isExistingPolicyUuid = Boolean(
    policyUuid && !policyUuid.startsWith("MANUAL_")
  );

  const payload: Record<string, any> = {
    step: "1",
    company_type: "GENERALI_CENTRAL",
    company_name: "GENERALI_CENTRAL",
    is_manual: true,
    business_type: "renew",
    policy_number: policyNumber.trim().toUpperCase(),
    end_date: endDate.trim(),
    client_status: values.client_status || "EXISTING",
    first_name: values.first_name.trim().toUpperCase(),
    middle_name: values.middle_name.trim().toUpperCase(),
    last_name: values.last_name.trim().toUpperCase(),
    mobile_number: values.mobile.trim(),
    office_email: values.email.trim(),
    gender: values.gender,
    marital_status: values.marital_status,
    pincode: values.pincode.trim(),
    plan_type: values.plan_type,
    riskmanager_uuid: values.rm_uuid,
  };

  if (isExistingPolicyUuid) {
    payload.policy_uuid = policyUuid;
  }
  if (clientMemberUuid || values.client_member_uuid) {
    payload.client_member_uuid = clientMemberUuid || values.client_member_uuid;
  }
  if (values.group_uuid) {
    payload.group_uuid = values.group_uuid;
  }
  if (values.group_name.trim()) {
    payload.group_name = values.group_name.trim().toUpperCase();
  }
  if (values.group_code.trim()) {
    payload.group_code = values.group_code.trim().toUpperCase();
  }
  if (values.dob.day && values.dob.month && values.dob.year) {
    payload.dob = formatDatePartsToIso(values.dob);
  }
  if (
    values.anniversary_date.day &&
    values.anniversary_date.month &&
    values.anniversary_date.year
  ) {
    payload.anniversary_date = formatDatePartsToIso(values.anniversary_date);
  }
  if (optedZone) {
    payload.opted_zone = optedZone;
  }

  return payload;
}

export function buildManualStep2Payload(params: {
  values: GcStep2AddressValues;
  policyUuid: string;
}): Record<string, any> {
  const { values, policyUuid } = params;
  const work = values.same_as_home ? values.home : values.work;

  const sanitize = (s: string) =>
    normalizeProposalInput("area", s).trim().slice(0, 30);

  const payload: Record<string, any> = {
    step: "2",
    company_type: "GENERALI_CENTRAL",
    company_name: "GENERALI_CENTRAL",
    is_manual: true,
    policy_uuid: policyUuid,
    home_flat_no: sanitize(values.home.flat_house_no),
    home_area: sanitize(values.home.area),
    home_landmark: sanitize(values.home.landmark),
    home_pincode: values.home.pincode.trim(),
    home_state: values.home.state.trim().toUpperCase(),
    home_city: values.home.city.trim().toUpperCase(),
    same_as_home: values.same_as_home,
    work_flat_no: sanitize(work.flat_house_no),
    work_area: sanitize(work.area),
    work_landmark: sanitize(work.landmark),
    work_pincode: work.pincode.trim(),
    work_state: work.state.trim().toUpperCase(),
    work_city: work.city.trim().toUpperCase(),
  };

  if (values.reference_name.trim()) {
    payload.reference_name = values.reference_name.trim().toUpperCase();
  }
  if (values.reference_mobile.trim()) {
    payload.reference_mobile_number = values.reference_mobile.trim();
  }

  return payload;
}

export function buildManualStep3Payload(params: {
  values: GcStep3PlanValues;
  policyUuid: string;
}): Record<string, any> {
  const { values, policyUuid } = params;
  const payload: Record<string, any> = {
    step: "3",
    company_type: "GENERALI_CENTRAL",
    company_name: "GENERALI_CENTRAL",
    is_manual: true,
    policy_uuid: policyUuid,
    agency_uuid: values.agency_uuid,
    sub_product_uuid: values.sub_product_uuid,
    pre_installment: values.policy_term,
    product_uuid: values.product_uuid,
    copay: values.copay,
  };
  // Explicitly strip RM keys on Step 3 per contract
  delete payload.riskmanager_uuid;
  delete payload.risk_manager_uuid;
  return payload;
}

export function buildManualStep4Payload(params: {
  members: GcStep4MemberValues[];
  policyUuid: string;
  clientUuid?: string;
  riskManagerUuid: string;
  planType: string;
}): Record<string, any> {
  const { members, policyUuid, clientUuid, riskManagerUuid, planType } = params;
  const planUpper = planType.trim().toUpperCase();
  const isFloater = planUpper.includes("FLOATER") || planUpper.includes("FAMILY");
  const syncedSi = members[0]?.sum_insured || "";

  return {
    step: "4",
    company_type: "GENERALI_CENTRAL",
    company_name: "GENERALI_CENTRAL",
    is_manual: true,
    policy_uuid: policyUuid,
    ...(clientUuid ? { client_uuid: clientUuid } : {}),
    riskmanager_uuid: riskManagerUuid,
    members: members.map((m) => {
      const firstName = m.first_name.trim().toUpperCase();
      const middleName = m.middle_name.trim().toUpperCase();
      const lastName = m.last_name.trim().toUpperCase();
      const primaryNominee = m.nominees[0];
      const isExistingMember = Boolean(
        m.uuid && !m.uuid.startsWith("member-") && !m.uuid.startsWith("MANUAL_")
      );
      const grossIncomeNum = m.gross_income.trim()
        ? Number(m.gross_income.trim())
        : null;

      return {
        ...(isExistingMember ? { client_member_uuid: m.uuid } : {}),
        first_name: firstName,
        middle_name: middleName,
        last_name: lastName,
        full_name: [firstName, middleName, lastName].filter(Boolean).join(" "),
        dob: formatDatePartsToIso(m.dob),
        gender: m.gender,
        relation: m.relation,
        marital_status: m.marital_status || "S",
        is_smoke: m.is_smoking === "YES",
        is_tobacco: m.is_tobacco === "YES",
        height: m.height,
        weight: m.weight,
        occupation: m.occupation || null,
        sum_insured: isFloater ? syncedSi || m.sum_insured : m.sum_insured,
        gross_income:
          grossIncomeNum !== null && Number.isFinite(grossIncomeNum)
            ? grossIncomeNum
            : null,
        ped:
          m.medical_loading_enabled && m.ped_details
            ? m.ped_details.diseases.map((d) => ({
                disease_name: d.disease_name,
                ped_tenure: d.ped_tenure,
                disease_file: d.disease_file,
                disease_url: d.disease_url,
              }))
            : [],
        ...(m.medical_loading_enabled && m.ped_details?.premium_loading
          ? { premium_loading: m.ped_details.premium_loading }
          : {}),
        nominee_name:
          primaryNominee?.nominee_name?.trim().toUpperCase() || "",
        nominee_dob: primaryNominee
          ? formatDatePartsToIso(primaryNominee.nominee_dob)
          : "",
        nominee_relation: primaryNominee?.nominee_relation || "",
        documents: {
          aadhar_number: m.aadhaar_number.trim() || null,
          pan_number: m.pan_number.trim().toUpperCase() || null,
          aadhar_front: m.aadhaar_front_uuid || null,
          aadhar_back: m.aadhaar_back_uuid || null,
          pan_card: m.pan_uuid || null,
        },
      };
    }),
  };
}

export function buildManualStep41Payload(params: {
  values: GcRenewStep41Values;
  policyUuid: string;
}): Record<string, any> {
  const { values, policyUuid } = params;
  const payload: Record<string, any> = {
    step: "4.1",
    company_type: "GENERALI_CENTRAL",
    company_name: "GENERALI_CENTRAL",
    is_manual: true,
    policy_uuid: policyUuid,
    basic_premium: (values.basic_premium || values.premium_amount).trim(),
    premium_amount: values.premium_amount.trim(),
    payment_type: values.payment_type,
    transaction_id: values.transaction_id.trim(),
    payment_transaction_id: values.transaction_id.trim(),
    payment_screenshot:
      values.payment_screenshot || values.payment_screenshot_url,
    payment_screenshot_url: values.payment_screenshot_url || "",
    policy_number: values.policy_number.trim().toUpperCase(),
    start_date: formatDatePartsToIso(values.start_date),
    end_date: formatDatePartsToIso(values.end_date),
    login_date: formatDatePartsToIso(values.login_date),
  };

  if (values.payment_uuid) payload.payment_uuid = values.payment_uuid;
  if (values.policy_payment_uuid) {
    payload.policy_payment_uuid = values.policy_payment_uuid;
  }
  if (values.payment_type === "FIBE") {
    payload.order_id = values.order_id.trim();
    payload.emi_amount = values.emi_amount.trim();
    payload.downpayment_amount = values.downpayment_amount.trim();
    payload.emi_tenure = values.emi_tenure.trim();
    payload.loan_id = values.loan_id.trim();
  }

  return payload;
}

export interface GcParsedRenewalQuoteMember {
  memberName: string;
  memberCode: string;
  relation: string;
  gender: string;
  dob: string;
  sumInsured: number;
  basePremium: number;
  netPremium: number;
  familyDiscount: number;
  longTermDiscount: number;
  abhaNo: string;
}

export interface GcParsedRenewalQuote {
  hasQuoteData: boolean;
  applicationNo: string;
  clientCode: string;
  expiringPolicyNumber: string;
  policyStartDate: string;
  policyEndDate: string;
  duration: string;
  memberCount: number;
  policyVariant: string;
  totalSumInsured: number;
  basePremium: number;
  netPremium: number;
  serviceTax: number;
  grossPremium: number;
  zone: GcRenewZone;
  isZoneUpgradable: boolean;
  members: GcParsedRenewalQuoteMember[];
}

function normalizeGcRelationCode(rawRel: unknown): string {
  const clean = String(rawRel ?? "").trim().toUpperCase();
  if (!clean) return "SELF";
  if (clean === "SELF" || clean === "PROPOSER") return clean;
  if (clean.startsWith("SPOU") || clean === "WIFE" || clean === "HUSBAND") {
    return "SPOU";
  }
  if (clean.startsWith("DAUG")) return "DAUG";
  if (clean.startsWith("SON")) return "SON";
  if (clean.startsWith("FATH")) return "FATH";
  if (clean.startsWith("MOTH")) return "MOTH";
  return clean;
}

function normalizeGcGenderCode(rawGender: unknown): string {
  const clean = String(rawGender ?? "").trim().toUpperCase();
  if (clean.startsWith("F")) return "F";
  if (clean.startsWith("O")) return "O";
  if (clean.startsWith("M")) return "M";
  return "";
}

function formatDmyFromAnyDate(rawDate: unknown): string {
  const parts = parseAnyDateToParts(String(rawDate ?? "").trim());
  if (parts.day && parts.month && parts.year) {
    return `${parts.day}-${parts.month}-${parts.year}`;
  }
  return String(rawDate ?? "").trim();
}

export function parseGcRenewalQuoteResponse(
  rawInput: any
): GcParsedRenewalQuote {
  const layer1 = rawInput?.data ?? rawInput ?? {};
  const d = Array.isArray(layer1) ? layer1[0] || {} : layer1;
  const root =
    d?.member_details?.Root ||
    d?.MemberDetails?.Root ||
    d?.Root ||
    {};

  const rawMemberNode = root?.MemberDetails?.Member;
  const rawMemberList: any[] = Array.isArray(rawMemberNode)
    ? rawMemberNode
    : rawMemberNode && typeof rawMemberNode === "object"
      ? [rawMemberNode]
      : Array.isArray(d?.members)
        ? d.members
        : [];

  const members: GcParsedRenewalQuoteMember[] = rawMemberList.map((m: any) => {
    const memberName = String(
      m?.MemberName ||
        m?.member_name ||
        m?.full_name ||
        [m?.first_name, m?.middle_name, m?.last_name]
          .filter(Boolean)
          .join(" ") ||
        ""
    ).trim();

    return {
      memberName,
      memberCode: String(m?.MemberCode || m?.member_code || "").trim(),
      relation: normalizeGcRelationCode(m?.Relation || m?.relation),
      gender: normalizeGcGenderCode(m?.Gender || m?.gender),
      dob: formatDmyFromAnyDate(m?.DOB || m?.dob || m?.date_of_birth),
      sumInsured: Number(m?.SumInsured ?? m?.sum_insured ?? 0) || 0,
      basePremium: Number(m?.BasePremium ?? m?.base_premium ?? 0) || 0,
      netPremium:
        Number(
          m?.NetPremium ?? m?.BaseWithLoadingPremium ?? m?.net_premium ?? 0
        ) || 0,
      familyDiscount: Number(m?.FamilyDiscount ?? 0) || 0,
      longTermDiscount: Number(m?.LongTermDiscount ?? 0) || 0,
      abhaNo: String(m?.AbhaNo || m?.abha_no || "").trim(),
    };
  });

  const membersBaseSum = members.reduce((sum, m) => sum + m.basePremium, 0);
  const netPremium =
    Number(
      root?.NetPremium ??
        d?.basic_premium ??
        d?.net_premium ??
        members.reduce((sum, m) => sum + m.netPremium, 0) ??
        0
    ) || 0;
  const serviceTax =
    Number(
      root?.SericeTax ??
        root?.ServiceTax ??
        d?.gst ??
        d?.service_tax ??
        0
    ) || 0;
  const grossPremium =
    Number(
      root?.GrossPremium ??
        d?.total_payable_premium ??
        d?.total_premium ??
        d?.gross_premium ??
        netPremium + serviceTax
    ) || 0;
  const totalSumInsured =
    Number(
      root?.TotalSumInsured ??
        d?.sum_insured ??
        members[0]?.sumInsured ??
        0
    ) || 0;

  const hasQuoteData = Boolean(
    root?.ApplicationNo ||
      root?.NetPremium ||
      root?.GrossPremium ||
      members.length > 0 ||
      d?.total_payable_premium ||
      d?.basic_premium
  );

  return {
    hasQuoteData,
    applicationNo: String(
      root?.ApplicationNo || d?.proposal_number || d?.proposal_id || ""
    ).trim(),
    clientCode: String(root?.ClientCode || d?.client_code || "").trim(),
    expiringPolicyNumber: String(
      root?.ExpiringPolicyNumber ||
        d?.previous_policy_number ||
        d?.policy_number ||
        ""
    ).trim(),
    policyStartDate: formatDmyFromAnyDate(
      root?.PolicyStartDate || d?.start_date
    ),
    policyEndDate: formatDmyFromAnyDate(
      root?.PolicyEndDate || d?.policy_end_date || d?.end_date
    ),
    duration: String(root?.Duration || d?.duration || d?.term_year || "1").trim(),
    memberCount:
      Number(root?.MemberCount || members.length || 0) || members.length,
    policyVariant: String(
      root?.PolicyVariant || d?.policy_variant || ""
    ).trim(),
    totalSumInsured,
    basePremium:
      Number(root?.BasePremium ?? d?.basic_premium ?? membersBaseSum ?? 0) ||
      membersBaseSum,
    netPremium,
    serviceTax,
    grossPremium,
    zone: normalizeRenewZone(d?.zone ?? d?.renewal_zone ?? rawInput?.zone),
    isZoneUpgradable: Boolean(d?.isZoneUpgradable),
    members,
  };
}

export function buildStep4MembersFromRenewalQuote(
  quote: GcParsedRenewalQuote,
  existingMembers: GcStep4MemberValues[] = []
): GcStep4MemberValues[] {
  if (quote.members.length === 0) return existingMembers;

  return quote.members.map((qm, idx) => {
    const existing = existingMembers[idx] || createEmptyMember(idx);
    const hasName = Boolean(existing.first_name?.trim());
    const nameParts = qm.memberName
      .trim()
      .toUpperCase()
      .split(/\s+/)
      .filter(Boolean);
    const parsedFirst = nameParts[0] || "";
    const parsedMiddle =
      nameParts.length >= 3 ? nameParts.slice(1, -1).join(" ") : "";
    const parsedLast =
      nameParts.length >= 2 ? nameParts[nameParts.length - 1] : "";

    const qmDobParts = parseAnyDateToParts(qm.dob);
    const hasDob = Boolean(existing.dob?.day && existing.dob?.year);

    return {
      ...existing,
      relation: existing.relation || qm.relation || (idx === 0 ? "SELF" : ""),
      first_name: hasName ? existing.first_name : parsedFirst,
      middle_name: hasName ? existing.middle_name : parsedMiddle,
      last_name: hasName ? existing.last_name : parsedLast,
      gender: existing.gender || qm.gender,
      dob: hasDob ? existing.dob : qmDobParts,
      sum_insured:
        existing.sum_insured ||
        (qm.sumInsured > 0
          ? String(qm.sumInsured)
          : quote.totalSumInsured > 0
            ? String(quote.totalSumInsured)
            : ""),
      premium:
        existing.premium ||
        (qm.netPremium > 0 ? String(qm.netPremium) : ""),
    };
  });
}
