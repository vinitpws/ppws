import {
  BAJAJ_AGE_RESTRICTED_RIDER_MAX_AGE,
  calculateAgeFromDob,
  generateRandomDobFromAge,
  isMemberAgeOver55,
  syncBajajAddonFlags,
} from "@/components/quotation/quick/bajaj/bajaj-quick-validation";
import { detectBajajPlanVariant } from "@/components/quotation/quick/bajaj/payloads";
import { computeDefaultPolicyDates } from "@/helpers/quotation.helper";
import type {
  BajajFamilyType,
  BajajQuickFormValues,
  BajajQuickMemberForm,
  BajajRiderOption,
} from "@/types/quick-quotation";

function deleteErrorKeys(
  prevErrors: Record<string, string>,
  keys: string[]
): Record<string, string> {
  const next = { ...prevErrors };
  let changed = false;
  for (const key of keys) {
    if (key in next) {
      delete next[key];
      changed = true;
    }
  }
  return changed ? next : prevErrors;
}

/**
 * Handles Family Type changes with full cascading resets for product, sub-product,
 * Plan 9 features, riders, and per-member sum insured/riders.
 */
export function applyFamilyTypeChange(
  prev: BajajQuickFormValues,
  nextType: BajajFamilyType,
  prevErrors: Record<string, string>
): { values: BajajQuickFormValues; errors: Record<string, string> } {
  const values: BajajQuickFormValues = {
    ...prev,
    family_type: nextType,
    product_uuid: "",
    sub_product_uuid: "",
    plan: "",
    sub_plan: "",
    sub_product_type: "",
    sum_insured: "",
    ped_waiting_period: "36",
    pre_hospitalization_expense: "60",
    post_hospitalization_expense: "90",
    specific_disease_waiting_period:
      prev.business_type === "PORTABILITY" ? "24" : "12",
    voluntary_co_pay: "",
    deductible: "",
    super_cumulative_bonus: "",
    cumulative_bonus_options: "Not Applicable",
    procedure_wise_sub_limit: "No",
    double_sum_insured_benefit: "No",
    consumable: "No",
    selected_riders: [],
    rider_flags: {},
    addon23: "N",
    addon24: "N",
    addon25: "N",
    members: prev.members.map((m) => ({
      ...m,
      sum_insured: "",
      riders: [],
      instaShield: "N",
      insta_shield_conditions: null,
    })),
  };

  const errors = deleteErrorKeys(prevErrors, [
    "family_type",
    "product_uuid",
    "sub_product_uuid",
    "sum_insured",
    "members",
  ]);

  return { values, errors };
}

/**
 * Handles Category changes with cascading product/sub-product/sum-insured reset.
 */
export function applyCategoryChange(
  prev: BajajQuickFormValues,
  categoryUuid: string,
  prevErrors: Record<string, string>
): { values: BajajQuickFormValues; errors: Record<string, string> } {
  return {
    values: {
      ...prev,
      category_uuid: categoryUuid,
      product_uuid: "",
      sub_product_uuid: "",
      plan: "",
      sub_plan: "",
      sub_product_type: "",
      sum_insured: "",
      selected_riders: [],
      rider_flags: {},
      members: prev.members.map((m) => ({ ...m, sum_insured: "" })),
    },
    errors: deleteErrorKeys(prevErrors, [
      "category_uuid",
      "product_uuid",
      "sub_product_uuid",
      "sum_insured",
    ]),
  };
}

/**
 * Handles Product selection changes with cascading sub-product, rider, and sum-insured reset.
 */
export function applyProductChange(
  prev: BajajQuickFormValues,
  productUuid: string,
  prevErrors: Record<string, string>
): { values: BajajQuickFormValues; errors: Record<string, string> } {
  return {
    values: {
      ...prev,
      product_uuid: productUuid,
      sub_product_uuid: "",
      plan: "",
      sub_plan: "",
      sub_product_type: "",
      sum_insured: "",
      selected_riders: [],
      rider_flags: {},
      members: prev.members.map((m) => ({ ...m, sum_insured: "" })),
    },
    errors: deleteErrorKeys(prevErrors, [
      "product_uuid",
      "sub_product_uuid",
      "sum_insured",
    ]),
  };
}

