import type { BajajQuickFormValues } from "@/types/quick-quotation";
import {
  buildBajajVariantPayload,
  type BajajPayloadBuildOptions,
} from "./bajaj-payload.utils";

/**
 * Payload builder for Bajaj Allianz Individual — Plan 9.
 * Uses per-member sum insured along with Plan 9 features & rider flags.
 */
export function buildBajajPlanNineIndividualPayload(
  values: BajajQuickFormValues,
  previousPayload?: Record<string, any> | null,
  options?: BajajPayloadBuildOptions
): Record<string, any> {
  return buildBajajVariantPayload(
    values,
    { planVariant: "PLAN_9", familyType: "INDIVIDUAL" },
    previousPayload,
    options
  );
}
