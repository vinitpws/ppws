import type { AppSelectOption } from "@/components/ui/app-select";
import type {
  RiderRow,
  SubProductFormValues,
  SumInsuredRow,
} from "@/types/product-master";
import { createAutoFillTag, pickFirstOptionValue } from "./shared.autofill";

export interface SubProductAutoFillResult {
  values: SubProductFormValues;
  sumInsuredRows: SumInsuredRow[];
  riderRows: RiderRow[];
}

/**
 * Generates valid sample values, sum insured tiers, and riders for the Master -> Sub Product form.
 */
export function getSubProductAutoFillValues(options: {
  productOptions: AppSelectOption[];
  currentProduct?: string;
}): SubProductAutoFillResult {
  const tag = createAutoFillTag();
  const now = Date.now();

  return {
    values: {
      sub_product_name: `PLATINUM FLOATER PLAN ${tag}`,
      product_uuid:
        options.currentProduct || pickFirstOptionValue(options.productOptions),
      year: "25",
      pre_hospital: "60",
      post_hospital: "90",
      copayment_enabled: true,
      copayment: "10",
      rider_enabled: true,
      status: "ACTIVE",
    },
    sumInsuredRows: [
      {
        local_id: `si-autofill-${now}-1`,
        min_age: 0,
        max_age: 60,
        total_sum: "500000",
      },
      {
        local_id: `si-autofill-${now}-2`,
        min_age: 0,
        max_age: 99,
        total_sum: "1000000",
      },
    ],
    riderRows: [
      {
        local_id: `rider-autofill-${now}-1`,
        rider_name: "AIR AMBULANCE COVER",
      },
      {
        local_id: `rider-autofill-${now}-2`,
        rider_name: "CONSUMABLE COVER",
      },
    ],
  };
}
