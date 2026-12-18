import type { GCQuickFormValues } from "@/types/quick-quotation";
import {
  buildGcMembersPayload,
  composeGcPayload,
  type GcPayloadBuildOptions,
} from "./gc-payload.utils";

/**
 * Payload builder for Generali Central Individual quotations.
 * Each insured member carries their own `sum_insured` value.
 */
export function buildGcIndividualPayload(
  values: GCQuickFormValues,
  coverTypeName = "",
  previousPayload?: Record<string, any> | null,
  options?: GcPayloadBuildOptions
): Record<string, any> {
  const membersPayload = buildGcMembersPayload(
    values,
    coverTypeName,
    (memberSi) => memberSi
  );

  return composeGcPayload(
    values,
    "INDIVIDUAL",
    membersPayload,
    previousPayload,
    options
  );
}
