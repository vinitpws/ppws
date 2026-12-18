import type { BranchFormValues } from "@/types/branch";
import { createAutoFillTag } from "./shared.autofill";

/**
 * Generates valid sample values for the Master -> Branch create/edit form.
 */
export function getBranchAutoFillValues(): BranchFormValues {
  const tag = createAutoFillTag();

  return {
    name: `AHMEDABAD SATELLITE BRANCH ${tag}`,
    branch_code: `PWSBR${tag}`,
    helpline_number: "9825011223",
    email: `branch${tag}@primewealthcare.in`,
    branch_manager_name: "RAJESH SHARMA",
    branch_manager_email: `rajesh.manager${tag}@primewealthcare.in`,
    branch_manager_number: "9876543210",
    country: "INDIA",
    address_line_1: "402 TITANIUM CITY CENTRE",
    address_line_2: "100 FEET ANAND NAGAR ROAD, SATELLITE",
    state: "GUJARAT",
    city: "AHMEDABAD",
    pincode: "380015",
    status: "ACTIVE",
    location_link: "https://maps.google.com/?q=23.0225,72.5714",
  };
}
