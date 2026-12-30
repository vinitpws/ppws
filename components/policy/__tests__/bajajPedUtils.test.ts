import {
  formatPedDisplayRemarks,
  getMemberNonStpSummary,
} from "@/components/policy/bajaj/bajaj-ped.utils";

describe("bajaj-ped.utils display & merging", () => {
  describe("formatPedDisplayRemarks", () => {
    it("cleans leading/trailing punctuation, normalizes commas, and collapses whitespace", () => {
      expect(
        formatPedDisplayRemarks(" : ; , Mild   diabetes , ,  on   metformin ; ")
      ).toBe("Mild diabetes, on metformin");
    });

    it("adds a space after numbered prefixes without altering decimals", () => {
      expect(
        formatPedDisplayRemarks("1.Diabetes since 2020, 3.Do walk daily, HbA1c 6.5%")
      ).toBe("1. Diabetes since 2020, 3. Do walk daily, HbA1c 6.5%");
    });

    it("strips raw 1:D,CD,OTHER: and 1: prefixes", () => {
      expect(
        formatPedDisplayRemarks("1:D,CD,OTHER:  : 3.Do regular checkup ; ")
      ).toBe("3. Do regular checkup");

      expect(formatPedDisplayRemarks("1:D,CD,OTHER:")).toBe("");
      expect(formatPedDisplayRemarks("1:High BP")).toBe("High BP");
    });

    it("returns empty string for empty, null, undefined, or bare flags", () => {
      expect(formatPedDisplayRemarks(null)).toBe("");
      expect(formatPedDisplayRemarks(undefined)).toBe("");
      expect(formatPedDisplayRemarks("")).toBe("");
      expect(formatPedDisplayRemarks("0")).toBe("");
      expect(formatPedDisplayRemarks("1")).toBe("");
      expect(formatPedDisplayRemarks(" , ; : ")).toBe("");
    });
  });

  describe("getMemberNonStpSummary merging across member sources", () => {
    it("merges ped and medical_questions from member and rawMember and maps all Q1 codes", () => {
      const summary = getMemberNonStpSummary(
        {
          is_proposer_only: false,
          has_pre_existing_disease: "N",
          medical_questions: {},
        },
        {
          ped: {
            ped_details: "1:D,H,CD,O,C,OTHER:1:D,CD,OTHER:3.Do daily meds , , ",
            memsmkertbco: "1:2 cigarettes/day",
          },
          bajaj_json_members: {
            medical_questions: {
              q2_past_4_years: {
                answer: "Y",
                details: " ; Knee surgery in 2023 : ",
              },
            },
          },
        }
      );

      expect(summary.isNonStp).toBe(true);
      expect(summary.declaredCount).toBe(3);

      const q1 = summary.items.find((i) => i.id === "q1_ailments");
      expect(q1).toBeDefined();
      expect(q1?.conditions).toEqual([
        { code: "D", label: "Diabetes" },
        { code: "H", label: "Hypertension" },
        { code: "CD", label: "Cholesterol Disorder" },
        { code: "O", label: "Obesity" },
        { code: "C", label: "Cardiovascular diseases" },
        { code: "OTHER", label: "Other diseases" },
      ]);
      expect(q1?.remarks).toBe("3. Do daily meds");

      const q2 = summary.items.find((i) => i.id === "q2_past_4_years");
      expect(q2?.remarks).toBe("Knee surgery in 2023");

      const q3 = summary.items.find((i) => i.id === "q3_substance_use");
      expect(q3?.remarks).toBe("2 cigarettes/day");
    });

    it("returns empty summary when no PED or medical declarations exist", () => {
      const summary = getMemberNonStpSummary({
        is_proposer_only: false,
        has_pre_existing_disease: "N",
        medical_questions: {},
      });

      expect(summary.isNonStp).toBe(false);
      expect(summary.declaredCount).toBe(0);
      expect(summary.items).toEqual([]);
    });
  });
});
