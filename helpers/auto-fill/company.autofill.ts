import type { CompanyFormValues } from "@/types/company";
import { createAutoFillTag, createSampleLogoPngFile } from "./shared.autofill";

/**
 * Generates valid sample values for the Master -> Company create/edit form.
 */
export function getCompanyAutoFillValues(
  existing?: Pick<CompanyFormValues, "company_logo" | "company_logo_preview">
): CompanyFormValues {
  const tag = createAutoFillTag();

  return {
    insurance_company_name: `PRIME CARE HEALTH INSURANCE ${tag}`,
    ado_code: `ADO${tag}`,
    short_name: `PCHI${tag}`,
    helpline_no: "18001024488",
    email: `support.company${tag}@primewealthcare.in`,
    zone_head: "VIKRAM PATEL",
    zone_head_mobile: "9898011223",
    zone_head_email: `vikram.patel${tag}@primewealthcare.in`,
    company_logo: existing?.company_logo || "",
    company_logo_preview: existing?.company_logo_preview || "",
    insurance_type: "HEALTH",
    address_line1: "UNIT 604, 6TH FLOOR, TOWER B",
    address_line2: "SG HIGHWAY, PRAHLAD NAGAR",
    city: "AHMEDABAD",
    state: "GUJARAT",
    pincode: "380015",
    status: "ACTIVE",
  };
}

export { createSampleLogoPngFile as createCompanyLogoSampleFile };
