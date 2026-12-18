import type { GCQuickFormValues } from "@/types/quick-quotation";

export interface GcPayloadBuildOptions {
  isVarishthaBima?: boolean;
  includeZone?: boolean;
}

export function normalizePlainAmount(raw: unknown): string {
  const str = String(raw ?? "").trim();
  const stripped = str.replace(/[₹,\s]/g, "");
  const asNum = Number(stripped);
  if (Number.isFinite(asNum) && asNum > 0) {
    return String(Math.round(asNum));
  }
  const upper = str.toUpperCase();
  const m = /(\d+(?:\.\d+)?)/.exec(upper);
  if (m) {
    const val = Number(m[1]);
    if (upper.includes("CR")) return String(Math.round(val * 10000000));
    if (upper.includes("LAC") || upper.includes("LAKH")) {
      return String(Math.round(val * 100000));
    }
  }
  return stripped;
}

export function inferGcGenderFromRelation(relation?: string): "M" | "F" {
  const upper = (relation || "").trim().toUpperCase();
  if (
    upper === "SPOU" ||
    upper === "DAUG" ||
    upper === "MOTH" ||
    upper === "MIL"
  ) {
    return "F";
  }
  return "M";
}

export function buildGcMembersPayload(
  values: GCQuickFormValues,
  coverTypeName: string,
  resolveMemberSumInsured: (memberSumInsured: string) => string
) {
  const resolvedCoverType = coverTypeName.trim().toUpperCase();

  return values.members.map((m) => ({
    ...(values.include_names && m.name.trim()
      ? { name: m.name.trim().toUpperCase() }
      : {}),
    age_band: m.age.trim(),
    gender: (m.gender || inferGcGenderFromRelation(m.relation)).toUpperCase(),
    cover_type: resolvedCoverType || m.relation.toUpperCase(),
    sum_insured: normalizePlainAmount(resolveMemberSumInsured(m.sum_insured)),
    relation: m.relation.toUpperCase(),
  }));
}

export function composeGcPayload(
  values: GCQuickFormValues,
  familyType: "FAMILY" | "INDIVIDUAL",
  membersPayload: ReturnType<typeof buildGcMembersPayload>,
  previousPayload?: Record<string, any> | null,
  options?: GcPayloadBuildOptions
): Record<string, any> {
  const hasSpouse = values.members.some(
    (m) => m.relation.toUpperCase() === "SPOU"
  );

  const payload: Record<string, any> = {
    ...(previousPayload || {}),
    pin_code: values.pincode.trim(),
    company_type: "GENERALI_CENTRAL",
    duration: Number(values.duration) || 1,
    installment: values.payment_frequency || "FULL",
    family_type: familyType,
    marital_status: hasSpouse ? "M" : "S",
    sub_product_uuid: values.cover_type,
    members: membersPayload,
  };

  if (options?.includeZone || previousPayload?.zone) {
    payload.zone = values.zone || "Zone1";
  }

  if (options?.isVarishthaBima) {
    payload.is_copay = values.is_copay;
    payload.medical_loading = values.medical_loading;
  }

  return payload;
}
