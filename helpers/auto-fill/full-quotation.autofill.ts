import type { AppSelectOption } from "@/components/ui/app-select";
import { BAJAJ_PRODUCT_CODES } from "@/components/quotation/full/bajaj/bajaj-full.constants";
import {
  createDefaultMedicalConditions,
  createDefaultMember,
  detectIsPlan1,
} from "@/components/quotation/full/bajaj/bajaj-full.initial";
import { createEmptyGcFullMember } from "@/components/quotation/full/gc/gc-full-validation";
import {
  ageFromDob,
  computeBmi,
  computeDefaultPolicyDates,
} from "@/helpers/quotation.helper";
import type {
  BajajFullFormValues,
  GcFullFormValues,
} from "@/types/full-quotation";
import type {
  QuotationProductOption,
  QuotationSubProductOption,
} from "@/types/quick-quotation";
import {
  pickFirstOptionValue,
  pickPreferredSumInsured,
} from "./shared.autofill";

/**
 * Generates valid sample values for the Bajaj Full Quotation form.
 */
export function getBajajFullAutoFillValues(options: {
  current: BajajFullFormValues;
  products: QuotationProductOption[];
  subProducts: QuotationSubProductOption[];
  sumInsuredOptions: AppSelectOption[];
  occupationOptions: AppSelectOption[];
}): BajajFullFormValues {
  const {
    current,
    products,
    subProducts,
    sumInsuredOptions,
    occupationOptions,
  } = options;

  const defaultDates = computeDefaultPolicyDates(1);

  const productOptions: AppSelectOption[] = products.map((p) => ({
    label: p.product_name,
    value: p.uuid,
  }));
  const subProductOptions: AppSelectOption[] = subProducts.map((s) => ({
    label: s.sub_product_name,
    value: s.uuid,
  }));

  const productUuid =
    current.product_uuid &&
    productOptions.some((o) => o.value === current.product_uuid)
      ? current.product_uuid
      : pickFirstOptionValue(productOptions, ["FLOATER", "FAMILY", "HEALTH"]);

  const matchedProduct = products.find((p) => p.uuid === productUuid);
  const productCode = String(
    matchedProduct?.raw?.product_code ||
      matchedProduct?.raw?.code ||
      BAJAJ_PRODUCT_CODES.FAMILY
  );

  const subProductUuid =
    productUuid === current.product_uuid &&
    current.sub_product_uuid &&
    subProductOptions.some((o) => o.value === current.sub_product_uuid)
      ? current.sub_product_uuid
      : pickFirstOptionValue(subProductOptions, ["PLAN 9", "MHCP"]);

  const matchedSub = subProducts.find((s) => s.uuid === subProductUuid);
  const isP1 = matchedSub
    ? detectIsPlan1(matchedSub.sub_product_name, matchedSub.raw)
    : false;

  const sumInsured =
    subProductUuid === current.sub_product_uuid &&
    current.sum_insured &&
    sumInsuredOptions.some((o) => o.value === current.sum_insured)
      ? current.sum_insured
      : pickPreferredSumInsured(sumInsuredOptions);

  const occupationCode = pickFirstOptionValue(occupationOptions);

  const selfDob = "15-05-1994";
  const spouseDob = "20-08-1997";

  const selfMember = createDefaultMember(0, sumInsured, {
    id: 1,
    first_name: "Rajesh",
    middle_name: "Kumar",
    last_name: "Sharma",
    dob: selfDob,
    age: ageFromDob(selfDob),
    gender: "M",
    marital_status: "M",
    relation: "SELF",
    occupation_code: occupationCode,
    monthly_income: "85000",
    height: "172",
    weight: "70",
    bmi: computeBmi("172", "70"),
    is_head: true,
    is_proposer: false,
    mobile: "9876543210",
    alternate_mobile: "",
    email: "rajesh.sharma@primewealthcare.in",
    is_smoking: false,
    is_tobacco: false,
    selected_riders: current.selected_riders,
    rider_flags: current.rider_flags,
    medical_conditions: createDefaultMedicalConditions(),
  });

  const spouseMember = createDefaultMember(1, sumInsured, {
    id: 2,
    first_name: "Priya",
    middle_name: "Rajesh",
    last_name: "Sharma",
    dob: spouseDob,
    age: ageFromDob(spouseDob),
    gender: "F",
    marital_status: "M",
    relation: "SPOUSE",
    occupation_code: occupationCode,
    monthly_income: "45000",
    height: "160",
    weight: "56",
    bmi: computeBmi("160", "56"),
    is_head: false,
    is_proposer: false,
    mobile: "",
    alternate_mobile: "",
    email: "",
    is_smoking: false,
    is_tobacco: false,
    selected_riders: current.selected_riders,
    rider_flags: current.rider_flags,
    medical_conditions: createDefaultMedicalConditions(),
  });

  return {
    ...current,
    business_type: "NEW",
    family_type: "FAMILY",
    product_uuid: productUuid,
    product_code: productCode,
    sub_product_uuid: subProductUuid,
    plan: isP1 ? "Plan 1" : "Plan 9",
    sub_plan: isP1 ? "MHCP Plan 1" : "MHCP Plan 9",
    pin_code: "380015",
    duration: "1",
    policy_period: "1200",
    policy_start_date: defaultDates.policy_start_date,
    policy_end_date: defaultDates.policy_end_date,
    payment_frequency: "FULL",
    sum_insured: sumInsured,
    selfcoveredflag: true,
    ped_waiting_period: "36",
    pre_hospitalization: "60",
    post_hospitalization: "90",
    specific_disease_waiting: "12",
    voluntary_co_pay: "",
    voluntary_aggregate_deductible: "0",
    consumable: "No",
    super_cumulative_bonus: "Not Applicable",
    cumulative_bonus_options: "Not Applicable",
    procedure_wise_sub_limit: "No",
    double_sum_insured_benefit: "No",
    roomRent: "Actual",
    medical_conditions: createDefaultMedicalConditions(),
    members: [selfMember, spouseMember],
  };
}

