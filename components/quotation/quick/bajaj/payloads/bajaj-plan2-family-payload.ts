import type { BajajQuickFormValues } from "@/types/quick-quotation";
import {
  buildBajajVariantPayload,
  type BajajPayloadBuildOptions,
} from "./bajaj-payload.utils";

/**
 * Payload builder for Bajaj Allianz Floater (FAMILY) — Plan 2.
 */
export function buildBajajPlanTwoFamilyPayload(
  values: BajajQuickFormValues,
  previousPayload?: Record<string, any> | null,
  options?: BajajPayloadBuildOptions
): Record<string, any> {
  return buildBajajVariantPayload(
    values,
    { planVariant: "PLAN_2", familyType: "FAMILY" },
    previousPayload,
    options
  );
}
