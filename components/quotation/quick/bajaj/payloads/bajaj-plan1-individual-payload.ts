import type { BajajQuickFormValues } from "@/types/quick-quotation";
import {
  buildBajajVariantPayload,
  type BajajPayloadBuildOptions,
} from "./bajaj-payload.utils";

/**
 * Payload builder for Bajaj Allianz Individual — Plan 1.
 */
export function buildBajajPlanOneIndividualPayload(
  values: BajajQuickFormValues,
  previousPayload?: Record<string, any> | null,
  options?: BajajPayloadBuildOptions
): Record<string, any> {
  return buildBajajVariantPayload(
    values,
    { planVariant: "PLAN_1", familyType: "INDIVIDUAL" },
    previousPayload,
    options
  );
}
