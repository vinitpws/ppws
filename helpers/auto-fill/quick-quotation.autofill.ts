import type { AppSelectOption } from "@/components/ui/app-select";
import { createEmptyBajajMember } from "@/components/quotation/quick/bajaj/bajaj-quick-validation";
import { createEmptyGcMember } from "@/components/quotation/quick/gc/gc-quick-validation";
import {
  ageFromDob,
  computeBmi,
  computeDefaultPolicyDates,
} from "@/helpers/quotation.helper";
import type {
  BajajQuickFormValues,
  GCQuickFormValues,
} from "@/types/quick-quotation";
import {
  pickFirstOptionValue,
  pickPreferredSumInsured,
} from "./shared.autofill";

/**
 * Generates valid sample values for the Bajaj Quick Quotation form.
 */
export function getBajajQuickAutoFillValues(options: {
  current: BajajQuickFormValues;
  productOptions: AppSelectOption[];
  subProductOptions: AppSelectOption[];
  sumInsuredOptions: AppSelectOption[];
}): BajajQuickFormValues {
  const { current, productOptions, subProductOptions, sumInsuredOptions } =
    options;
  const defaultDates = computeDefaultPolicyDates(1);

  const productUuid =
    current.product_uuid &&
    productOptions.some((o) => o.value === current.product_uuid)
      ? current.product_uuid
      : pickFirstOptionValue(productOptions, ["FLOATER", "HEALTH"]);

  const subProductUuid =
    productUuid === current.product_uuid &&
    current.sub_product_uuid &&
    subProductOptions.some((o) => o.value === current.sub_product_uuid)
      ? current.sub_product_uuid
      : pickFirstOptionValue(subProductOptions, ["PLAN 9", "MHCP"]);

  const sumInsured =
    subProductUuid === current.sub_product_uuid &&
    current.sum_insured &&
    sumInsuredOptions.some((o) => o.value === current.sum_insured)
      ? current.sum_insured
      : pickPreferredSumInsured(sumInsuredOptions);

  const selfDob = "15-05-1994";
  const spouseDob = "20-08-1997";

  const selfMember = {
    ...createEmptyBajajMember(0, sumInsured),
    name: "RAJESH SHARMA",
    dob: selfDob,
    age: ageFromDob(selfDob),
    gender: "M" as const,
    relation: "SELF",
    sum_insured: sumInsured,
    height: "172",
    weight: "70",
    bmi: computeBmi("172", "70"),
  };

  const spouseMember = {
    ...createEmptyBajajMember(1, sumInsured, [selfMember]),
    name: "PRIYA SHARMA",
    dob: spouseDob,
    age: ageFromDob(spouseDob),
    gender: "F" as const,
    relation: "SPOUSE",
    sum_insured: sumInsured,
    height: "160",
    weight: "56",
    bmi: computeBmi("160", "56"),
  };

  return {
    ...current,
    business_type: "NEW BUSINESS",
    family_type: "FAMILY",
    product_uuid: productUuid,
    sub_product_uuid: subProductUuid,
    pincode: "380015",
    duration: "1",
    sum_insured: sumInsured,
    payment_frequency: "FULL",
    policy_start_date: defaultDates.policy_start_date,
    policy_end_date: defaultDates.policy_end_date,
    ped_waiting_period: "36",
    pre_hospitalization_expense: "60",
    post_hospitalization_expense: "90",
    specific_disease_waiting_period: "12",
    voluntary_co_pay: "",
    deductible: "0",
    super_cumulative_bonus: "Not Applicable",
    cumulative_bonus_options: "Not Applicable",
    procedure_wise_sub_limit: "No",
    double_sum_insured_benefit: "No",
    consumable: "No",
    include_names: true,
    members: [selfMember, spouseMember],
  };
}

/**
 * Generates valid sample values for the Generali Central Quick Quotation form.
 */
export function getGcQuickAutoFillValues(options: {
  current: GCQuickFormValues;
  categoryOptions: AppSelectOption[];
  productOptions: AppSelectOption[];
  subProductOptions: AppSelectOption[];
  sumInsuredOptions: AppSelectOption[];
}): GCQuickFormValues {
  const {
    current,
    categoryOptions,
    productOptions,
    subProductOptions,
    sumInsuredOptions,
  } = options;

  const mainProduct =
    pickFirstOptionValue(categoryOptions, ["HEALTH"]) ||
    (current.main_product &&
    categoryOptions.some((o) => o.value === current.main_product)
      ? current.main_product
      : "");

  const productType =
    mainProduct === current.main_product
      ? pickFirstOptionValue(productOptions, [
          "FG HEALTH ABSOLUTE",
          "HEALTH ABSOLUTE",
        ])
      : "";

  const coverType =
    productType && productType === current.product_type
      ? pickFirstOptionValue(subProductOptions, ["PLATINUM"])
      : "";

  const familySumInsured =
    coverType && coverType === current.cover_type
      ? current.family_sum_insured &&
        sumInsuredOptions.some((o) => o.value === current.family_sum_insured)
        ? current.family_sum_insured
        : pickPreferredSumInsured(sumInsuredOptions)
      : "";

  return {
    ...current,
    family_type: "FLOATER",
    main_product: mainProduct,
    product_type: productType,
    cover_type: coverType,
    pincode: "380015",
    duration: "1",
    family_sum_insured: familySumInsured,
    is_copay: false,
    medical_loading: false,
    include_names: true,
    zone: "Zone1",
    payment_frequency: "FULL",
    members: [
      {
        ...createEmptyGcMember(0, familySumInsured),
        name: "RAJESH SHARMA",
        age: "31-35",
        relation: "SELF",
        gender: "M",
        sum_insured: familySumInsured,
      },
      {
        ...createEmptyGcMember(1, familySumInsured),
        name: "PRIYA SHARMA",
        age: "26-30",
        relation: "SPOU",
        gender: "F",
        sum_insured: familySumInsured,
      },
    ],
  };
}
