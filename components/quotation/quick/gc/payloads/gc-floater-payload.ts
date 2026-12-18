import type { GCQuickFormValues } from "@/types/quick-quotation";
import {
  buildGcMembersPayload,
  composeGcPayload,
  type GcPayloadBuildOptions,
} from "./gc-payload.utils";

/**
 * Payload builder for Generali Central Family Floater quotations.
 * All insured members share `values.family_sum_insured`.
 */
export function buildGcFloaterPayload(
  values: GCQuickFormValues,
  coverTypeName = "",
  previousPayload?: Record<string, any> | null,
  options?: GcPayloadBuildOptions
): Record<string, any> {
  const membersPayload = buildGcMembersPayload(
    values,
    coverTypeName,
    () => values.family_sum_insured
  );

  return composeGcPayload(
    values,
    "FAMILY",
    membersPayload,
    previousPayload,
    options
  );
}
