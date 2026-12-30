import {
  ageToGcAgeBand,
  dedupeQuotations,
  filterLoadedQuotations,
  formatLookupDuration,
  formatLookupInr,
  mapLookupToFullForm,
  mapLookupToQuickForm,
} from "@/helpers/quotationLookup";
import { normalizeQuotation } from "@/queries/quotation/quotation.queries";
import type { BajajFullFormValues, GcFullFormValues } from "@/types/full-quotation";
import type { BajajQuickFormValues, GCQuickFormValues } from "@/types/quick-quotation";

const sampleBajajRaw = {
  Quotation_details: {
    uuid: "quote-bajaj-1",
    unique_code: "QT-BAJAJ-101",
    first_name: "Rajesh",
    middle_name: "Kumar",
    last_name: "Sharma",
    full_name: "Rajesh Kumar Sharma",
    gender: "M",
    dob: "15/05/1992",
    mobile: "9876543210",
    email: "rajesh@example.com",
    pin_code: "380015",
    city: "Ahmedabad",
    state: "Gujarat",
    zone: "1",
    marital_status: "M",
    rm_uuid: "rm-001",
    rm_name: "Anita Desai",
    insurance_company_uuid: "comp-bajaj",
    insurance_company_name: "BAJAJ GENERAL INSURANCE COMPANY",
    product_category_uuid: "cat-health",
    product_category_name: "HEALTH",
    product_uuid: "prod-bajaj-fam",
    product_name: "BAJAJ HEALTH CARE FLOATER",
    sub_product_uuid: "sub-plan-9",
    sub_product_name: "MHCP Plan 9",
    family_type: "FAMILY",
    business_type: "PORT",
    pre_installment: "2",
    installment: "YEARLY",
    sum_insured: "1000000",
    isselfcover: "Y",
    bajaj_json: {
      roomRent: "Actual",
      ped_waiting_period: "24",
      pre_hospitalization_expense: "60",
      post_hospitalization_expense: "90",
      specific_disease_waiting_period: "24",
      plan_9: {
        voluntary_co_pay: "10%",
        voluntary_aggregate_deductible: "25000",
        cumulative_bonus_options: "50%",
        consumable: "Y",
      },
      riders: {
        addon23: "Y",
        addon24: "Y",
        addon25: "Y",
        instaShield: "Y",
        diabetes: "Y",
      },
    },
  },
  Quotation_members: [
    {
      uuid: "mem-1",
      first_name: "Rajesh",
      middle_name: "Kumar",
      last_name: "Sharma",
      relation: "SELF",
      gender: "M",
      dob: "15/05/1992",
      age: "34",
      height: "172",
      weight: "70",
      sum_insured: "1000000",
      is_head: true,
      smoking: "YES",
      tobacco: false,
      occupation: "SALARIED",
      monthly_income: "80000",
    },
    {
      uuid: "mem-2",
      first_name: "Priya",
      last_name: "Sharma",
      relation: "SPOU",
      gender: "F",
      dob: "20/08/1995",
      age: "31",
      height: "160",
      weight: "56",
      sum_insured: "1000000",
      is_head: false,
    },
  ],
};

