import { getNumericSumInsured } from "@/helpers/quotation.helper";
import { calculateGcBmiValue } from "../gc-full-bmi";
import type {
  GcFullFormValues,
  GcFullMemberForm,
} from "@/types/full-quotation";

export interface GcFullPayloadOptions {
  coverTypeName?: string;
  isVarishthaBima?: boolean;
  includeZone?: boolean;
  sumInsuredOptions?: Array<{ label: string; value: string }>;
}

export interface GcFullPayloadMember {
  company_type: "GENERALI_CENTRAL";
  first_name: string;
  middle_name: string;
  last_name: string;
  dob: string;
  gender: "M" | "F";
  marital_status: string;
  cover_type: string;
  sum_insured: number;
  relation: string;
  is_head: boolean;
  height: string;
  is_proposer: boolean;
  weight: string;
  bmi: string;
  is_smoking: "Y" | "N";
  is_tobacco: "Y" | "N";
  mobile?: string;
  alternate_mobile?: string;
}

export interface GcFullQuotationPayload {
  pin_code: string;
  company_type: "GENERALI_CENTRAL";
  duration: number;
  installment: string;
  quotation_platform: "WEB";
  family_type: "FAMILY" | "INDIVIDUAL";
  marital_status: string;
  sub_product_uuid: string;
  is_proposer: boolean;
  zone?: string;
  is_copay?: boolean;
  medical_loading?: boolean;
  members: GcFullPayloadMember[];
}

function normalizeDobDDMMYYYY(dob: string): string {
  return String(dob ?? "").trim().replace(/-/g, "/");
}

function orderGcFullMembers(members: GcFullMemberForm[]): GcFullMemberForm[] {
  return [...members].sort((a, b) => a.id - b.id);
}

export function buildGcFullMembersPayload(
  values: GcFullFormValues,
  resolveMemberSi: (memberSi: string) => string,
  options?: GcFullPayloadOptions
): GcFullPayloadMember[] {
  const ordered = orderGcFullMembers(values.members);
  const sumInsuredOptions = options?.sumInsuredOptions ?? [];
  const isSelfCovered = values.isSelfCovered;
  const coverType = (options?.coverTypeName || "").trim().toUpperCase();

  return ordered.map((member) => {
    const relation = member.relation.trim().toUpperCase();
    const isSelfMember = relation === "SELF";
    const resolvedSi = getNumericSumInsured(
      resolveMemberSi(member.sum_insured),
      sumInsuredOptions
    );
    const bmiVal = calculateGcBmiValue(member.height, member.weight);
    const memberIsProposer =
      !isSelfCovered && isSelfMember ? true : Boolean(member.is_proposer);
    const includeContact = Boolean(member.is_head || memberIsProposer);

    return {
      company_type: "GENERALI_CENTRAL",
      first_name: member.first_name.trim().toUpperCase(),
      middle_name: member.middle_name.trim().toUpperCase(),
      last_name: member.last_name.trim().toUpperCase(),
      dob: normalizeDobDDMMYYYY(member.birth_date),
      gender: (member.gender || "M") as "M" | "F",
      marital_status: member.marital_status || "",
      cover_type: coverType || relation,
      sum_insured: relation === "PROPOSER" ? 0 : resolvedSi,
      relation,
      is_head: Boolean(member.is_head),
      height: member.height.trim(),
      is_proposer: memberIsProposer,
      weight: member.weight.trim(),
      bmi: bmiVal,
      is_smoking: member.is_smoke ? "Y" : "N",
      is_tobacco: member.is_tobacco ? "Y" : "N",
      ...(includeContact
        ? {
            mobile: member.mobile.replace(/\D/g, ""),
            alternate_mobile: member.alternate_mobile
              ? member.alternate_mobile.replace(/\D/g, "")
              : "",
          }
        : {}),
    };
  });
}

export function composeGcFullPayload(
  values: GcFullFormValues,
  familyType: "FAMILY" | "INDIVIDUAL",
  membersPayload: GcFullPayloadMember[],
  options?: GcFullPayloadOptions
): GcFullQuotationPayload {
  const headMember =
    membersPayload.find((m) => m.is_head) ||
    membersPayload.find((m) => m.is_proposer) ||
    membersPayload[0];

  const hasSpouse = membersPayload.some(
    (m) => m.relation.toUpperCase() === "SPOU"
  );
  const rootMaritalStatus =
    headMember?.marital_status || (hasSpouse ? "M" : "S");

  const payload: GcFullQuotationPayload = {
    pin_code: values.pincode.trim(),
    company_type: "GENERALI_CENTRAL",
    duration: Number(values.duration) || 1,
    installment: values.payment_frequency || "FULL",
    quotation_platform: "WEB",
    family_type: familyType,
    marital_status: rootMaritalStatus,
    sub_product_uuid: values.sub_product_uuid,
    is_proposer: !values.isSelfCovered,
    members: membersPayload,
  };

  if (options?.includeZone) {
    payload.zone = values.zone || "Zone1";
  }

  if (options?.isVarishthaBima) {
    payload.is_copay = values.is_copay;
    payload.medical_loading = values.medical_loading;
  }

  return payload;
}
