import type { GcFullFormValues } from "@/types/full-quotation";
import {
  buildGcFullMembersPayload,
  composeGcFullPayload,
  type GcFullPayloadOptions,
  type GcFullQuotationPayload,
} from "./gc-full-payload.utils";

/**
 * Full Quotation Payload Builder for Generali Central — Family Floater (`FAMILY`).
 * All covered members share `values.family_sum_insured`.
 */
export function buildGcFullFloaterPayload(
  values: GcFullFormValues,
  options?: GcFullPayloadOptions
): GcFullQuotationPayload {
  const membersPayload = buildGcFullMembersPayload(
    values,
    () => values.family_sum_insured,
    options
  );

  return composeGcFullPayload(values, "FAMILY", membersPayload, options);
}
