import React, { useState } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { validateGcStep1 } from "@/components/policy/gc/gc-proposal.validation";
import { Step1ProposerDetail } from "@/components/policy/gc/steps/step1-proposer-detail";
import type { GcStep1ProposerValues } from "@/types/gc-proposal";

jest.mock("sonner", () => ({
  toast: {
    error: jest.fn(),
    success: jest.fn(),
  },
}));

jest.mock("@/lib/auth/session", () => ({
  getStoredUser: () => ({ uuid: "admin-1", role: "ADMIN" }),
}));

jest.mock("@/helpers/auto-fill.helper", () => ({
  getGcStep1AutoFillValues: ({ current }: { current: GcStep1ProposerValues }) => current,
  useRegisterAutoFill: jest.fn(),
}));

jest.mock("@/queries/policy/policy.queries", () => ({
  usePolicyRiskManagersQuery: () => ({
    data: [
      { uuid: "rm-uuid-1", name: "Rahul Sharma", branch: "Vadodara" },
      { uuid: "rm-uuid-2", name: "Priya Patel", branch: "Ahmedabad" },
    ],
    isLoading: false,
  }),
}));

jest.mock("@/queries/policy/gc-proposal.queries", () => ({
  useGcProposalGroupsQuery: () => ({
    data: [],
    isLoading: false,
  }),
}));

jest.mock("@/components/ui/app-select", () => ({
  AppSelect: ({
    options = [],
    value,
    onChange,
    placeholder,
  }: {
    options: Array<{ label: string; value: string }>;
    value?: string;
    onChange: (val: string) => void;
    placeholder?: string;
  }) => (
    <div data-testid={`mock-select-${placeholder}`}>
      <span data-testid={`mock-select-value-${placeholder}`}>{value || ""}</span>
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
        >
          {opt.label}
        </button>
      ))}
    </div>
  ),
}));

function makeValidStep1(overrides?: Partial<GcStep1ProposerValues>): GcStep1ProposerValues {
  return {
    client_member_uuid: "client-1",
    client_status: "Individual",
    business_type: "New",
    plan_type: "INDIVIDUAL",
    group_type: "new",
    group_uuid: "",
    group_name: "TEST USER",
    group_code: "",
    first_name: "YASH",
    middle_name: "",
    last_name: "SHIVA",
    mobile: "9876543210",
    email: "yash@example.com",
    rm_uuid: "rm-uuid-1",
    rm_name: "Rahul Sharma",
    pincode: "390001",
    gender: "M",
    marital_status: "Married",
    dob: { day: "15", month: "08", year: "1995" },
    anniversary_date: { day: "", month: "", year: "" },
    disable_group: false,
    ...overrides,
  };
}

describe("GC Step 1 Risk Manager validation", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("validateGcStep1 requires rm_uuid and passes when rm_uuid is set", () => {
    const missingRmErrors = validateGcStep1(
      makeValidStep1({ rm_uuid: "", rm_name: "" })
    );
    expect(missingRmErrors.rm_uuid).toBe("Risk Manager is required.");

    const validErrors = validateGcStep1(makeValidStep1());
    expect(validErrors.rm_uuid).toBeUndefined();
    expect(validErrors).toEqual({});
  });

  it("shows required indicator on Risk Manager, blocks submit when missing, and submits after selecting RM", async () => {
    const onSaveAndNext = jest.fn().mockResolvedValue(undefined);

    function Harness() {
      const [values, setValues] = useState<GcStep1ProposerValues>(() =>
        makeValidStep1({ rm_uuid: "", rm_name: "" })
      );
      return (
        <Step1ProposerDetail
          values={values}
          onChange={setValues}
          onSaveAndNext={onSaveAndNext}
          isSaving={false}
        />
      );
    }

    render(<Harness />);

    const rmLabel = screen.getByText("Risk Manager").closest("label");
    expect(rmLabel).toHaveTextContent("Risk Manager*");

    fireEvent.click(
      screen.getByRole("button", { name: /Save & Continue to Address/i })
    );

    await waitFor(() => {
      expect(screen.getByText("Risk Manager is required.")).toBeInTheDocument();
    });
    expect(onSaveAndNext).not.toHaveBeenCalled();

    fireEvent.click(
      screen.getByRole("button", { name: "Priya Patel (Ahmedabad)" })
    );

    await waitFor(() => {
      expect(
        screen.queryByText("Risk Manager is required.")
      ).not.toBeInTheDocument();
    });

    fireEvent.click(
      screen.getByRole("button", { name: /Save & Continue to Address/i })
    );

    await waitFor(() => {
      expect(onSaveAndNext).toHaveBeenCalledWith(
        expect.objectContaining({
          rm_uuid: "rm-uuid-2",
          rm_name: "Priya Patel",
        })
      );
    });
  });
});