describe("quotationLookup helpers and mappers", () => {
  it("formats INR currency and duration labels cleanly", () => {
    expect(formatLookupInr("500000")).toBe("₹5,00,000");
    expect(formatLookupInr(1000000)).toBe("₹10,00,000");
    expect(formatLookupInr("—")).toBe("—");
    expect(formatLookupDuration("1")).toBe("1 Year");
    expect(formatLookupDuration("2 Years")).toBe("2 Years");
    expect(formatLookupDuration("—")).toBe("—");
  });

  it("deduplicates and filters quotations by code, name, mobile, and plan", () => {
    const q1 = normalizeQuotation(sampleBajajRaw);
    const q1Dup = normalizeQuotation(sampleBajajRaw);
    const q2 = normalizeQuotation({
      Quotation_details: {
        uuid: "quote-gc-1",
        unique_code: "QT-GC-202",
        full_name: "Meera Shah",
        mobile: "9988776655",
        insurance_company_name: "GENERALI CENTRAL",
        product_name: "FG HEALTH ABSOLUTE",
        sub_product_name: "Platinum",
        sum_insured: "500000",
        duration: "1",
      },
      Quotation_members: [],
    });

    const deduped = dedupeQuotations([q1, q1Dup, q2]);
    expect(deduped).toHaveLength(2);

    expect(filterLoadedQuotations(deduped, "QT-GC-202")).toHaveLength(1);
    expect(filterLoadedQuotations(deduped, "Rajesh")).toHaveLength(1);
    expect(filterLoadedQuotations(deduped, "9988776655")).toHaveLength(1);
  });

  it("maps age to GC age bands", () => {
    expect(ageToGcAgeBand("10")).toBe("0-17");
    expect(ageToGcAgeBand("24")).toBe("18-25");
    expect(ageToGcAgeBand("34")).toBe("31-35");
    expect(ageToGcAgeBand("60", true)).toBe("60-65");
  });

  it("maps normalized lookup details for generic full/quick form inspection", () => {
    const item = normalizeQuotation(sampleBajajRaw);
    const normalized = mapLookupToFullForm(item);

    expect(normalized.proposer.first_name).toBe("Rajesh");
    expect(normalized.proposer.day).toBe("15");
    expect(normalized.proposer.month).toBe("05");
    expect(normalized.proposer.year).toBe("1992");
    expect(normalized.proposer.pincode).toBe("380015");
    expect(normalized.proposer.risk_manager_uuid).toBe("rm-001");
    expect(normalized.plan.pre_installment).toBe("2");
    expect(normalized.plan.business_type).toBe("PORT");
    expect(normalized.members).toHaveLength(2);
    expect(normalized.members[1].gc_relation).toBe("SPOU");
    expect(normalized.members[1].bajaj_relation).toBe("SPOUSE");
  });

  it("maps quotation into Bajaj Full and Generali Full forms", () => {
    const item = normalizeQuotation(sampleBajajRaw);

    const bajajBase: BajajFullFormValues = {
      company_uuid: "comp-bajaj",
      category_uuid: "cat-health",
      business_type: "NEW",
      family_type: "FAMILY",
      product_uuid: "",
      product_code: "8457",
      sub_product_uuid: "",
      plan: "Plan 9",
      sub_plan: "MHCP Plan 9",
      pin_code: "",
      city: "",
      state: "",
      zone: "",
      duration: "1",
      policy_period: "1200",
      policy_start_date: "",
      policy_end_date: "",
      payment_frequency: "FULL",
      sum_insured: "",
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
      selected_riders: [],
      rider_flags: {},
      rider_amounts: {},
      medical_conditions: {
        asthma: false,
        cholesterol: false,
        hypertension: false,
        diabetes: false,
        obesity: false,
        hypothyroidism: false,
        noneOfTheAbove: true,
      },
      members: [],
    };

    const bajajResult = mapLookupToFullForm(item, {
      targetCompany: "BAJAJ",
      current: bajajBase,
    });

    expect(bajajResult.values.business_type).toBe("PORT");
    expect(bajajResult.values.duration).toBe("2");
    expect(bajajResult.values.pin_code).toBe("380015");
    expect(bajajResult.values.sum_insured).toBe("1000000");
    expect(bajajResult.values.voluntary_co_pay).toBe("10%");
    expect(bajajResult.values.voluntary_aggregate_deductible).toBe("25000");
    expect(bajajResult.values.consumable).toBe("Yes");
    expect(bajajResult.values.medical_conditions.diabetes).toBe(true);
    expect(bajajResult.values.members).toHaveLength(2);
    expect(bajajResult.values.members[0].is_smoking).toBe(true);
    expect(bajajResult.values.members[1].relation).toBe("SPOUSE");

    const gcBase: GcFullFormValues = {
      company_uuid: "comp-gc",
      family_type: "Floater",
      category_uuid: "",
      product_uuid: "",
      sub_product_uuid: "",
      pincode: "",
      duration: "1",
      family_sum_insured: "",
      isSelfCovered: true,
      is_copay: false,
      medical_loading: false,
      payment_frequency: "FULL",
      zone: "Zone1",
      members: [],
    };

    const gcResult = mapLookupToFullForm(item, {
      targetCompany: "GENERALI_CENTRAL",
      current: gcBase,
    });
    expect(gcResult.values.pincode).toBe("380015");
    expect(gcResult.values.duration).toBe("2");
    expect(gcResult.values.members[1].relation).toBe("SPOU");
  });

  it("maps quotation into Bajaj Quick and Generali Quick forms", () => {
    const item = normalizeQuotation(sampleBajajRaw);

    const bajajQuickBase: BajajQuickFormValues = {
      company_uuid: "comp-bajaj",
      category_uuid: "cat-health",
      business_type: "NEW BUSINESS",
      family_type: "FAMILY",
      product_uuid: "",
      sub_product_uuid: "",
      pincode: "",
      city: "",
      state: "",
      zone: "",
      duration: "1",
      sum_insured: "",
      members: [],
      selected_riders: [],
      rider_flags: {},
    };

    const bajajQuick = mapLookupToQuickForm(item, {
      targetCompany: "BAJAJ",
      current: bajajQuickBase,
    });

    expect(bajajQuick.values.business_type).toBe("PORTABILITY");
    expect(bajajQuick.values.duration).toBe("2");
    expect(bajajQuick.values.sum_insured).toBe("1000000");
    expect(bajajQuick.values.include_names).toBe(true);
    expect(bajajQuick.values.members[0].dob_day).toBe("15");
    expect(bajajQuick.values.members[0].dob_month).toBe("05");
    expect(bajajQuick.values.members[0].dob_year).toBe("1992");

    const gcQuickBase: GCQuickFormValues = {
      company_uuid: "comp-gc",
      family_type: "FLOATER",
      main_product: "",
      product_type: "",
      cover_type: "",
      pincode: "",
      duration: "1",
      family_sum_insured: "",
      is_copay: false,
      medical_loading: false,
      include_names: false,
      zone: "Zone1",
      payment_frequency: "FULL",
      members: [],
    };

    const gcQuick = mapLookupToQuickForm(item, {
      targetCompany: "GENERALI_CENTRAL",
      current: gcQuickBase,
    });

    expect(gcQuick.values.pincode).toBe("380015");
    expect(gcQuick.values.duration).toBe("2");
    expect(gcQuick.values.family_sum_insured).toBe("1000000");
    expect(gcQuick.values.members[0].age).toBe("31-35");
    expect(gcQuick.values.members[1].relation).toBe("SPOU");
  });
});
