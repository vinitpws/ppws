export const PPL_STAGES = [
  "Suspect",
  "Prospect",
  "Meeting",
  "Approach",
  "Closing",
  "Sell",
] as const;

export type PplStage = (typeof PPL_STAGES)[number];
export type PplStageFilter = "All" | PplStage;

export enum ProspectStatus {
  ALL = "",
  SUSPECT = "SUSPECT",
  PROSPECT = "PROSPECT",
  APPROACH = "APPROACH",
  MEETING = "MEETING",
  CLOSING = "CLOSING",
}

export interface PplStatusTab {
  label: string;
  value: ProspectStatus;
  key: keyof PplDashboardCounts;
}

export const STATUS_TABS: PplStatusTab[] = [
  { label: "ALL", value: ProspectStatus.ALL, key: "all" },
  { label: "SUSPECT", value: ProspectStatus.SUSPECT, key: "suspect" },
  { label: "PROSPECT", value: ProspectStatus.PROSPECT, key: "prospect" },
  { label: "APPROACH", value: ProspectStatus.APPROACH, key: "approach" },
  { label: "MEETING", value: ProspectStatus.MEETING, key: "meeting" },
  { label: "CLOSING", value: ProspectStatus.CLOSING, key: "closing" },
];

export interface PplDashboardCounts {
  all: number;
  suspect: number;
  prospect: number;
  meeting: number;
  approach: number;
  closing: number;
  sell: number;
}

export interface PplStageCounts {
  All: number;
  Suspect: number;
  Prospect: number;
  Meeting: number;
  Approach: number;
  Closing: number;
  Sell: number;
}

export interface PplUserItem {
  uuid: string;
  id: string;
  name: string;
  email?: string;
  mobile?: string;
  emp_code?: string;
  branch?: string;
}

export interface PplMeetingItem {
  id: string;
  title?: string;
  meeting_date?: string;
  meeting_time?: string;
  meeting_type?: string;
  location?: string;
  status?: string;
  notes?: string;
  rating?: number;
}

export interface PplApproachLogItem {
  id: string;
  stage?: string;
  channel?: string;
  date?: string;
  outcome?: string;
  rating?: number;
  remarks?: string;
  created_by?: string;
}

export interface PplStageDetail {
  stage: PplStage;
  completed: boolean;
  isCurrent: boolean;
  rating?: number;
  remarks?: string;
  updatedAt?: string;
}

export interface PplProspect {
  id: string;
  uuid: string;
  name: string;
  mobile: string;
  email: string;
  lead_source: string;
  assigned_rm: string;
  assigned_rm_uuid?: string;
  current_stage: PplStage | string;
  current_step: number;
  total_steps: number;
  prospect_status: string;
  activity_type?: string;
  created_at: string;
  suspect_date?: string;
  prospect_date?: string;
  approach_date?: string;
  meeting_date?: string;
  closing_date?: string;
  sell_date?: string;
  city?: string;
  state?: string;
  address?: string;
  pincode?: string;
  age?: number | string;
  gender?: string;
  occupation?: string;
  annual_income?: string | number;
  product_interest?: string;
  sum_insured?: string | number;
  expected_premium?: string | number;
  remarks?: string;
  rating?: number;
  star_count?: number;
  stages: PplStageDetail[];
  meetings: PplMeetingItem[];
  approach_logs: PplApproachLogItem[];
  raw?: Record<string, any>;
}

export interface PplListParams {
  page: number;
  per_page: number;
  prospect_status?: string;
  search?: string;
  user_uuid?: string;
  from_date?: string;
  to_date?: string;
}

export interface PplListResult {
  items: PplProspect[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
  counts?: PplStageCounts;
}
