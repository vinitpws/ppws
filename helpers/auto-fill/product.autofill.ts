import type { AppSelectOption } from "@/components/ui/app-select";
import type { ProductFormValues } from "@/types/product-master";
import { createAutoFillTag, pickFirstOptionValue } from "./shared.autofill";

/**
 * Generates valid sample values for the Master -> Product create/edit form.
 */
export function getProductAutoFillValues(options: {
  companyOptions: AppSelectOption[];
  categoryOptions: AppSelectOption[];
  currentCompany?: string;
  currentCategory?: string;
}): ProductFormValues {
  const tag = createAutoFillTag();

  return {
    product_name: `OPTIMA SECURE GOLD ${tag}`,
    insurance_company_uuid:
      options.currentCompany || pickFirstOptionValue(options.companyOptions),
    product_category_uuid:
      options.currentCategory ||
      pickFirstOptionValue(options.categoryOptions, ["HEALTH"]),
    status: "ACTIVE",
  };
}
