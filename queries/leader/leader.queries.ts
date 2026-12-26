import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { LEADER_ENDPOINTS } from "@/lib/api/endpoints/leader.endpoints";
import { UPLOAD_ENDPOINTS } from "@/lib/api/endpoints/app.endpoints";
import { QUERY_KEYS } from "@/queries/query-keys";
import { isValidUuid } from "@/lib/regex";
import { getBranchApi } from "@/queries/master/branch.queries";
import type {
  CityOption,
  LeaderDropdownOption,
  LeaderEntityStatus,
  LeaderItem,
  LeaderListParams,
  LeaderListResult,
  LeaderRoleOption,
  ManagerItem,
  ManagerListParams,
  ManagerListResult,
  ManagerRoleType,
  ManagerSupervisorType,
  ManagerVariant,
  ReportingHeadOption,
  S3FileValue,
  StateOption,
} from "@/types/leader";

function extractArray(payload: any): any[] {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.rows)) return payload.rows;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.list)) return payload.list;
  if (Array.isArray(payload?.result)) return payload.result;
  return [];
}

function extractPaginationMeta(res: any, payload: any, rawCount: number, perPage: number) {
  const meta = res?.meta || payload?.meta || payload?.pagination;
  const totalFromMeta =
    meta?.total_rows ??
    meta?.total ??
    payload?.total_rows ??
    payload?.total ??
    payload?.count;

  const total =
    totalFromMeta !== undefined && totalFromMeta !== null
      ? Number(totalFromMeta) || 0
      : rawCount;

  const totalPages = Math.max(
    1,
    Number(
      meta?.total_pages ??
        meta?.totalPages ??
        payload?.total_pages ??
        payload?.totalPages ??
        Math.ceil(total / Math.max(1, perPage))
    ) || 1
  );

  return { total, totalPages };
}

function sanitizePhone(rawValue: unknown): string {
  const digits = String(rawValue ?? "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  return digits;
}

/**
 * Flattens composite API detail responses such as:
 * { leaderDetails, leaderDocuments, leaderBankData } or
 * { riskManagerDetails, riskManagerDocuments, riskManagerBankData }
 * while preserving primary UUID, status, and branch/bank field separation.
 */
function flattenCompositeRecord(input: any): any {
  if (!input || typeof input !== "object") return input;

  const details =
    input.leaderDetails ||
    input.riskManagerDetails ||
    input.salesManagerDetails ||
    input.details;
  const docs =
    input.leaderDocuments ||
    input.riskManagerDocuments ||
    input.salesManagerDocuments ||
    input.documents;
  const bank =
    input.leaderBankData ||
    input.riskManagerBankData ||
    input.salesManagerBankData ||
    input.bankData;

  if (!details && !docs && !bank) {
    return input;
  }

  const d = details && typeof details === "object" ? details : input;
  const doc = docs && typeof docs === "object" ? docs : {};
  const b = bank && typeof bank === "object" ? bank : {};

  return {
    ...d,
    // Document mappings
    profile_photo_url:
      doc.profile_image || doc.profile_photo_url || doc.profile_photo || d.profile_photo_url,
    profile_photo_uuid:
      doc.profile_uuid || doc.profile_photo_uuid || d.profile_photo_uuid,
    aadhar_number: doc.aadhaar_no || doc.aadhar_no || doc.aadhar_number || d.aadhar_number,
    aadhar_no: doc.aadhaar_no || doc.aadhar_no || doc.aadhar_number || d.aadhar_no,
    aadhar_front_url:
      doc.aadhar_front_image || doc.aadhar_front_url || d.aadhar_front_url,
    aadhar_front_uuid:
      doc.aadhaar_front || doc.aadhar_front_uuid || d.aadhar_front_uuid,
    aadhar_back_url:
      doc.aadhar_back_image || doc.aadhar_back_url || d.aadhar_back_url,
    aadhar_back_uuid:
      doc.aadhaar_back || doc.aadhar_back_uuid || d.aadhar_back_uuid,
    pan_number: doc.pan_no || doc.pan_number || d.pan_number,
    pan_no: doc.pan_no || doc.pan_number || d.pan_no,
    pan_card_photo_url:
      doc.pan_image || doc.pan_card_photo_url || doc.pancard_url || d.pan_card_photo_url,
    pan_card_photo_uuid:
      doc.pan || doc.pan_card_photo_uuid || doc.pancard_uuid || d.pan_card_photo_uuid,
    pancard_url:
      doc.pan_image || doc.pancard_url || doc.pan_card_url || d.pancard_url,
    pancard_uuid:
      doc.pan || doc.pancard_uuid || doc.pan_card_uuid || d.pancard_uuid,
    driving_license:
      doc.driving_license_no || doc.driving_license || d.driving_license,
    driving_license_no:
      doc.driving_license_no || doc.driving_license || d.driving_license_no,
    driving_license_photo_url:
      doc.driving_license_image || doc.driving_license_photo_url || d.driving_license_photo_url,
    driving_license_photo_uuid:
      doc.driving_license || doc.driving_license_photo_uuid || d.driving_license_photo_uuid,
    driving_license_url:
      doc.driving_license_image || doc.driving_license_url || d.driving_license_url,
    driving_license_uuid:
      doc.driving_license || doc.driving_license_uuid || d.driving_license_uuid,
    passport_no: doc.passport_no || d.passport_no,
    passport_front_url:
      doc.passport_front_image || doc.passport_front_url || d.passport_front_url,
    passport_front_uuid:
      doc.passport_front || doc.passport_front_uuid || d.passport_front_uuid,
    passport_back_url:
      doc.passport_back_image || doc.passport_back_url || d.passport_back_url,
    passport_back_uuid:
      doc.passport_back || doc.passport_back_uuid || d.passport_back_uuid,
    agreement_file_url:
      doc.agreement_file_image || doc.agreement_file_url || d.agreement_file_url,
    agreement_file_uuid:
      doc.agreement_file || doc.agreement_file_uuid || d.agreement_file_uuid,
    // Bank mappings (preserve d.uuid and d.status)
    bank_name: b.bank_name || d.bank_name,
    branch_name_bank: b.branch_name || b.branch_name_bank || b.bank_branch || d.branch_name_bank,
    account_number: b.account_no || b.account_number || d.account_number,
    ifsc_code: b.IFSC || b.ifsc_code || d.ifsc_code,
    micr_no: b.MICR || b.micr_no || b.micr_code || d.micr_no,
    cancel_cheque_url:
      b.cancel_cheque_image || b.cancel_cheque_url || d.cancel_cheque_url,
    cancel_cheque_uuid:
      b.cancel_cheque || b.cancel_cheque_uuid || d.cancel_cheque_uuid,
    created_at: d.created_at || b.created_at || input.created_at,
    updated_at: d.updated_at || b.updated_at || input.updated_at,
  };
}

function extractDateParts(raw: unknown): {
  formatted: string;
  day: string;
  month: string;
  year: string;
} {
  const str = String(raw ?? "").trim();
  if (!str) return { formatted: "", day: "", month: "", year: "" };

  // ISO YYYY-MM-DD or YYYY-MM-DDTHH:mm:ss
  const iso = /^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})/.exec(str);
  if (iso) {
    const year = iso[1];
    const month = iso[2].padStart(2, "0");
    const day = iso[3].padStart(2, "0");
    return { formatted: `${day}-${month}-${year}`, day, month, year };
  }

  // DMY DD-MM-YYYY
  const dmy = /^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})/.exec(str);
  if (dmy) {
    const day = dmy[1].padStart(2, "0");
    const month = dmy[2].padStart(2, "0");
    const year = dmy[3];
    return { formatted: `${day}-${month}-${year}`, day, month, year };
  }

  return { formatted: str, day: "", month: "", year: "" };
}

