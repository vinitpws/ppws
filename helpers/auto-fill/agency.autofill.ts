import type { AppSelectOption } from "@/components/ui/app-select";
import type { AgencyFormValues } from "@/types/agency";
import {
  createAutoFillTag,
  formatIsoDate,
  pickFirstOptionValue,
} from "./shared.autofill";

/**
 * Generates valid sample values for the Master -> Agency create/edit form.
 */
export function getAgencyAutoFillValues(options: {
  companyOptions: AppSelectOption[];
  branchOptions: AppSelectOption[];
  currentCompany?: string;
  currentBranch?: string;
}): AgencyFormValues {
  const tag = createAutoFillTag();
  const fromDate = new Date();
  const tillDate = new Date(fromDate);
  tillDate.setFullYear(tillDate.getFullYear() + 3);

  return {
    select_company:
      options.currentCompany || pickFirstOptionValue(options.companyOptions),
    select_branch:
      options.currentBranch || pickFirstOptionValue(options.branchOptions),
    agency_code: `AGY${tag}`,
    agency_name: `PRIME WEALTH AGENCY ${tag}`,
    license_no: `IRDA-AG-${tag}99`,
    license_valid_from: formatIsoDate(fromDate),
    license_valid_till: formatIsoDate(tillDate),
    branch_manager_name: "SANJAY MEHTA",
    branch_manager_number: "9825098765",
    sales_manager_name: "PRIYA DESAI",
    sales_manager_number: "9898054321",
    company_percentage: "15",
    helpline_number: "9876501234",
    email: `agency${tag}@primewealthcare.in`,
    address_line1: "301 SHIVALIK SHILP",
    address_line2: "ISKCON CROSS ROAD, SG HIGHWAY",
    state: "GUJARAT",
    city: "Ahmedabad",
    country: "INDIA",
    status: "ACTIVE",
    pincode: "380015",
  };
}
