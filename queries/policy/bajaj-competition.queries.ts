import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { POLICY_ENDPOINTS } from "@/lib/api/endpoints/policy.endpoints";

export const BAJAJ_ODD_TICKET_STEP = 1250000; // ₹12.5L for 1st, 3rd, 5th...
export const BAJAJ_EVEN_TICKET_STEP = 1050000; // ₹10.5L relief step for 2nd, 4th, 6th...

export interface BajajCompetitionApiRow {
  risk_manager_uuid?: string;
  risk_manager?: string;
  total_policies?: number | string;
  total_basic_premium?: number | string;
}

export interface BajajCompetitionApiResponse {
  results?: BajajCompetitionApiRow[];
  tenure?: {
    start_date?: string;
    end_date?: string;
  };
}

export interface BajajCompetitionStats {
  tickets: number;
  target: number;
  status: "qualified" | "progress";
}

/**
 * Progressive alternating odd/even ticket calculation for Bajaj Competition:
 * 1st ticket at ₹12.5L, 2nd at ₹23.0L, 3rd at ₹35.5L, 4th at ₹46.0L, etc.
 */
export function calculateBajajCompetitionStats(
  totalBasicPremium: number
): BajajCompetitionStats {
  const achieved = Number(totalBasicPremium) || 0;
  let tickets = 0;
  let cumulativeThreshold = 0;

  // Guard loop bounds for safety
  for (let i = 0; i < 1000; i++) {
    const nextTicketNumber = tickets + 1;
    const step =
      nextTicketNumber % 2 === 1
        ? BAJAJ_ODD_TICKET_STEP
        : BAJAJ_EVEN_TICKET_STEP;
    const nextThreshold = cumulativeThreshold + step;

    if (achieved >= nextThreshold) {
      tickets = nextTicketNumber;
      cumulativeThreshold = nextThreshold;
    } else {
      return {
        tickets,
        target: nextThreshold,
        status: tickets >= 1 ? "qualified" : "progress",
      };
    }
  }

  return {
    tickets,
    target: cumulativeThreshold + BAJAJ_ODD_TICKET_STEP,
    status: tickets >= 1 ? "qualified" : "progress",
  };
}

export async function getBajajCompetitionApi(
  start_date = "2026-12-01",
  end_date = "2027-03-31"
): Promise<BajajCompetitionApiResponse | BajajCompetitionApiRow[]> {
  const res = await apiClient.get<any>(POLICY_ENDPOINTS.BAJAJ_COMPETITION, {
    params: { start_date, end_date },
  });
  if (!res.success) {
    throw new Error(res.message || "Failed to load Bajaj competition data.");
  }
  return res.data?.data ?? res.data;
}

export function useBajajCompetitionQuery(
  startDate = "2026-12-01",
  endDate = "2027-03-31"
) {
  return useQuery({
    queryKey: ["bajajCompetition", startDate, endDate],
    queryFn: () => getBajajCompetitionApi(startDate, endDate),
    staleTime: 2 * 60 * 1000,
  });
}