function looksLikeUrl(v: unknown): boolean {
  return (
    typeof v === "string" &&
    (v.startsWith("http://") ||
      v.startsWith("https://") ||
      v.startsWith("/") ||
      v.startsWith("data:"))
  );
}

function resolveFileField(
  raw: any,
  urlKeys: string[],
  uuidKeys: string[]
): S3FileValue {
  let url = "";
  let uuid = "";

  for (const k of urlKeys) {
    const val = raw?.[k];
    if (!val) continue;
    if (typeof val === "object" && val !== null) {
      url = url || String(val.url || val.file_url || val.aws_path || "").trim();
      uuid = uuid || String(val.uuid || val.file_uuid || val.id || "").trim();
    } else if (typeof val === "string" && looksLikeUrl(val.trim())) {
      url = url || val.trim();
    }
  }

  for (const k of uuidKeys) {
    const val = raw?.[k];
    if (!val) continue;
    if (typeof val === "object" && val !== null) {
      url = url || String(val.url || val.file_url || val.aws_path || "").trim();
      uuid = uuid || String(val.uuid || val.file_uuid || val.id || "").trim();
    } else if (typeof val === "string") {
      const s = val.trim();
      if (looksLikeUrl(s)) {
        url = url || s;
      } else if (s) {
        uuid = uuid || s;
      }
    }
  }

  return { url, uuid };
}

