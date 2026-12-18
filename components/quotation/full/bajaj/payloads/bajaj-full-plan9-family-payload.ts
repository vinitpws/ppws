import type { BajajFullFormValues } from "@/types/full-quotation";
import {
  buildBajajFullVariantPayload,
  type BajajFullPayloadOptions,
} from "./bajaj-full-payload.utils";

/**
 * Full Quotation Payload Builder: Plan 9 + Family Floater (`FAMILY`, product code `8457`).
 */
export function planNineFamilyPayload(
  values: BajajFullFormValues,
  options?: BajajFullPayloadOptions
): Record<string, any> {
  return buildBajajFullVariantPayload(
    values,
    { planVariant: "PLAN_9", familyType: "FAMILY" },
    options
  );
}
