import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { PplDetailClient } from "@/components/ppl/ppl-detail-client";
import type { PplProspect } from "@/types/ppl";

const SAMPLE_UUID = "c673e0c7-0531-4445-9b6c-f4d84cda0bb4";

const mockProspect: PplProspect = {
  id: SAMPLE_UUID,
  uuid: SAMPLE_UUID,
  name: "Kiran Patel",
  mobile: "9876543210",
  email: "kiran@example.com",
  lead_source: "Referral",
  assigned_rm: "Priya Mehta",
  current_stage: "Meeting",
  current_step: 4,
  total_steps: 6,
  prospect_status: "Meeting",
  created_at: "2026-12-20T10:00:00Z",
  meeting_date: "2026-12-24T11:00:00Z",
  city: "Ahmedabad",
  state: "Gujarat",
  pincode: "380015",
  rating: 4,
  star_count: 4,
  stages: [
    { stage: "Suspect", completed: true, isCurrent: false, remarks: "Lead added" },
    { stage: "Prospect", completed: true, isCurrent: false, remarks: "Qualified" },
    { stage: "Approach", completed: true, isCurrent: false, remarks: "Initial call done" },
    {
      stage: "Meeting",
      completed: false,
      isCurrent: true,
      remarks: "Product walkthrough scheduled",
      rating: 4,
    },
    { stage: "Closing", completed: false, isCurrent: false },
    { stage: "Sell", completed: false, isCurrent: false },
  ],
  meetings: [
    {
      id: "m-1",
      title: "Health Plan Demo",
      meeting_date: "2026-12-24",
      meeting_time: "11:00 AM",
      meeting_type: "In-Person",
      status: "Scheduled",
    },
  ],
  approach_logs: [
    {
      id: "a-1",
      stage: "Approach",
      channel: "Phone",
      date: "2026-12-22",
      outcome: "Interested",
      remarks: "Requested family floater comparison",
      created_by: SAMPLE_UUID,
    },
  ],
};

jest.mock("next/navigation", () => ({
  useParams: () => ({ id: SAMPLE_UUID }),
  useRouter: () => ({ push: jest.fn() }),
}));

jest.mock("@/queries/ppl/ppl.queries", () => ({
  readPplRouteRmState: () => null,
  usePplDetailQuery: () => ({
    data: mockProspect,
    isLoading: false,
    isError: false,
  }),
}));

describe("PplDetailClient", () => {
  it("renders PageHeader without raw UUIDs, displays connected stepper, and switches inspected stage", () => {
    render(<PplDetailClient />);

    expect(screen.queryByText(new RegExp(SAMPLE_UUID, "i"))).not.toBeInTheDocument();
    expect(screen.getAllByText("Kiran Patel").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Pipeline Stages (Suspect → Sell)")).toBeInTheDocument();

    // Active stage details shown initially
    expect(screen.getByText("Selected Stage: Meeting")).toBeInTheDocument();
    expect(screen.getByText("Product walkthrough scheduled")).toBeInTheDocument();

    // Clicking another stage pill updates the Stage Inspector
    fireEvent.click(screen.getAllByRole("button", { name: /Suspect/i })[0]);
    expect(screen.getByText("Selected Stage: Suspect")).toBeInTheDocument();
    expect(screen.getByText("Lead added")).toBeInTheDocument();

    // UUID inside approach log created_by is masked by assigned RM
    expect(screen.getAllByText("Priya Mehta").length).toBeGreaterThanOrEqual(2);
  });
});