function extractStringArray(val: unknown): string[] {
  if (!val) return [];
  if (Array.isArray(val)) {
    return val
      .map((item) => {
        if (typeof item === "string") return item.trim();
        if (typeof item === "object" && item !== null) {
          return String(
            (item as any).uuid ||
              (item as any).id ||
              (item as any).branch_uuid ||
              (item as any).role_uuid ||
              (item as any).name ||
              (item as any).branch_name ||
              (item as any).role_name ||
              ""
          ).trim();
        }
        return "";
      })
      .filter(Boolean);
  }
  if (typeof val === "string") {
    return val
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

function extractLabelArray(val: unknown): string[] {
  if (!val) return [];
  if (Array.isArray(val)) {
    return val
      .map((item) => {
        if (typeof item === "string") return item.trim();
        if (typeof item === "object" && item !== null) {
          return String(
            (item as any).name ||
              (item as any).branch_name ||
              (item as any).role_name ||
              (item as any).title ||
              (item as any).label ||
              ""
          ).trim();
        }
        return "";
      })
      .filter(Boolean);
  }
  if (typeof val === "string") {
    return val
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

function normalizeStatus(raw: any): LeaderEntityStatus {
  const s = String(raw ?? "ACTIVE").toUpperCase().trim();
  if (s === "DEACTIVE" || s === "INACTIVE" || s === "0" || s === "FALSE") {
    return "DEACTIVE";
  }
  return "ACTIVE";
}

export function normalizeLeader(inputRaw: any): LeaderItem {
  const raw = flattenCompositeRecord(inputRaw);
  const uuid = String(raw?.uuid || raw?.id || raw?._id || "");
  const first_name = String(raw?.first_name || "").trim();
  const middle_name = String(raw?.middle_name || "").trim();
  const last_name = String(raw?.last_name || "").trim();
  const full_name =
    [first_name, middle_name, last_name].filter(Boolean).join(" ") ||
    String(raw?.name || raw?.full_name || "").trim() ||
    "—";

  const dobParts = extractDateParts(raw?.dob || raw?.date_of_birth);
  const dojParts = extractDateParts(
    raw?.joining_date || raw?.date_of_joining || raw?.doj
  );

  const profilePhoto = resolveFileField(
    raw,
    [
      "profile_photo_url",
      "profile_photo",
      "profile_image_url",
      "profile_image",
      "profile_pic",
      "avatar_url",
      "avatar",
      "photo_url",
      "photo",
      "image_url",
      "image",
    ],
    ["profile_photo_uuid", "profile_photo", "profile_image_uuid"]
  );
  const aadharFront = resolveFileField(
    raw,
    [
      "aadhar_front_url",
      "aadhar_front_image",
      "aadhar_front",
      "aadhar_card_front",
    ],
    ["aadhar_front_uuid", "aadhaar_front", "aadhar_front"]
  );
  const aadharBack = resolveFileField(
    raw,
    [
      "aadhar_back_url",
      "aadhar_back_image",
      "aadhar_back",
      "aadhar_card_back",
    ],
    ["aadhar_back_uuid", "aadhaar_back", "aadhar_back"]
  );
  const panPhoto = resolveFileField(
    raw,
    [
      "pan_card_photo_url",
      "pan_image",
      "pan_card_photo",
      "pancard",
      "pan_card_url",
    ],
    ["pan_card_photo_uuid", "pan_card_uuid", "pancard_uuid", "pan"]
  );
  const dlPhoto = resolveFileField(
    raw,
    [
      "driving_license_photo_url",
      "driving_license_image",
      "driving_license_photo",
      "driving_license_url",
    ],
    ["driving_license_photo_uuid", "driving_license_uuid", "driving_license"]
  );
  const passportFront = resolveFileField(
    raw,
    ["passport_front_url", "passport_front_image", "passport_front"],
    ["passport_front_uuid", "passport_front"]
  );
  const passportBack = resolveFileField(
    raw,
    ["passport_back_url", "passport_back_image", "passport_back"],
    ["passport_back_uuid", "passport_back"]
  );
  const cancelCheque = resolveFileField(
    raw,
    [
      "cancel_cheque_url",
      "cancel_cheque_image",
      "cancel_cheque",
      "cheque_url",
    ],
    ["cancel_cheque_uuid", "cheque_uuid", "cancel_cheque"]
  );

  const roleValues = extractStringArray(raw?.roles || raw?.role || raw?.role_uuids);
  const roleNames = extractLabelArray(
    raw?.role_names || raw?.roles || raw?.role
  );

  const branchValues = extractStringArray(
    raw?.branches || raw?.branch_name || raw?.user_branches || raw?.branch_uuids
  );
  const branchNames = extractLabelArray(
    raw?.user_branches || raw?.branch_names || raw?.branches || raw?.branch_name
  );

  const rawEmpStatus = String(
    raw?.employee_status || raw?.emp_status || raw?.status || "ACTIVE"
  ).toUpperCase();

  const rawMarital = String(raw?.marital_status || "").toLowerCase();
  const marital_status =
    rawMarital === "married" || rawMarital === "m"
      ? "married"
      : rawMarital === "unmarried" || rawMarital === "u"
        ? "unmarried"
        : "";

  const rawGender = String(raw?.gender || "").toUpperCase();
  const gender =
    rawGender === "MALE" || rawGender === "M"
      ? "MALE"
      : rawGender === "FEMALE" || rawGender === "F"
        ? "FEMALE"
        : rawGender === "OTHER" || rawGender === "O"
          ? "OTHER"
          : "";

  return {
    id: uuid,
    uuid,
    first_name,
    middle_name,
    last_name,
    full_name,
    emp_code: String(raw?.emp_code || raw?.employee_code || "").trim(),
    roles: roleValues,
    role_names: roleNames.length > 0 ? roleNames : roleValues,
    branches: branchValues,
    branch_names: branchNames.length > 0 ? branchNames : branchValues,
    address: String(
      raw?.address || raw?.flat || raw?.address_line_1 || ""
    ).trim(),
    area: String(raw?.area || "").trim(),
    landmark: String(raw?.landmark || "").trim(),
    state: String(raw?.state || "").trim(),
    city: String(raw?.city || "").trim(),
    pincode: String(raw?.pincode || "").replace(/\D/g, "").slice(0, 6),
    office_mobile: sanitizePhone(raw?.office_mobile || raw?.mobile),
    initial_mobile: sanitizePhone(raw?.initial_mobile || raw?.personal_mobile),
    office_email: String(raw?.office_email || raw?.email || "").trim(),
    initial_email: String(raw?.initial_email || raw?.personal_email || "").trim(),
    dob: dobParts.formatted,
    dob_day: raw?.dob_day ? String(raw.dob_day).padStart(2, "0") : dobParts.day,
    dob_month: raw?.dob_month
      ? String(raw.dob_month).padStart(2, "0")
      : dobParts.month,
    dob_year: raw?.dob_year ? String(raw.dob_year) : dobParts.year,
    marital_status,
    blood_group: String(raw?.blood_group || "").trim(),
    gender,
    employee_status:
      rawEmpStatus === "INACTIVE" || rawEmpStatus === "DEACTIVE"
        ? "INACTIVE"
        : "ACTIVE",
    status: normalizeStatus(raw?.status ?? raw?.employee_status),
    joining_date: dojParts.formatted,
    doj_day: raw?.doj_day ? String(raw.doj_day).padStart(2, "0") : dojParts.day,
    doj_month: raw?.doj_month
      ? String(raw.doj_month).padStart(2, "0")
      : dojParts.month,
    doj_year: raw?.doj_year ? String(raw.doj_year) : dojParts.year,
    department: String(
      (typeof raw?.department === "object"
        ? raw?.department?.name
        : raw?.department) ||
        raw?.department_name ||
        raw?.designation ||
        raw?.designation_name ||
        raw?.dept ||
        ""
    ).trim(),
    reporting_head: String(
      raw?.reporting_head_uuid || raw?.reporting_head || ""
    ).trim(),
    reporting_head_name: String(
      raw?.reporting_head_name ||
        (typeof raw?.reporting_head === "object"
          ? raw.reporting_head?.name
          : raw?.reporting_head) ||
        ""
    ).trim(),
    aadhar_number: String(
      raw?.aadhar_number || raw?.aadhaar_no || raw?.aadhar_no || ""
    ).trim(),
    pan_number: String(raw?.pan_number || raw?.pan_no || "").trim().toUpperCase(),
    driving_license: String(
      raw?.driving_license_no || raw?.driving_license || ""
    ).trim(),
    passport_no: String(raw?.passport_no || "").trim().toUpperCase(),
    profile_photo_url: profilePhoto.url,
    profile_photo_uuid: profilePhoto.uuid,
    aadhar_front_url: aadharFront.url,
    aadhar_front_uuid: aadharFront.uuid,
    aadhar_back_url: aadharBack.url,
    aadhar_back_uuid: aadharBack.uuid,
    pan_card_photo_url: panPhoto.url,
    pan_card_photo_uuid: panPhoto.uuid,
    driving_license_photo_url: dlPhoto.url,
    driving_license_photo_uuid: dlPhoto.uuid,
    passport_front_url: passportFront.url,
    passport_front_uuid: passportFront.uuid,
    passport_back_url: passportBack.url,
    passport_back_uuid: passportBack.uuid,
    bank_name: String(raw?.bank_name || "").trim(),
    branch_name_bank: String(
      raw?.branch_name_bank || raw?.bank_branch || raw?.branch_name || ""
    ).trim(),
    account_number: String(raw?.account_number || raw?.account_no || "").trim(),
    ifsc_code: String(raw?.ifsc_code || raw?.IFSC || "").trim().toUpperCase(),
    micr_no: String(raw?.micr_no || raw?.MICR || raw?.micr_code || "").trim(),
    cancel_cheque_url: cancelCheque.url,
    cancel_cheque_uuid: cancelCheque.uuid,
    step: Number(raw?.step ?? 1) || 1,
    step_status: raw?.step_status ? String(raw.step_status).trim() : undefined,
    created_at: raw?.created_at || raw?.createdAt,
    updated_at: raw?.updated_at || raw?.updatedAt,
    raw,
  };
}

export function normalizeManager(inputRaw: any): ManagerItem {
  const raw = flattenCompositeRecord(inputRaw);
  const uuid = String(raw?.uuid || raw?.id || raw?._id || "");
  const first_name = String(raw?.first_name || "").trim();
  const middle_name = String(raw?.middle_name || "").trim();
  const last_name = String(raw?.last_name || "").trim();
  const full_name =
    [first_name, middle_name, last_name].filter(Boolean).join(" ") ||
    String(raw?.name || raw?.full_name || "").trim() ||
    "—";

  const dobParts = extractDateParts(raw?.dob || raw?.date_of_birth);
  const dojParts = extractDateParts(
    raw?.joining_date || raw?.date_of_joining || raw?.doj
  );

  const agreementFile = resolveFileField(
    raw,
    ["agreement_file_url", "agreement_file", "agreement_url"],
    ["agreement_file_uuid", "agreement_file"]
  );
  const profilePhoto = resolveFileField(
    raw,
    [
      "profile_photo_url",
      "profile_photo",
      "profile_image_url",
      "profile_image",
      "profile_pic",
      "avatar_url",
      "avatar",
      "photo_url",
      "photo",
      "image_url",
      "image",
    ],
    ["profile_photo_uuid", "profile_photo", "profile_image_uuid"]
  );
  const aadharFront = resolveFileField(
    raw,
    ["aadhar_front_url", "aadhar_front"],
    ["aadhar_front_uuid", "aadhar_front"]
  );
  const aadharBack = resolveFileField(
    raw,
    ["aadhar_back_url", "aadhar_back"],
    ["aadhar_back_uuid", "aadhar_back"]
  );
  const panCard = resolveFileField(
    raw,
    ["pancard_url", "pan_card_url", "pancard", "pan_card"],
    ["pancard_uuid", "pan_card_uuid", "pancard", "pan_card"]
  );
  const drivingLicense = resolveFileField(
    raw,
    ["driving_license_url", "driving_license_photo_url", "driving_license"],
    ["driving_license_uuid", "driving_license_photo_uuid"]
  );
  const passportFront = resolveFileField(
    raw,
    ["passport_front_url", "passport_front"],
    ["passport_front_uuid", "passport_front"]
  );
  const passportBack = resolveFileField(
    raw,
    ["passport_back_url", "passport_back"],
    ["passport_back_uuid", "passport_back"]
  );
  const cancelCheque = resolveFileField(
    raw,
    ["cancel_cheque_url", "cancel_cheque", "cheque_url"],
    ["cancel_cheque_uuid", "cancel_cheque", "cheque_uuid"]
  );

  const roleValues = extractStringArray(raw?.roles || raw?.role);
  const roleNames = extractLabelArray(
    raw?.role_names || raw?.roles || raw?.role
  );
  const branchValues = extractStringArray(
    raw?.branches || raw?.branch_name || raw?.user_branches
  );
  const branchNames = extractLabelArray(
    raw?.user_branches || raw?.branch_names || raw?.branches || raw?.branch_name
  );

  const rawMarital = String(raw?.marital_status || "").toUpperCase();
  const marital_status =
    rawMarital === "M" || rawMarital === "MARRIED"
      ? "M"
      : rawMarital === "U" || rawMarital === "UNMARRIED"
        ? "U"
        : "";

  const rawGender = String(raw?.gender || "").toUpperCase();
  const gender =
    rawGender === "M" || rawGender === "MALE"
      ? "M"
      : rawGender === "F" || rawGender === "FEMALE"
        ? "F"
        : rawGender === "O" || rawGender === "OTHER"
          ? "O"
          : "";

  const rawRoleType = String(
    raw?.role_type || raw?.leader_role || "LEADER"
  ).toUpperCase();
  const role_type: ManagerRoleType = rawRoleType.includes("EMPLOYEE")
    ? "EMPLOYEE"
    : rawRoleType.includes("SALES")
      ? "SALES-MANAGER"
      : "LEADER";

  const rawLeaderRole = String(
    raw?.leader_role || raw?.role_type || "LEADER"
  ).toUpperCase();
  const leader_role: ManagerSupervisorType = rawLeaderRole.includes("SALES")
    ? "SALES-MANAGER"
    : "LEADER";

  const status = normalizeStatus(raw?.status ?? raw?.emp_status);

  const stateIdOrName = String(
    raw?.state_id ||
      (typeof raw?.state === "object" ? raw.state?.id || raw.state?.name : raw?.state) ||
      ""
  ).trim();
  const stateName = String(
    raw?.state_name ||
      (typeof raw?.state === "object" ? raw.state?.name : raw?.state) ||
      ""
  ).trim();

  const cityIdOrName = String(
    raw?.city_id ||
      (typeof raw?.city === "object" ? raw.city?.id || raw.city?.name : raw?.city) ||
      ""
  ).trim();
  const cityName = String(
    raw?.city_name ||
      (typeof raw?.city === "object" ? raw.city?.name : raw?.city) ||
      ""
  ).trim();

  return {
    id: uuid,
    uuid,
    first_name,
    middle_name,
    last_name,
    full_name,
    emp_code: String(raw?.emp_code || raw?.employee_code || "").trim(),
    department: String(
      (typeof raw?.department === "object"
        ? raw?.department?.name
        : raw?.department) ||
        raw?.department_name ||
        raw?.designation ||
        raw?.designation_name ||
        raw?.dept ||
        ""
    ).trim(),
    roles: roleValues,
    role_names: roleNames.length > 0 ? roleNames : roleValues,
    branches: branchValues,
    branch_names: branchNames.length > 0 ? branchNames : branchValues,
    address: String(
      raw?.address || raw?.flat || raw?.address_line_1 || ""
    ).trim(),
    area: String(raw?.area || "").trim(),
    landmark: String(raw?.landmark || "").trim(),
    state: stateIdOrName,
    state_name: stateName || stateIdOrName,
    city: cityIdOrName,
    city_name: cityName || cityIdOrName,
    pincode: String(raw?.pincode || "").replace(/\D/g, "").slice(0, 6),
    office_mobile: sanitizePhone(raw?.office_mobile || raw?.mobile),
    initial_mobile: sanitizePhone(raw?.initial_mobile || raw?.personal_mobile),
    office_email: String(raw?.office_email || raw?.email || "").trim(),
    initial_email: String(raw?.initial_email || raw?.personal_email || "").trim(),
    dob: dobParts.formatted,
    dob_day: raw?.dob_day ? String(raw.dob_day).padStart(2, "0") : dobParts.day,
    dob_month: raw?.dob_month
      ? String(raw.dob_month).padStart(2, "0")
      : dobParts.month,
    dob_year: raw?.dob_year ? String(raw.dob_year) : dobParts.year,
    marital_status,
    gender,
    emp_status: normalizeStatus(raw?.emp_status ?? raw?.status),
    status,
    joining_date: dojParts.formatted,
    doj_day: raw?.doj_day ? String(raw.doj_day).padStart(2, "0") : dojParts.day,
    doj_month: raw?.doj_month
      ? String(raw.doj_month).padStart(2, "0")
      : dojParts.month,
    doj_year: raw?.doj_year ? String(raw.doj_year) : dojParts.year,
    reporting_head: String(
      raw?.reporting_head_uuid || raw?.reporting_head || ""
    ).trim(),
    reporting_head_name: String(
      raw?.reporting_head_name ||
        (typeof raw?.reporting_head === "object"
          ? raw.reporting_head?.name
          : raw?.reporting_head) ||
        ""
    ).trim(),
    role_type,
    leader_role,
    leader_uuid: String(raw?.leader_uuid || raw?.supervisor_uuid || "").trim(),
    leader_name: String(
      raw?.leader_name || raw?.sales_manager_name || raw?.supervisor_name || ""
    ).trim(),
    agreement_file_url: agreementFile.url,
    agreement_file_uuid: agreementFile.uuid,
    aadhar_no: String(
      raw?.aadhar_no || raw?.aadhaar_no || raw?.aadhar_number || ""
    ).trim(),
    pan_no: String(raw?.pan_no || raw?.pan_number || "").trim().toUpperCase(),
    driving_license_no: String(
      raw?.driving_license_no || raw?.driving_license || ""
    ).trim(),
    passport_no: String(raw?.passport_no || "").trim().toUpperCase(),
    profile_photo_url: profilePhoto.url,
    profile_photo_uuid: profilePhoto.uuid,
    aadhar_front_url: aadharFront.url,
    aadhar_front_uuid: aadharFront.uuid,
    aadhar_back_url: aadharBack.url,
    aadhar_back_uuid: aadharBack.uuid,
    pancard_url: panCard.url,
    pancard_uuid: panCard.uuid,
    driving_license_url: drivingLicense.url,
    driving_license_uuid: drivingLicense.uuid,
    passport_front_url: passportFront.url,
    passport_front_uuid: passportFront.uuid,
    passport_back_url: passportBack.url,
    passport_back_uuid: passportBack.uuid,
    bank_name: String(raw?.bank_name || "").trim(),
    branch_name_bank: String(
      raw?.branch_name_bank || raw?.bank_branch || raw?.branch_name || ""
    ).trim(),
    account_number: String(raw?.account_number || raw?.account_no || "").trim(),
    ifsc_code: String(raw?.ifsc_code || raw?.IFSC || "").trim().toUpperCase(),
    micr_no: String(raw?.micr_no || raw?.MICR || raw?.micr_code || "").trim(),
    cancel_cheque_url: cancelCheque.url,
    cancel_cheque_uuid: cancelCheque.uuid,
    step: Number(raw?.step ?? 1) || 1,
    step_status: raw?.step_status ? String(raw.step_status).trim() : undefined,
    created_at: raw?.created_at || raw?.createdAt,
    updated_at: raw?.updated_at || raw?.updatedAt,
    raw,
  };
}

/* -------------------------------------------------------------------------- */
/* S3 Upload & Delete API                                                     */
/* -------------------------------------------------------------------------- */

export async function uploadLeaderS3File(
  file: File,
  type: "cancel_cheque" | "document" | string = "document"
): Promise<S3FileValue> {
  const formData = new FormData();
  formData.append("files", file);

  const res = await apiClient.upload<any>(UPLOAD_ENDPOINTS.IMAGE, formData, {
    params: { type },
  });

  if (!res.success) {
    throw new Error(res.message || "Failed to upload file.");
  }

  const raw = res.data?.data ?? res.data ?? res;
  const d = Array.isArray(raw) ? raw[0] || {} : raw || {};

  const url = String(
    d?.url ||
      d?.aws_path ||
      d?.file_url ||
      d?.image_url ||
      d?.location ||
      d?.path ||
      (typeof d === "string" ? d : "")
  ).trim();

  const rawUuid = String(
    d?.uuid ||
      d?.file_uuid ||
      d?.image_uuid ||
      d?.document_uuid ||
      d?.s3_uuid ||
      d?.id ||
      ""
  ).trim();
  const uuid = /^https?:\/\//i.test(rawUuid) ? "" : rawUuid;

  if (!url && !uuid) {
    throw new Error("Upload succeeded but server did not return URL or UUID.");
  }

  return { url, uuid };
}

export async function deleteLeaderS3File(uuid: string): Promise<void> {
  const cleanUuid = (uuid || "").trim();
  if (!cleanUuid) return;
  const res = await apiClient.delete<any>(
    `${UPLOAD_ENDPOINTS.DELETE_IMAGE}/${encodeURIComponent(cleanUuid)}`
  );
  if (!res.success) {
    throw new Error(res.message || "Failed to delete file from S3.");
  }
}

/* -------------------------------------------------------------------------- */
/* Leader API Functions                                                       */
/* -------------------------------------------------------------------------- */

export async function listLeaderapi(
  params: LeaderListParams
): Promise<LeaderListResult> {
  const res = await apiClient.get<any>(LEADER_ENDPOINTS.LEADER, {
    params: {
      page: params.page,
      per_page: params.per_page,
      status: params.status && params.status !== "ALL" ? params.status : undefined,
      search: params.search?.trim() || undefined,
    },
  });

  if (!res.success) {
    throw new Error(res.message || "Failed to load leaders.");
  }

  const payload = res.data;
  const rawItems = extractArray(payload);
  const { total, totalPages } = extractPaginationMeta(
    res,
    payload,
    rawItems.length,
    params.per_page
  );

  return {
    items: rawItems.map(normalizeLeader),
    total,
    page: params.page,
    perPage: params.per_page,
    totalPages,
  };
}

export async function createLeaderApi(payload: Record<string, any>) {
  const normalizedPayload = {
    ...payload,
    ...(payload?.step !== undefined ? { step: String(payload.step) } : {}),
  };
  const res = await apiClient.post<any>(
    LEADER_ENDPOINTS.LEADER,
    normalizedPayload
  );
  if (!res.success) {
    const err = new Error(res.message || "Failed to save leader.") as Error & {
      fieldErrors?: Record<string, unknown>;
    };
    err.fieldErrors = res.errors;
    throw err;
  }
  const raw = res.data?.data ?? res.data;
  const uuid = String(
    raw?.leader_uuid ??
      res.data?.uuid ??
      raw?.uuid ??
      raw?.id ??
      payload?.leader_uuid ??
      payload?.uuid ??
      ""
  ).trim();
  return { data: raw, uuid, message: res.message };
}

export async function getLeaderDetailsApi(uuid: string): Promise<LeaderItem> {
  const res = await apiClient.get<any>(
    `${LEADER_ENDPOINTS.LEADER}/${encodeURIComponent(uuid)}`
  );
  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to load leader details.");
  }
  const raw = res.data?.leader || res.data?.data || res.data;
  const record = Array.isArray(raw) ? raw[0] : raw;
  if (!record || typeof record !== "object") {
    throw new Error("Leader record not found.");
  }
  return normalizeLeader(record);
}

export async function deactiveLeaderApi(id: string) {
  const res = await apiClient.delete<any>(
    `${LEADER_ENDPOINTS.LEADER}/${encodeURIComponent(id)}`
  );
  if (!res.success) {
    throw new Error(res.message || "Failed to deactivate leader.");
  }
  return res.data;
}

export async function activateLeaderApi(
  id: string,
  payload: { status: "ACTIVE" } = { status: "ACTIVE" }
) {
  const res = await apiClient.patch<any>(
    `${LEADER_ENDPOINTS.LEADER}/${encodeURIComponent(id)}`,
    payload
  );
  if (!res.success) {
    throw new Error(res.message || "Failed to activate leader.");
  }
  return res.data;
}

export async function getLeaderRolesApi(): Promise<LeaderRoleOption[]> {
  const res = await apiClient.get<any>(LEADER_ENDPOINTS.ROLES);
  if (!res.success) {
    throw new Error(res.message || "Failed to load roles.");
  }
  return extractArray(res.data)
    .map((r: any) => {
      const uuid = String(r?.uuid || r?.id || r?.role_uuid || r?.name || "").trim();
      const rawName = String(r?.name || r?.role_name || r?.title || "").trim();
      const name = rawName && !isValidUuid(rawName) ? rawName : isValidUuid(uuid) ? "Role" : uuid;
      return { uuid, name, label: name, value: uuid || name };
    })
    .filter((r) => Boolean(r.value));
}

export async function getLeadersByRoleApi(
  role: ManagerSupervisorType
): Promise<LeaderDropdownOption[]> {
  const res = await apiClient.get<any>(LEADER_ENDPOINTS.LEADER_DATA, {
    params: { role },
  });
  if (!res.success) {
    throw new Error(res.message || "Failed to load leaders dropdown.");
  }
  return extractArray(res.data)
    .map((item: any) => {
      const uuid = String(item?.uuid || item?.id || "").trim();
      const nameParts = [item?.first_name, item?.middle_name, item?.last_name]
        .filter((x) => typeof x === "string" && x.trim())
        .map((x: string) => x.trim());
      const name =
        nameParts.join(" ") ||
        String(item?.name || item?.full_name || item?.label || "").trim();
      const emp_code = String(item?.emp_code || "").trim();
      return {
        uuid,
        name,
        emp_code,
        role: String(item?.role || item?.role_type || role),
        label: emp_code ? `${name} (${emp_code})` : name,
        value: uuid,
      };
    })
    .filter((item) => Boolean(item.uuid && item.name));
}

/* -------------------------------------------------------------------------- */
/* Risk Manager & Sales Manager API Functions                                 */
/* -------------------------------------------------------------------------- */

export async function listRiskManagerApi(
  params: ManagerListParams
): Promise<ManagerListResult> {
  const res = await apiClient.get<any>(LEADER_ENDPOINTS.RISK_MANAGERS_LIST, {
    params: {
      page: params.page,
      per_page: params.per_page,
      status: params.status && params.status !== "ALL" ? params.status : undefined,
      search: params.search?.trim() || undefined,
    },
  });

  if (!res.success) {
    throw new Error(res.message || "Failed to load risk managers.");
  }

  const payload = res.data;
  const rawItems = extractArray(payload);
  const { total, totalPages } = extractPaginationMeta(
    res,
    payload,
    rawItems.length,
    params.per_page
  );

  return {
    items: rawItems.map(normalizeManager),
    total,
    page: params.page,
    perPage: params.per_page,
    totalPages,
  };
}

export async function listSaleManagerApi(
  params: ManagerListParams
): Promise<ManagerListResult> {
  const res = await apiClient.get<any>(LEADER_ENDPOINTS.RISK_MANAGERS_LIST, {
    params: {
      page: params.page,
      per_page: params.per_page,
      status: params.status && params.status !== "ALL" ? params.status : undefined,
      search: params.search?.trim() || undefined,
      role: "sales_manager",
      role_type: "sales_manager",
    },
  });

  if (!res.success) {
    throw new Error(res.message || "Failed to load sales managers.");
  }

  const payload = res.data;
  const rawItems = extractArray(payload);
  const { total, totalPages } = extractPaginationMeta(
    res,
    payload,
    rawItems.length,
    params.per_page
  );

  return {
    items: rawItems.map(normalizeManager),
    total,
    page: params.page,
    perPage: params.per_page,
    totalPages,
  };
}

export async function createRiskManagerApi(payload: Record<string, any>) {
  const normalizedPayload = {
    ...payload,
    ...(payload?.step !== undefined ? { step: Number(payload.step) } : {}),
  };
  const res = await apiClient.post<any>(
    LEADER_ENDPOINTS.RISK_MANAGERS,
    normalizedPayload
  );
  if (!res.success) {
    const err = new Error(
      res.message || "Failed to save risk manager."
    ) as Error & { fieldErrors?: Record<string, unknown> };
    err.fieldErrors = res.errors;
    throw err;
  }
  const raw = res.data?.data ?? res.data;
  const uuid = String(
    raw?.uuid ??
      res.data?.uuid ??
      raw?.risk_manager_uuid ??
      raw?.id ??
      payload?.uuid ??
      ""
  ).trim();
  return { data: raw, uuid, message: res.message };
}

export async function createSaleManagerApi(payload: Record<string, any>) {
  const finalPayload = {
    ...payload,
    ...(payload?.step !== undefined ? { step: Number(payload.step) } : {}),
    role_type: payload.role_type || "SALES-MANAGER",
  };
  const res = await apiClient.post<any>(
    LEADER_ENDPOINTS.RISK_MANAGERS,
    finalPayload
  );
  if (!res.success) {
    const err = new Error(
      res.message || "Failed to save sales manager."
    ) as Error & { fieldErrors?: Record<string, unknown> };
    err.fieldErrors = res.errors;
    throw err;
  }
  const raw = res.data?.data ?? res.data;
  const uuid = String(
    raw?.uuid ??
      res.data?.uuid ??
      raw?.sales_manager_uuid ??
      raw?.id ??
      payload?.uuid ??
      ""
  ).trim();
  return { data: raw, uuid, message: res.message };
}

export async function getRiskManagerDetailsApi(
  uuid: string
): Promise<ManagerItem> {
  const res = await apiClient.get<any>(
    `${LEADER_ENDPOINTS.RISK_MANAGERS}/${encodeURIComponent(uuid)}`
  );
  if (!res.success || !res.data) {
    throw new Error(res.message || "Failed to load details.");
  }
  const raw = res.data?.risk_manager || res.data?.data || res.data;
  const record = Array.isArray(raw) ? raw[0] : raw;
  if (!record || typeof record !== "object") {
    throw new Error("Record not found.");
  }
  return normalizeManager(record);
}

export const getSaleManagerDetailsApi = getRiskManagerDetailsApi;

export async function listEmployeeApi(
  params: ManagerListParams
): Promise<ManagerListResult> {
  const res = await apiClient.get<any>(LEADER_ENDPOINTS.RISK_MANAGERS_LIST, {
    params: {
      page: params.page,
      per_page: params.per_page,
      search: params.search?.trim() || undefined,
      status:
        params.status && params.status !== "ALL" ? params.status : undefined,
      role:
        params.role && params.role !== "ALL" ? params.role : "employee",
      ...(params.branch && params.branch !== "ALL"
        ? { branch: params.branch }
        : {}),
      ...(params.department && params.department !== "ALL"
        ? { department: params.department }
        : {}),
    },
  });

  if (!res.success) {
    throw new Error(res.message || "Failed to load employees.");
  }

  const payload = res.data;
  const rawItems = extractArray(payload);
  const { total, totalPages } = extractPaginationMeta(
    res,
    payload,
    rawItems.length,
    params.per_page
  );

  return {
    items: rawItems.map(normalizeManager),
    total,
    page: params.page,
    perPage: params.per_page,
    totalPages,
  };
}

export async function createEmployeeApi(payload: Record<string, any>) {
  const finalPayload = {
    ...payload,
    ...(payload?.step !== undefined ? { step: Number(payload.step) } : {}),
    role_type: payload.role_type || "EMPLOYEE",
  };
  const res = await apiClient.post<any>(
    LEADER_ENDPOINTS.RISK_MANAGERS,
    finalPayload
  );
  if (!res.success) {
    const err = new Error(
      res.message || "Failed to save employee."
    ) as Error & { fieldErrors?: Record<string, unknown> };
    err.fieldErrors = res.errors;
    throw err;
  }
  const raw = res.data?.data ?? res.data;
  const uuid = String(
    raw?.uuid ??
      res.data?.uuid ??
      raw?.employee_uuid ??
      raw?.risk_manager_uuid ??
      raw?.id ??
      payload?.uuid ??
      ""
  ).trim();
  return { data: raw, uuid, message: res.message };
}

export const getEmployeeDetailsApi = getRiskManagerDetailsApi;
export const statusUpdateEmployeeApi = statusUpdateManagerApi;

export async function statusUpdateManagerApi(
  id: string,
  payload: { status: LeaderEntityStatus }
) {
  const res = await apiClient.put<any>(
    `${LEADER_ENDPOINTS.RISK_MANAGERS}/${encodeURIComponent(id)}`,
    payload
  );
  if (!res.success) {
    throw new Error(res.message || "Failed to update status.");
  }
  return res.data;
}

export async function getReportingHeadDropdownApi(): Promise<
  ReportingHeadOption[]
> {
  const res = await apiClient.get<any>(
    LEADER_ENDPOINTS.REPORTING_HEAD_DROPDOWN
  );
  if (!res.success) {
    throw new Error(res.message || "Failed to load reporting heads.");
  }
  return extractArray(res.data)
    .map((item: any) => {
      const uuid = String(item?.uuid || item?.id || "").trim();
      const nameParts = [item?.first_name, item?.middle_name, item?.last_name]
        .filter((x) => typeof x === "string" && x.trim())
        .map((x: string) => x.trim());
      const name =
        nameParts.join(" ") ||
        String(item?.name || item?.full_name || item?.label || "").trim();
      const emp_code = String(item?.emp_code || "").trim();
      return {
        uuid,
        name,
        emp_code,
        label: emp_code ? `${name} (${emp_code})` : name,
        value: uuid,
      };
    })
    .filter((item) => Boolean(item.uuid && item.name));
}

export async function listRiskManagersBySaleManagerApi(
  smUuid: string
): Promise<ManagerItem[]> {
  const res = await apiClient.get<any>(
    `${LEADER_ENDPOINTS.RISK_MANAGERS_UNDER_SALES_MANAGER}/${encodeURIComponent(
      smUuid
    )}`
  );
  if (!res.success) {
    throw new Error(res.message || "Failed to load assigned risk managers.");
  }
  return extractArray(res.data).map(normalizeManager);
}

export async function getStatesDropdownApi(): Promise<StateOption[]> {
  const res = await apiClient.get<any>(LEADER_ENDPOINTS.STATES);
  if (!res.success) {
    throw new Error(res.message || "Failed to load states.");
  }
  return extractArray(res.data)
    .map((item: any) => ({
      id: String(item?.id ?? item?.state_id ?? item?.uuid ?? item?.name ?? "").trim(),
      name: String(item?.name ?? item?.state_name ?? "").trim(),
    }))
    .filter((s) => Boolean(s.id && s.name));
}

export async function getCitiesByStateApi(
  stateId: string | number
): Promise<CityOption[]> {
  if (!stateId) return [];
  const res = await apiClient.get<any>(
    LEADER_ENDPOINTS.CITIES.replace(":id", encodeURIComponent(String(stateId)))
  );
  if (!res.success) {
    throw new Error(res.message || "Failed to load cities.");
  }
  const raw = res.data?.data ?? res.data;
  const citiesRaw =
    Array.isArray(raw) && raw[0]?.cities
      ? raw[0].cities
      : Array.isArray(raw?.cities)
        ? raw.cities
        : extractArray(raw);

  return (citiesRaw || [])
    .map((c: any) => {
      if (typeof c === "string") return { id: c, name: c };
      const name = String(c?.name ?? c?.city_name ?? c?.city ?? "").trim();
      const id = String(c?.id ?? c?.city_id ?? name).trim();
      return { id, name };
    })
    .filter((c: CityOption) => Boolean(c.id && c.name));
}

/* -------------------------------------------------------------------------- */
/* TanStack React Query Hooks                                                  */
/* -------------------------------------------------------------------------- */

export function useLeadersListQuery(
  params: LeaderListParams,
  enabled = true
) {
  return useQuery({
    queryKey: QUERY_KEYS.LEADER.LIST(params),
    enabled,
    placeholderData: keepPreviousData,
    queryFn: () => listLeaderapi(params),
  });
}

export function useLeaderDetailQuery(uuid: string) {
  return useQuery({
    queryKey: QUERY_KEYS.LEADER.DETAIL(uuid),
    enabled: Boolean(uuid),
    queryFn: () => getLeaderDetailsApi(uuid),
  });
}

export function useSaveLeaderStepMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: Record<string, any>) => createLeaderApi(payload),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.LEADER.ALL });
      const targetId = vars?.leader_uuid || vars?.uuid;
      if (targetId) {
        void queryClient.invalidateQueries({
          queryKey: QUERY_KEYS.LEADER.DETAIL(String(targetId)),
        });
      }
    },
  });
}

