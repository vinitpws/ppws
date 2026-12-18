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
  created_at: string;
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
