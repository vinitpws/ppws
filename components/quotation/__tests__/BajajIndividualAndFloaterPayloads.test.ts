import { createPredefinedBajajFullFormData, createDefaultMember } from "@/components/quotation/full/bajaj/bajaj-full.initial";
import { buildBajajFullVariantPayload } from "@/components/quotation/full/bajaj/payloads/bajaj-full-payload.utils";
import {
  buildQuickQuotationPayload,
  createEmptyBajajMember,
} from "@/components/quotation/quick/bajaj/bajaj-quick-validation";
import type { BajajFullFormValues } from "@/types/full-quotation";
import type { BajajQuickFormValues } from "@/types/quick-quotation";

function makeQuickBase(
  familyType: "INDIVIDUAL" | "FAMILY"
): BajajQuickFormValues {
  return {
    company_uuid: "comp-bajaj",
    category_uuid: "cat-health",
    business_type: "NEW BUSINESS",
    family_type: familyType,
    product_uuid: familyType === "FAMILY" ? "prod-8457" : "prod-8456",
    sub_product_uuid: "sub-plan9",
    pincode: "380027",
    city: "AHMEDABAD",
    state: "GUJARAT",
    zone: "1",
    duration: "1",
    policy_period: "1200",
    sum_insured: "1500000",
    ped_waiting_period: "12",
    pre_hospitalization_expense: "60",
    post_hospitalization_expense: "90",
    specific_disease_waiting_period: "12",
    consumable: "No",
    procedure_wise_sub_limit: "No",
    double_sum_insured_benefit: "No",
    cumulative_bonus_options: "Not Applicable",
    members: [],
    selected_riders: [],
    rider_flags: {},
  };
}

