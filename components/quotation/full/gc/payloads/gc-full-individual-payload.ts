import type { GcFullFormValues } from "@/types/full-quotation";
import {
  buildGcFullMembersPayload,
  composeGcFullPayload,
  type GcFullPayloadOptions,
  type GcFullQuotationPayload,
} from "./gc-full-payload.utils";

/**
 * Full Quotation Payload Builder for Generali Central — Individual (`INDIVIDUAL`).
 * Each covered member carries their own `sum_insured`.
 */
export function buildGcFullIndividualPayload(
  values: GcFullFormValues,
  options?: GcFullPayloadOptions
): GcFullQuotationPayload {
  const membersPayload = buildGcFullMembersPayload(
    values,
    (memberSi) => memberSi,
    options
  );

  return composeGcFullPayload(values, "INDIVIDUAL", membersPayload, options);
}
