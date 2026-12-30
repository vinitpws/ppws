import {
  buildBajajStep4Payload,
  createEmptyBajajMember,
  createEmptyMemberMedicalConditions,
} from "@/components/policy/bajaj/bajaj-proposal.utils";

describe("Bajaj Step 4 Floater per-member InstaShield & member-wise PED payload", () => {
  it("builds member-wise PED and per-member InstaShield conditions in FAMILY/Floater without leaking instaShield to policy riders", () => {
    const member1 = createEmptyBajajMember(0);
    member1.uuid = "m-1";
    member1.first_name = "VINIT";
    member1.last_name = "SHARMA";
    member1.relation = "SELF";
    member1.gender = "M";
    member1.dob = { day: "15", month: "01", year: "1992" };
    member1.sum_insured = "1500000";
    member1.rider_flags = { instaShield: "Y" };
    member1.medical_conditions = {
      ...createEmptyMemberMedicalConditions(),
      diabetes: true,
      hypothyroidism: true,
      noneOfTheAbove: false,
    };
    member1.has_pre_existing_disease = "Y";
    member1.medical_questions = {
      q1_ailments: {
        answer: "Y",
        selected_codes: ["D"],
        details: "Since 2022",
      },
    };

    const member2 = createEmptyBajajMember(1);
    member2.uuid = "m-2";
    member2.first_name = "SPOUSE";
    member2.last_name = "SHARMA";
    member2.relation = "SPOUSE";
    member2.gender = "F";
    member2.dob = { day: "15", month: "01", year: "1994" };
    member2.sum_insured = "1500000";
    member2.rider_flags = { instaShield: "N" };
    member2.has_pre_existing_disease = "N";
    member2.medical_questions = {};

    const payload = buildBajajStep4Payload({
      policyUuid: "pol-1",
      members: [member1, member2],
      selfCovered: true,
      planType: "FAMILY",
      subProductName: "MHCP Plan 9",
      policyRiderFlags: {
        addon24: "Y",
        instaShield: "Y", // Must be stripped from Floater policy-level riders
      },
      policyMedicalConditions: createEmptyMemberMedicalConditions(),
    });

    expect(payload.bajaj_json.riders.memaddflag).toBe("Y");
    expect(payload.bajaj_json.riders.instaShield).toBeUndefined();

    // Member 1: PED + InstaShield Y + diabetes/hypothyroidism
    expect(payload.members[0].has_pre_existing_disease).toBe("Y");
    expect(payload.members[0].ped.ped_details).toBe("1:D:Since 2022");
    expect(payload.members[0].ped.memasthma).toBe("0");
    expect(payload.members[0].bajaj_json.ped.ped_details).toBe("1:D:Since 2022");
    expect(payload.members[0].bajaj_json.riders).toEqual({
      instaShield: "Y",
      asthma: "N",
      cholesterol: "N",
      hypertension: "N",
      diabetes: "Y",
      obesity: "N",
      hypothyroidism: "Y",
      noneOfTheAbove: "No",
    });

    // Member 2: Clean PED ("0") + InstaShield N
    expect(payload.members[1].has_pre_existing_disease).toBe("N");
    expect(payload.members[1].ped.ped_details).toBe("0");
    expect(payload.members[1].bajaj_json.riders).toEqual({
      instaShield: "N",
      asthma: "N",
      cholesterol: "N",
      hypertension: "N",
      diabetes: "N",
      obesity: "N",
      hypothyroidism: "N",
      noneOfTheAbove: "Yes",
    });
  });

  it("sets memaddflag N for INDIVIDUAL members and zeroes proposer-only member PED", () => {
    const proposerOnly = createEmptyBajajMember(0);
    proposerOnly.is_proposer_only = true;
    proposerOnly.relation = "PROPOSER";
    proposerOnly.has_pre_existing_disease = "Y";
    proposerOnly.medical_questions = {
      q1_ailments: { answer: "Y", selected_codes: ["D"], details: "Should be zeroed" },
    };

    const insured = createEmptyBajajMember(1);
    insured.is_proposer_only = false;
    insured.relation = "SPOUSE";
    insured.dob = { day: "10", month: "05", year: "1990" };
    insured.sum_insured = "1000000";
    insured.has_pre_existing_disease = "N";
    insured.medical_questions = {
      q2_past_4_years: { answer: "Y", details: "Appendix surgery 2021" },
    };

    const payload = buildBajajStep4Payload({
      policyUuid: "pol-ind",
      members: [proposerOnly, insured],
      selfCovered: false,
      planType: "INDIVIDUAL",
      subProductName: "MHCP Plan 9",
      policyRiderFlags: {},
      policyMedicalConditions: createEmptyMemberMedicalConditions(),
    });

    expect(payload.members[0].has_pre_existing_disease).toBe("N");
    expect(payload.members[0].ped.ped_details).toBe("0");
    expect(payload.members[1].has_pre_existing_disease).toBe("Y");
    expect(payload.members[1].ped.memasthma).toBe("1:Appendix surgery 2021");
    expect(payload.members[1].bajaj_json.riders.memaddflag).toBe("N");
  });
});
