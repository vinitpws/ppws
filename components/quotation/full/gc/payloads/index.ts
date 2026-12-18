import type { GcFullFormValues } from "@/types/full-quotation";
import { buildGcFullFloaterPayload } from "./gc-full-floater-payload";
import { buildGcFullIndividualPayload } from "./gc-full-individual-payload";
import type { GcFullPayloadOptions, GcFullQuotationPayload } from "./gc-full-payload.utils";

export { buildGcFullFloaterPayload } from "./gc-full-floater-payload";
export { buildGcFullIndividualPayload } from "./gc-full-individual-payload";
export type {
  GcFullPayloadMember,
  GcFullPayloadOptions,
  GcFullQuotationPayload,
} from "./gc-full-payload.utils";

export function buildGcFullQuotationPayload(
  values: GcFullFormValues,
  options?: GcFullPayloadOptions
): GcFullQuotationPayload {
  if (values.family_type === "Individual") {
    return buildGcFullIndividualPayload(values, options);
  }
  return buildGcFullFloaterPayload(values, options);
}