export function useDeactivateLeaderMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deactiveLeaderApi(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.LEADER.ALL });
    },
  });
}

export function useActivateLeaderMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => activateLeaderApi(id, { status: "ACTIVE" }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.LEADER.ALL });
    },
  });
}

export function useLeaderRolesQuery() {
  return useQuery({
    queryKey: QUERY_KEYS.LEADER.ROLES,
    staleTime: 10 * 60 * 1000,
    queryFn: () => getLeaderRolesApi(),
  });
}

export function useLeaderBranchesDropdownQuery() {
  return useQuery({
    queryKey: ["leader", "branches-dropdown"],
    staleTime: 10 * 60 * 1000,
    queryFn: async () => {
      const res = await getBranchApi(1, 500, "ACTIVE");
      return res.items.map((b) => ({
        uuid: b.uuid,
        name: b.name,
        code: b.branch_code,
        label: b.branch_code ? `${b.name} (${b.branch_code})` : b.name,
        value: b.uuid,
      }));
    },
  });
}

export function useLeadersByRoleQuery(
  role: ManagerSupervisorType,
  enabled = true
) {
  return useQuery({
    queryKey: QUERY_KEYS.LEADER.GLOBAL_DROPDOWN(role),
    enabled,
    staleTime: 5 * 60 * 1000,
    queryFn: () => getLeadersByRoleApi(role),
  });
}

