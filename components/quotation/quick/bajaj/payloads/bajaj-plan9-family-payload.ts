import type { BajajQuickFormValues } from "@/types/quick-quotation";
import {
  buildBajajVariantPayload,
  type BajajPayloadBuildOptions,
} from "./bajaj-payload.utils";

/**
 * Payload builder for Bajaj Allianz Floater (FAMILY) — Plan 9.
 * Includes full Plan 9 additional features & rider flags.
 */
export function buildBajajPlanNineFamilyPayload(
  values: BajajQuickFormValues,
  previousPayload?: Record<string, any> | null,
  options?: BajajPayloadBuildOptions
): Record<string, any> {
  return buildBajajVariantPayload(
    values,
    { planVariant: "PLAN_9", familyType: "FAMILY" },
    previousPayload,
    options
  );
}