/**
 * Handles Sub-Product selection changes, resetting riders & sum insured and enforcing
 * Plan 1/2 (1-3 yr) vs Plan 9 (1-5 yr) tenure limits.
 */
export function applySubProductChange(
  prev: BajajQuickFormValues,
  subProductUuid: string,
  subProductName: string,
  subProductRaw: Record<string, any> | undefined,
  prevErrors: Record<string, string>
): { values: BajajQuickFormValues; errors: Record<string, string> } {
  const variant = detectBajajPlanVariant(subProductName, subProductRaw);
  const maxDur = variant === "PLAN_1" || variant === "PLAN_2" ? 3 : 5;
  const currentDur = Number(prev.duration) || 1;
  const clampedDuration = String(
    Math.min(Math.max(1, currentDur), maxDur)
  ) as "1" | "2" | "3" | "4" | "5";
  const dates = computeDefaultPolicyDates(Number(clampedDuration));

  return {
    values: {
      ...prev,
      sub_product_uuid: subProductUuid,
      plan: String(subProductRaw?.plan || subProductName || ""),
      sub_plan: String(subProductRaw?.sub_plan || ""),
      sub_product_type: String(subProductRaw?.sub_product_type || ""),
      duration: clampedDuration,
      policy_period: String(Number(clampedDuration) * 1200),
      policy_start_date: dates.policy_start_date,
      policy_end_date: dates.policy_end_date,
      sum_insured: "",
      selected_riders: [],
      rider_flags: {},
      members: prev.members.map((m) => ({ ...m, sum_insured: "" })),
    },
    errors: deleteErrorKeys(prevErrors, [
      "sub_product_uuid",
      "sum_insured",
      "duration",
    ]),
  };
}

/**
 * Handles Self Covered (`selfcoveredflag`) toggle and clears member-level count errors.
 */
export function applySelfCoveredToggle(
  prev: BajajQuickFormValues,
  isSelfCovered: boolean,
  prevErrors: Record<string, string>
): { values: BajajQuickFormValues; errors: Record<string, string> } {
  const nextMembers = [...prev.members];
  if (isSelfCovered) {
    const hasSelf = nextMembers.some(
      (m) => m.relation.trim().toUpperCase() === "SELF"
    );
    if (!hasSelf && nextMembers.length > 0) {
      nextMembers[0] = { ...nextMembers[0], relation: "SELF", gender: "M" };
    }
  } else {
    // Proposer-only mode: convert SELF member to SPOUSE if present
    const selfIdx = nextMembers.findIndex(
      (m) => m.relation.trim().toUpperCase() === "SELF"
    );
    if (selfIdx >= 0) {
      nextMembers[selfIdx] = {
        ...nextMembers[selfIdx],
        relation: "SPOUSE",
        gender: "F",
      };
    }
  }

  return {
    values: {
      ...prev,
      selfcoveredflag: isSelfCovered ? "Y" : "N",
      members: nextMembers,
    },
    errors: deleteErrorKeys(prevErrors, ["members"]),
  };
}

/**
 * Updates a member (by index or id) with either a partial patch or `(field, value)`,
 * synchronizes DOB/age, strips `instaShield` when age > 55, and clears matching errors.
 */