export function useRiskManagersListQuery(
  params: ManagerListParams,
  enabled = true
) {
  return useQuery({
    queryKey: QUERY_KEYS.LEADER.RISK_MANAGERS_LIST(params),
    enabled,
    placeholderData: keepPreviousData,
    queryFn: () => listRiskManagerApi(params),
  });
}

export function useSaleManagersListQuery(
  params: ManagerListParams,
  enabled = true
) {
  return useQuery({
    queryKey: QUERY_KEYS.LEADER.SALES_MANAGERS_LIST(params),
    enabled,
    placeholderData: keepPreviousData,
    queryFn: () => listSaleManagerApi(params),
  });
}

export function useEmployeesListQuery(
  params: ManagerListParams,
  enabled = true
) {
  return useQuery({
    queryKey: QUERY_KEYS.EMPLOYEE.LIST(params),
    enabled,
    placeholderData: keepPreviousData,
    queryFn: () => listEmployeeApi(params),
  });
}

export function useManagerDetailQuery(
  uuid: string,
  variant: ManagerVariant
) {
  return useQuery({
    queryKey:
      variant === "sales_manager"
        ? QUERY_KEYS.LEADER.SALES_MANAGER_DETAIL(uuid)
        : variant === "employee"
          ? QUERY_KEYS.EMPLOYEE.DETAIL(uuid)
          : QUERY_KEYS.LEADER.RISK_MANAGER_DETAIL(uuid),
    enabled: Boolean(uuid),
    queryFn: () => getRiskManagerDetailsApi(uuid),
  });
}

