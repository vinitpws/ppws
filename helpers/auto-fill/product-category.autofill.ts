import type { ProductCategoryFormValues } from "@/types/product-master";
import { createAutoFillTag } from "./shared.autofill";

/**
 * Generates valid sample values for the Master -> Product Category create/edit form.
 */
export function getProductCategoryAutoFillValues(): ProductCategoryFormValues {
  const tag = createAutoFillTag();

  return {
    product_category_name: `HEALTH CARE PLUS ${tag}`,
    status: "ACTIVE",
  };
}