describe("Bajaj Individual (8456) & Floater (8457) payloads across Quick & Full quotations", () => {
  it("builds Full Quotation INDIVIDUAL (8456) payload with per-member bajaj_json, memaddflag N, DD/MM/YYYY dob, and no root bajaj_json", () => {
    const base: BajajFullFormValues = {
      ...createPredefinedBajajFullFormData(),
      company_uuid: "comp-bajaj",
      category_uuid: "cat-health",
      product_uuid: "prod-8456",
      product_code: "8456",
      sub_product_uuid: "sub-plan9",
      family_type: "INDIVIDUAL",
      pin_code: "380027",
      city: "AHMEDABAD",
      state: "GUJARAT",
      zone: "1",
      duration: "1",
      policy_period: "1200",
      ped_waiting_period: "12",
      specific_disease_waiting: "12",
      consumable: "No",
      procedure_wise_sub_limit: "No",
      double_sum_insured_benefit: "No",
      cumulative_bonus_options: "Not Applicable",
      members: [
        createDefaultMember(0, "1500000", {
          first_name: "VINIT",
          last_name: "SHARMA",
          dob: "15-01-1992",
          age: "34",
          gender: "M",
          relation: "SELF",
          is_head: true,
          monthly_income: "50000",
        }),
        createDefaultMember(1, "1500000", {
          first_name: "SPOUSE",
          last_name: "SHARMA",
          dob: "15-01-1994",
          age: "32",
          gender: "F",
          relation: "SPOUSE",
          is_head: false,
        }),
      ],
    };

    const payload = buildBajajFullVariantPayload(base, {
      planVariant: "PLAN_9",
      familyType: "INDIVIDUAL",
    });

    expect(payload.company_type).toBe("BAJAJ");
    expect(payload.product_code).toBe("8456");
    expect(payload.family_type).toBe("INDIVIDUAL");
    expect(payload.isselfcover).toBe("Y");
    expect(payload.selfcoveredflag).toBe("Y");
    expect(payload.is_proposer).toBe("N");
    expect(payload.gross_income).toBe(50000);
    expect(payload.bajaj_json).toBeUndefined();
    expect(payload.plan_9).toBeUndefined();
    expect(payload.riders).toBeUndefined();

    expect(payload.members).toHaveLength(2);
    expect(payload.members[0].dob).toBe("15/01/1992");
    expect(payload.members[0].bajaj_json.plan_9).toEqual({
      consumable: "",
      voluntary_co_pay: "",
      cumulative_bonus_options: "NA",
      procedure_wise_sub_limit: "",
      double_sum_insured_benefit: "",
      super_cumulative_bonus_options: "",
      voluntary_aggregate_deductible: "",
    });
    expect(payload.members[0].bajaj_json.riders.memaddflag).toBe("N");
    expect(payload.members[0].bajaj_json.riders.noneOfTheAbove).toBe("Yes");
    expect(payload.members[0].bajaj_json.riders.instaShield).toBe("N");
    expect(payload.members[1].bajaj_json.riders.memaddflag).toBe("N");
  });

  it("builds Full Quotation FAMILY/FLOATER (8457) payload with policy-level bajaj_json (no instaShield) and per-member instaShield + conditions", () => {
    const base: BajajFullFormValues = {
      ...createPredefinedBajajFullFormData(),
      company_uuid: "comp-bajaj",
      category_uuid: "cat-health",
      product_uuid: "prod-8457",
      product_code: "8457",
      sub_product_uuid: "sub-plan9",
      family_type: "FAMILY",
      pin_code: "380027",
      city: "AHMEDABAD",
      state: "GUJARAT",
      zone: "1",
      duration: "1",
      sum_insured: "1500000",
      ped_waiting_period: "12",
      specific_disease_waiting: "12",
      rider_flags: {
        instaShield: "Y", // Must NOT appear at policy level for FAMILY
        addon24: "Y",
      },
      members: [
        createDefaultMember(0, "1500000", {
          first_name: "VINIT",
          last_name: "SHARMA",
          dob: "15-01-1992",
          age: "34",
          gender: "M",
          marital_status: "M",
          relation: "SELF",
          is_head: true,
          monthly_income: "50000",
          rider_flags: { instaShield: "Y" },
          medical_conditions: {
            asthma: false,
            cholesterol: false,
            hypertension: false,
            diabetes: false,
            obesity: false,
            hypothyroidism: true,
            noneOfTheAbove: false,
          },
        }),
        createDefaultMember(1, "1500000", {
          first_name: "SPOUSE",
          last_name: "SHARMA",
          dob: "15-01-1994",
          age: "32",
          gender: "F",
          marital_status: "M",
          relation: "SPOUSE",
          is_head: false,
          rider_flags: { instaShield: "N" },
        }),
      ],
    };

    const payload = buildBajajFullVariantPayload(base, {
      planVariant: "PLAN_9",
      familyType: "FAMILY",
    });

    expect(payload.product_code).toBe("8457");
    expect(payload.family_type).toBe("FAMILY");
    expect(payload.sum_insured).toBe("1500000");
    expect(payload.bajaj_json.riders.memaddflag).toBe("Y");
    expect(payload.bajaj_json.riders.instaShield).toBeUndefined();
    expect(payload.bajaj_json.riders.hypothyroidism).toBeUndefined();
    expect(payload.bajaj_json.riders.noneOfTheAbove).toBeUndefined();

    expect(payload.members[0].bajaj_json).toEqual({
      isselfcover: "Y",
      selfcoveredflag: "Y",
      is_proposer: "N",
      riders: {
        instaShield: "Y",
        asthma: "N",
        cholesterol: "N",
        hypertension: "N",
        diabetes: "N",
        obesity: "N",
        hypothyroidism: "Y",
        noneOfTheAbove: "No",
      },
    });

    expect(payload.members[1].bajaj_json).toEqual({
      isselfcover: "Y",
      selfcoveredflag: "Y",
      is_proposer: "N",
      riders: {
        instaShield: "N",
        asthma: "N",
        cholesterol: "N",
        hypertension: "N",
        diabetes: "N",
        obesity: "N",
        hypothyroidism: "N",
        noneOfTheAbove: "Yes",
      },
    });
  });

  it("builds Quick Quotation INDIVIDUAL (8456) and FAMILY (8457) payloads matching member-wise riders and DD/MM/YYYY dob", () => {
    const quickInd = makeQuickBase("INDIVIDUAL");
    quickInd.members = [
      {
        ...createEmptyBajajMember(0, "1500000"),
        name: "VINIT SHARMA",
        dob: "15-01-1992",
        age: "34",
        relation: "SELF",
        gender: "M",
        sum_insured: "1500000",
      },
    ];

    const indPayload = buildQuickQuotationPayload(quickInd, null, {
      subProductName: "Plan 9",
      productCode: "8456",
    });

    expect(indPayload.product_code).toBe("8456");
    expect(indPayload.bajaj_json).toBeUndefined();
    expect(indPayload.gross_income).toBe(50000);
    expect(indPayload.members[0].dob).toBe("1992-01-15");
    expect(indPayload.members[0].bajaj_json.riders.memaddflag).toBe("N");
    expect(indPayload.members[0].bajaj_json.plan_9.consumable).toBe("");

    const quickFam = makeQuickBase("FAMILY");
    quickFam.members = [
      {
        ...createEmptyBajajMember(0, "1500000"),
        name: "VINIT SHARMA",
        dob: "15-01-1992",
        age: "34",
        relation: "SELF",
        gender: "M",
        instaShield: "Y",
        medical_conditions: {
          asthma: false,
          cholesterol: false,
          hypertension: true,
          diabetes: false,
          obesity: false,
          hypothyroidism: true,
          noneOfTheAbove: false,
        },
      },
      {
        ...createEmptyBajajMember(1, "1500000"),
        name: "SPOUSE SHARMA",
        dob: "15-01-1994",
        age: "32",
        relation: "SPOUSE",
        gender: "F",
        instaShield: "N",
      },
    ];

    const famPayload = buildQuickQuotationPayload(quickFam, null, {
      subProductName: "Plan 9",
      productCode: "8457",
    });

    expect(famPayload.product_code).toBe("8457");
    expect(famPayload.bajaj_json.riders.memaddflag).toBe("Y");
    expect(famPayload.bajaj_json.riders.instaShield).toBeUndefined();
    expect(famPayload.members[0].bajaj_json).toEqual({
      isselfcover: "Y",
      selfcoveredflag: "Y",
      is_proposer: "N",
      riders: {
        instaShield: "Y",
        asthma: "N",
        cholesterol: "N",
        hypertension: "Y",
        diabetes: "N",
        obesity: "N",
        hypothyroidism: "Y",
        noneOfTheAbove: "No",
      },
    });
    expect(famPayload.members[1].bajaj_json.riders.instaShield).toBe("N");
    expect(famPayload.members[1].bajaj_json.riders.noneOfTheAbove).toBe("Yes");
  });
});