export function useSaveManagerStepMutation(variant: ManagerVariant) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: Record<string, any>) =>
      variant === "sales_manager"
        ? createSaleManagerApi(payload)
        : variant === "employee"
          ? createEmployeeApi(payload)
          : createRiskManagerApi(payload),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.LEADER.RISK_MANAGERS,
      });
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.LEADER.SALES_MANAGERS,
      });
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.EMPLOYEE.ALL,
      });
      if (vars?.uuid) {
        void queryClient.invalidateQueries({
          queryKey:
            variant === "sales_manager"
              ? QUERY_KEYS.LEADER.SALES_MANAGER_DETAIL(String(vars.uuid))
              : variant === "employee"
                ? QUERY_KEYS.EMPLOYEE.DETAIL(String(vars.uuid))
                : QUERY_KEYS.LEADER.RISK_MANAGER_DETAIL(String(vars.uuid)),
        });
      }
    },
  });
}

export function useManagerStatusUpdateMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: LeaderEntityStatus }) =>
      statusUpdateManagerApi(id, { status }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.LEADER.RISK_MANAGERS,
      });
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.LEADER.SALES_MANAGERS,
      });
      void queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.EMPLOYEE.ALL,
      });
    },
  });
}

export function useReportingHeadDropdownQuery() {
  return useQuery({
    queryKey: QUERY_KEYS.LEADER.REPORTING_HEADS,
    staleTime: 10 * 60 * 1000,
    queryFn: () => getReportingHeadDropdownApi(),
  });
}

export function useRiskManagersUnderSaleManagerQuery(
  smUuid: string,
  enabled = false
) {
  return useQuery({
    queryKey: QUERY_KEYS.LEADER.RM_UNDER_SM(smUuid),
    enabled: enabled && Boolean(smUuid),
    staleTime: 2 * 60 * 1000,
    queryFn: () => listRiskManagersBySaleManagerApi(smUuid),
  });
}

export function useStatesDropdownQuery() {
  return useQuery({
    queryKey: QUERY_KEYS.LEADER.STATES,
    staleTime: 10 * 60 * 1000,
    queryFn: () => getStatesDropdownApi(),
  });
}

export function useCitiesByStateQuery(stateId: string) {
  return useQuery({
    queryKey: QUERY_KEYS.LEADER.CITIES(stateId),
    enabled: Boolean(stateId),
    staleTime: 10 * 60 * 1000,
    queryFn: () => getCitiesByStateApi(stateId),
  });
}
