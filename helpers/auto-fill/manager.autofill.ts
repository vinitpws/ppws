import { createAutoFillTag, createSampleLogoPngFile } from "./shared.autofill";
import type {
  CityOption,
  LeaderDropdownOption,
  LeaderRoleOption,
  ManagerFormValues,
  ManagerSupervisorType,
  ManagerVariant,
  ReportingHeadOption,
  StateOption,
} from "@/types/leader";

function randomEightDigits(): string {
  return String(Math.floor(10000000 + Math.random() * 90000000));
}

export function getManagerStep1AutoFillValues(options: {
  current: ManagerFormValues;
  variant: ManagerVariant;
  states: StateOption[];
  cities: CityOption[];
  preferredStateId?: string;
}): ManagerFormValues {
  const { current, variant, states, cities, preferredStateId } = options;
  const tag = createAutoFillTag();

  const resolvedState =
    preferredStateId ||
    states.find((s) => s.name.toUpperCase().includes("GUJARAT"))?.id ||
    states[0]?.id ||
    current.state;

  const resolvedCity =
    cities.find((c) => c.name.toUpperCase().includes("AHMEDABAD"))?.name ||
    cities[0]?.name ||
    current.city;

  const prefix =
    variant === "employee"
      ? "emp"
      : variant === "sales_manager"
        ? "sm"
        : "rm";

  return {
    ...current,
    first_name: variant === "employee" ? "ARJUN" : variant === "sales_manager" ? "VIKRAM" : "ROHAN",
    middle_name: "RAMESH",
    last_name: "PATEL",
    office_mobile: `98${randomEightDigits()}`,
    initial_mobile: `97${randomEightDigits()}`,
    office_email: `${prefix}.${tag}@primewealthcare.com`,
    initial_email: `${prefix}.personal.${tag}@gmail.com`,
    dob_day: "15",
    dob_month: "05",
    dob_year: "1994",
    marital_status: "M",
    gender: "M",
    address: "511 SHIVALIK SATYAMEV",
    area: "S G HIGHWAY",
    landmark: "NR VAKIL SAHEB BRIDGE",
    state: resolvedState,
    city: resolvedCity,
    pincode: "380058",
  };
}

export function getManagerStep2AutoFillValues(options: {
  current: ManagerFormValues;
  variant: ManagerVariant;
  branches: { uuid: string; name: string }[];
  roles: LeaderRoleOption[];
  reportingHeads: ReportingHeadOption[];
  supervisors: LeaderDropdownOption[];
  supervisorRole: ManagerSupervisorType;
}): ManagerFormValues {
  const {
    current,
    variant,
    branches,
    roles,
    reportingHeads,
    supervisors,
    supervisorRole,
  } = options;
  const tag = createAutoFillTag();

  const preferredRoleKeywords =
    variant === "employee"
      ? ["EMPLOYEE", "STAFF"]
      : variant === "sales_manager"
        ? ["SALES-MANAGER", "SALES MANAGER", "SALES"]
        : ["RISK-MANAGER", "RISK MANAGER", "RISK"];

  const matchedRole =
    roles.find((r) =>
      preferredRoleKeywords.some((kw) => r.name.toUpperCase().includes(kw))
    ) || roles[0];

  const firstBranch = branches[0]?.uuid;
  const firstHead = reportingHeads[0]?.uuid;
  const firstSupervisor = supervisors[0];

  return {
    ...current,
    emp_status: "ACTIVE",
    emp_code:
      variant === "employee"
        ? `EMP-${tag}`
        : variant === "sales_manager"
          ? `SM-${tag}`
          : `RM-${tag}`,
    doj_day: "01",
    doj_month: "04",
    doj_year: "2025",
    department:
      variant === "employee"
        ? "OPERATIONS"
        : variant === "sales_manager"
          ? "SALES"
          : "RISK ADVISORY",
    branch_name:
      current.branch_name.length > 0
        ? current.branch_name
        : firstBranch
          ? [firstBranch]
          : [],
    role:
      current.role.length > 0
        ? current.role
        : matchedRole?.value
          ? [matchedRole.value]
          : [],
    reporting_head: current.reporting_head || firstHead || "",
    leader_role: supervisorRole,
    role_type:
      variant === "employee"
        ? "EMPLOYEE"
        : variant === "sales_manager"
          ? "SALES-MANAGER"
          : supervisorRole,
    leader_uuid: current.leader_uuid || firstSupervisor?.uuid || "",
    leader_name: current.leader_name || firstSupervisor?.name || "",
  };
}

export function getManagerStep3AutoFillTextValues(
  current: ManagerFormValues
): ManagerFormValues {
  const tag = createAutoFillTag();
  return {
    ...current,
    aadhar_no: `234567890${tag}`,
    pan_no: "ABCDE1234F",
    driving_license_no: current.driving_license_no || `GJ0120200012${tag}`,
    passport_no: current.passport_no || `P1234${tag}`,
  };
}

export function getManagerStep4AutoFillTextValues(
  current: ManagerFormValues
): ManagerFormValues {
  const tag = createAutoFillTag();
  return {
    ...current,
    bank_name: "STATE BANK OF INDIA",
    branch_name_bank: "BOPAL AHMEDABAD",
    account_number: `51109568${tag}`,
    ifsc_code: "SBIN0001234",
    micr_no: "380002001",
  };
}

export function createSampleManagerDocFile(filename: string): File {
  return createSampleLogoPngFile(filename);
}