/**
 * Generates valid sample values for the Generali Central Full Quotation form.
 */
export function getGcFullAutoFillValues(options: {
  current: GcFullFormValues;
  categoryOptions: AppSelectOption[];
  productOptions: AppSelectOption[];
  subProductOptions: AppSelectOption[];
  sumInsuredOptions: AppSelectOption[];
}): GcFullFormValues {
  const {
    current,
    categoryOptions,
    productOptions,
    subProductOptions,
    sumInsuredOptions,
  } = options;

  const categoryUuid =
    pickFirstOptionValue(categoryOptions, ["HEALTH"]) ||
    (current.category_uuid &&
    categoryOptions.some((o) => o.value === current.category_uuid)
      ? current.category_uuid
      : "");

  const productUuid =
    categoryUuid === current.category_uuid
      ? pickFirstOptionValue(productOptions, [
          "FG HEALTH ABSOLUTE",
          "HEALTH ABSOLUTE",
        ])
      : "";

  const subProductUuid =
    productUuid && productUuid === current.product_uuid
      ? pickFirstOptionValue(subProductOptions, ["PLATINUM"])
      : "";

  const familySumInsured =
    subProductUuid && subProductUuid === current.sub_product_uuid
      ? current.family_sum_insured &&
        sumInsuredOptions.some((o) => o.value === current.family_sum_insured)
        ? current.family_sum_insured
        : pickPreferredSumInsured(sumInsuredOptions)
      : "";

  const selfMember = createEmptyGcFullMember(0, familySumInsured, {
    id: 1,
    first_name: "Rajesh",
    middle_name: "Kumar",
    last_name: "Sharma",
    gender: "M",
    birth_date: "15-05-1994",
    relation: "SELF",
    marital_status: "M",
    mobile: "9876543210",
    alternate_mobile: "",
    email: "rajesh.sharma@primewealthcare.in",
    height: "172",
    weight: "70",
    is_head: true,
    is_proposer: false,
    is_smoke: false,
    is_tobacco: false,
  });

  const spouseMember = createEmptyGcFullMember(1, familySumInsured, {
    id: 2,
    first_name: "Priya",
    middle_name: "Rajesh",
    last_name: "Sharma",
    gender: "F",
    birth_date: "20-08-1997",
    relation: "SPOU",
    marital_status: "M",
    mobile: "",
    alternate_mobile: "",
    email: "",
    height: "160",
    weight: "56",
    is_head: false,
    is_proposer: false,
    is_smoke: false,
    is_tobacco: false,
  });

  return {
    ...current,
    family_type: "Floater",
    category_uuid: categoryUuid,
    product_uuid: productUuid,
    sub_product_uuid: subProductUuid,
    pincode: "380015",
    duration: "1",
    family_sum_insured: familySumInsured,
    isSelfCovered: true,
    is_copay: false,
    medical_loading: false,
    payment_frequency: "FULL",
    zone: "Zone1",
    members: [selfMember, spouseMember],
  };
}
