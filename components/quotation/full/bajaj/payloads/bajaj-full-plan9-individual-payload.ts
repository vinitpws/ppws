import type { BajajFullFormValues } from "@/types/full-quotation";
import {
  buildBajajFullVariantPayload,
  type BajajFullPayloadOptions,
} from "./bajaj-full-payload.utils";

/**
 * Full Quotation Payload Builder: Plan 9 + Individual (`INDIVIDUAL`, product code `8456`).
 */
export function planNineIndividualPayload(
  values: BajajFullFormValues,
  options?: BajajFullPayloadOptions
): Record<string, any> {
  return buildBajajFullVariantPayload(
    values,
    { planVariant: "PLAN_9", familyType: "INDIVIDUAL" },
    options
  );
}
