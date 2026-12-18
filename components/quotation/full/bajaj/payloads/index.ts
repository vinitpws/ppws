import type { BajajFullFormValues } from "@/types/full-quotation";
import {
  applyMarriedStatusForSelfSpouse,
  getOrderedMembers,
  processPincodeResponse,
  resolveBajajFullPlanVariant,
  type BajajFullPayloadOptions,
} from "./bajaj-full-payload.utils";
import { planOneFamilyPayload } from "./bajaj-full-plan1-family-payload";
import { planOneIndividualPayload } from "./bajaj-full-plan1-individual-payload";
import { planNineFamilyPayload } from "./bajaj-full-plan9-family-payload";
import { planNineIndividualPayload } from "./bajaj-full-plan9-individual-payload";

export {
  applyMarriedStatusForSelfSpouse,
  getOrderedMembers,
  planNineFamilyPayload,
  planNineIndividualPayload,
  planOneFamilyPayload,
  planOneIndividualPayload,
  processPincodeResponse,
  type BajajFullPayloadOptions,
};

/**
 * Dispatches to the exact Plan 1 / Plan 9 × Family / Individual payload builder.
 */
export function buildFullQuotationPayload(
  values: BajajFullFormValues,
  options?: BajajFullPayloadOptions
): Record<string, any> {
  const variant = resolveBajajFullPlanVariant(
    options?.subProductName || values.sub_plan || values.plan,
    options?.subProductRaw
  );

  if (variant === "PLAN_1") {
    return values.family_type === "INDIVIDUAL"
      ? planOneIndividualPayload(values, options)
      : planOneFamilyPayload(values, options);
  }

  return values.family_type === "INDIVIDUAL"
    ? planNineIndividualPayload(values, options)
    : planNineFamilyPayload(values, options);
}
