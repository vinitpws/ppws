import type { BajajFullFormValues } from "@/types/full-quotation";
import {
  buildBajajFullVariantPayload,
  type BajajFullPayloadOptions,
} from "./bajaj-full-payload.utils";

/**
 * Full Quotation Payload Builder: Plan 1 + Individual (`INDIVIDUAL`, product code `8456`).
 */
export function planOneIndividualPayload(
  values: BajajFullFormValues,
  options?: BajajFullPayloadOptions
): Record<string, any> {
  return buildBajajFullVariantPayload(
    values,
    { planVariant: "PLAN_1", familyType: "INDIVIDUAL" },
    options
  );
}