export function applyMemberChange(
  prev: BajajQuickFormValues,
  indexOrId: number | string,
  patchOrField: Partial<BajajQuickMemberForm> | keyof BajajQuickMemberForm,
  fieldValue: unknown,
  ridersData: BajajRiderOption[],
  prevErrors: Record<string, string>
): {
  values: BajajQuickFormValues;
  errors: Record<string, string>;
  instaAutoCleared: boolean;
} {
  const targetIndex =
    typeof indexOrId === "number"
      ? indexOrId
      : prev.members.findIndex((m) => m.id === indexOrId);

  if (targetIndex < 0 || targetIndex >= prev.members.length) {
    return { values: prev, errors: prevErrors, instaAutoCleared: false };
  }

  const patch: Partial<BajajQuickMemberForm> =
    typeof patchOrField === "string"
      ? { [patchOrField]: fieldValue }
      : patchOrField;

  const currentMember = prev.members[targetIndex];
  const updatedMember: BajajQuickMemberForm = { ...currentMember, ...patch };

  // Synchronize member_name / name
  if (patch.name !== undefined && patch.member_name === undefined) {
    updatedMember.member_name = patch.name;
  } else if (patch.member_name !== undefined && patch.name === undefined) {
    updatedMember.name = patch.member_name;
  }

  // Synchronize DOB <-> Age (generate random valid DOB when writable Age changes)
  if (patch.dob !== undefined && patch.age === undefined) {
    const derived = calculateAgeFromDob(patch.dob);
    updatedMember.age = derived !== null ? String(derived) : "";
  } else if (patch.age !== undefined && patch.dob === undefined) {
    const cleanAge = String(patch.age).replace(/\D/g, "");
    updatedMember.age = cleanAge;
    if (!cleanAge) {
      updatedMember.dob = "";
      updatedMember.dob_day = "";
      updatedMember.dob_month = "";
      updatedMember.dob_year = "";
    } else {
      const numeric = Number(cleanAge);
      if (Number.isFinite(numeric) && numeric >= 0 && numeric <= 120) {
        const randomDob = generateRandomDobFromAge(numeric);
        const [d = "", m = "", y = ""] = randomDob.split("-");
        updatedMember.dob = randomDob;
        updatedMember.dob_day = d;
        updatedMember.dob_month = m;
        updatedMember.dob_year = y;
      } else {
        updatedMember.dob = "";
        updatedMember.dob_day = "";
        updatedMember.dob_month = "";
        updatedMember.dob_year = "";
      }
    }
  }

  // Age > 55 rider guard on individual member
  if (isMemberAgeOver55(updatedMember)) {
    if (Array.isArray(updatedMember.riders)) {
      updatedMember.riders = updatedMember.riders.filter(
        (r) => r !== "instaShield"
      );
    }
    updatedMember.instaShield = "N";
    updatedMember.insta_shield_conditions = null;
    updatedMember.medical_conditions = undefined;
  }

  const nextMembers = [...prev.members];
  nextMembers[targetIndex] = updatedMember;

  // Strip global instaShield if any member exceeds 55 years
  let instaAutoCleared = false;
  const anyOver55 = nextMembers.some(
    (m) =>
      isMemberAgeOver55(m) ||
      Number(m.age) > BAJAJ_AGE_RESTRICTED_RIDER_MAX_AGE
  );

  let nextValues: BajajQuickFormValues = { ...prev, members: nextMembers };

  if (anyOver55) {
    const instaRider = ridersData.find((r) => r.flagKey === "instaShield");
    if (instaRider && prev.selected_riders.includes(instaRider.uuid)) {
      instaAutoCleared = true;
      const nextSelected = prev.selected_riders.filter(
        (id) => id !== instaRider.uuid
      );
      const synced = syncBajajAddonFlags(
        nextSelected,
        ridersData,
        prev.rider_flags
      );
      nextValues = {
        ...nextValues,
        selected_riders: nextSelected,
        rider_flags: synced.rider_flags,
        addon23: synced.addon23,
        addon24: synced.addon24,
        addon25: synced.addon25,
      };
    }
  }

  const keysToClear = ["members"];
  const memberId = currentMember.id;
  for (const fieldKey of Object.keys(patch)) {
    keysToClear.push(`members.${targetIndex}.${fieldKey}`);
    keysToClear.push(`members[${targetIndex}].${fieldKey}`);
    if (memberId) {
      keysToClear.push(`members.${memberId}.${fieldKey}`);
    }
  }
  if (patch.dob !== undefined || patch.age !== undefined) {
    keysToClear.push(
      `members.${targetIndex}.dob`,
      `members.${targetIndex}.age`,
      `members.${targetIndex}.dob_day`,
      `members[${targetIndex}].dob`,
      `members[${targetIndex}].age`,
      `members[${targetIndex}].dob_day`
    );
  }
  if (patch.name !== undefined || patch.member_name !== undefined) {
    keysToClear.push(
      `members.${targetIndex}.name`,
      `members.${targetIndex}.member_name`,
      `members[${targetIndex}].name`,
      `members[${targetIndex}].member_name`
    );
  }

  return {
    values: nextValues,
    errors: deleteErrorKeys(prevErrors, keysToClear),
    instaAutoCleared,
  };
}
