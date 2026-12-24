import type { TravelFormData } from "@/types/travel-quotation";

export interface TravelPlanLimits {
  minAge?: number;
  maxAge?: number;
  minDays?: number;
  maxDays?: number;
}

export interface TravelValidationErrors {
  policyType?: string;
  travellersCount?: string;
  planCategory?: string;
  planName?: string;
  geographicalCover?: string;
  destinationCountry?: string;
  countryName?: string;
  startDate?: string;
  endDate?: string;
  numberOfDays?: string;
  travellers?: Record<string, Record<string, string>>;
  proposer?: Record<string, string>;
}

const NAME_ALPHA_REGEX = /^[a-zA-Z\s]+$/;
const PASSPORT_REGEX = /^[A-Z][0-9]{7}$/;
const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;
const INDIAN_PINCODE_REGEX = /^[1-9]\d{5}$/;

const UNIQUE_RELATIONS = new Set(["SELF", "SPOUSE", "FATHER", "MOTHER"]);
const ADULT_RELATIONS = new Set(["SPOUSE", "FATHER", "MOTHER"]);
const MALE_RELATIONS = new Set(["FATHER", "SON", "BROTHER"]);
const FEMALE_RELATIONS = new Set(["MOTHER", "DAUGHTER", "SISTER"]);

const TOP_LEVEL_ERROR_ORDER: ReadonlyArray<
  Exclude<keyof TravelValidationErrors, "travellers" | "proposer">
> = [
  "policyType",
  "planCategory",
  "planName",
  "geographicalCover",
  "destinationCountry",
  "countryName",
  "startDate",
  "numberOfDays",
  "endDate",
  "travellersCount",
];

function formatRelationLabel(rel: string): string {
  const clean = (rel ?? "").trim();
  if (!clean) return "Traveller";
  return clean.charAt(0).toUpperCase() + clean.slice(1).toLowerCase();
}

/**
 * Parses `YYYY-MM-DD`, `DD-MM-YYYY`, or `DD/MM/YYYY` strictly into a local midnight Date.
 */
export function parseTravelDate(dateStr?: string): Date | null {
  const trimmed = (dateStr ?? "").trim();
  if (!trimmed) return null;

  const isoMatch = /^(\d{4})[-\/](\d{2})[-\/](\d{2})$/.exec(trimmed);
  const dmyMatch = !isoMatch
    ? /^(\d{2})[-\/](\d{2})[-\/](\d{4})$/.exec(trimmed)
    : null;

  let year = 0;
  let month = 0;
  let day = 0;

  if (isoMatch) {
    year = Number(isoMatch[1]);
    month = Number(isoMatch[2]);
    day = Number(isoMatch[3]);
  } else if (dmyMatch) {
    day = Number(dmyMatch[1]);
    month = Number(dmyMatch[2]);
    year = Number(dmyMatch[3]);
  } else {
    return null;
  }

  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const parsed = new Date(year, month - 1, day);
  parsed.setHours(0, 0, 0, 0);

  if (
    Number.isNaN(parsed.getTime()) ||
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }

  return parsed;
}

/**
 * Returns local today normalized to `00:00:00`.
 */
export function getNormalizedToday(): Date {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

/**
 * Formats a Date into ISO `YYYY-MM-DD`.
 */
export function formatDateToIso(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

/**
 * Adds `days` to an ISO or DMY date string and returns `YYYY-MM-DD`.
 */
export function addDaysToTravelDate(dateStr: string, days: number): string {
  const parsed = parseTravelDate(dateStr);
  if (!parsed || !Number.isFinite(days)) return "";
  const next = new Date(parsed);
  next.setDate(next.getDate() + days);
  return formatDateToIso(next);
}

/**
 * Calculates inclusive travel duration in days between start and end dates.
 */
export function calculateDurationInDays(
  startDate: string,
  endDate: string
): number {
  const start = parseTravelDate(startDate);
  const end = parseTravelDate(endDate);
  if (!start || !end) return 0;
  if (end.getTime() < start.getTime()) return 0;
  const diffDays = Math.round(
    (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)
  );
  return diffDays + 1;
}

/**
 * Calculates completed age in years as of `referenceDate` (defaults to today).
 */
export function calculateAgeInYears(
  dobStr: string,
  referenceDate: Date = getNormalizedToday()
): number | null {
  const dob = parseTravelDate(dobStr);
  if (!dob) return null;
  if (dob.getTime() > referenceDate.getTime()) return null;

  let age = referenceDate.getFullYear() - dob.getFullYear();
  const monthDiff = referenceDate.getMonth() - dob.getMonth();
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && referenceDate.getDate() < dob.getDate())
  ) {
    age--;
  }
  return age >= 0 ? age : null;
}

/**
 * Checks whether a country name represents USA or Canada.
 */
export function isUsaOrCanadaCountry(country: string): boolean {
  const norm = (country ?? "").trim().toLowerCase();
  return (
    norm === "united states" ||
    norm === "united states of america" ||
    norm === "usa" ||
    norm === "u.s.a." ||
    norm === "us" ||
    norm === "canada"
  );
}

/**
 * Validates alphabetic person name fields with optionality and length checks.
 */
export function validateName(
  val: string,
  label: string,
  required = true
): string {
  const trimmed = (val ?? "").trim();
  if (!trimmed) {
    return required ? `${label} is required` : "";
  }
  if (!NAME_ALPHA_REGEX.test(trimmed)) {
    return "Numbers and special characters are not allowed";
  }
  if (required && trimmed.length < 2) {
    return `${label} must be at least 2 characters`;
  }
  return "";
}

/**
 * Validates Indian passport number: 1 uppercase letter followed by 7 digits.
 */
export function validatePassportNumber(val: string): string {
  const clean = (val ?? "").trim().toUpperCase();
  if (!clean) {
    return "Passport number is required";
  }
  if (!PASSPORT_REGEX.test(clean)) {
    return "Passport number must be 8 characters: 1 uppercase letter followed by 7 digits (e.g. P1234567)";
  }
  return "";
}

/**
 * Validates a 10-digit Indian mobile number starting with 6-9.
 */
export function validateMobileNumber(val: string, required = true): string {
  const digits = (val ?? "").replace(/\D/g, "");
  if (!digits) {
    return required ? "Contact mobile number is required" : "";
  }
  if (!INDIAN_MOBILE_REGEX.test(digits)) {
    return "Enter a valid 10-digit mobile number starting with 6-9";
  }
  return "";
}

/**
 * Validates a 6-digit Indian postal pincode (cannot start with 0).
 */
export function validatePincode(val: string): string {
  const digits = (val ?? "").replace(/\D/g, "");
  if (!digits) {
    return "Pincode is required";
  }
  if (!INDIAN_PINCODE_REGEX.test(digits)) {
    return "Enter a valid 6-digit Indian pincode";
  }
  return "";
}

/**
 * Ensures salutation title and gender are consistent.
 */
export function validateTitleGenderConsistency(
  title: string,
  gender: string
): string {
  const t = (title ?? "").trim().toLowerCase();
  const g = (gender ?? "").trim().toUpperCase();
  if (!t || !g) return "";

  if ((t === "mr" || t === "master") && g === "FEMALE") {
    return "Mr / Master title cannot have Female gender";
  }
  if ((t === "mrs" || t === "ms") && g === "MALE") {
    return "Mrs / Ms title cannot have Male gender";
  }
  return "";
}

/**
 * Ensures family relationship and gender are consistent.
 */
export function validateRelationGenderConsistency(
  relation: string,
  gender: string
): string {
  const r = (relation ?? "").trim().toUpperCase();
  const g = (gender ?? "").trim().toUpperCase();
  if (!r || !g) return "";

  if (MALE_RELATIONS.has(r) && g === "FEMALE") {
    return `${formatRelationLabel(r)} cannot have Female gender`;
  }
  if (FEMALE_RELATIONS.has(r) && g === "MALE") {
    return `${formatRelationLabel(r)} cannot have Male gender`;
  }
  return "";
}

/**
 * Returns the first non-empty error string in UI display order.
 */
export function getFirstTravelErrorMessage(
  errors: TravelValidationErrors
): string {
  for (const key of TOP_LEVEL_ERROR_ORDER) {
    const msg = errors[key];
    if (typeof msg === "string" && msg.trim()) {
      return msg.trim();
    }
  }

  if (errors.travellers) {
    for (const travellerErrs of Object.values(errors.travellers)) {
      if (!travellerErrs) continue;
      for (const msg of Object.values(travellerErrs)) {
        if (typeof msg === "string" && msg.trim()) {
          return msg.trim();
        }
      }
    }
  }

  if (errors.proposer) {
    for (const msg of Object.values(errors.proposer)) {
      if (typeof msg === "string" && msg.trim()) {
        return msg.trim();
      }
    }
  }

  return "";
}

/**
 * Returns true if any validation error exists anywhere in the error tree.
 */
export function hasTravelValidationErrors(
  errors: TravelValidationErrors
): boolean {
  return getFirstTravelErrorMessage(errors).length > 0;
}

/**
 * Validates the complete Bajaj Travel Quotation form against static and plan-level rules.
 */
export function validateTravelForm(
  data: TravelFormData,
  planLimits?: TravelPlanLimits
): TravelValidationErrors {
  const errors: TravelValidationErrors = {};
  const today = getNormalizedToday();
  const travellers = Array.isArray(data.travellers) ? data.travellers : [];
  const journey = data.journey;
  const proposer = data.proposer;

  // 1. Policy Type & Traveller Count
  if (
    data.policyType !== "INDIVIDUAL" &&
    data.policyType !== "FAMILY_FLOATER"
  ) {
    errors.policyType = "Please select a valid policy type";
  } else if (data.policyType === "INDIVIDUAL" && travellers.length !== 1) {
    errors.travellersCount = "Individual policy supports only 1 traveller";
  } else if (data.policyType === "FAMILY_FLOATER" && travellers.length < 2) {
    errors.travellersCount =
      "At least 2 travellers are required for Family (Floater) policy";
  }

  // 2. Journey Details
  if (!journey.planCategory?.trim()) {
    errors.planCategory = "Plan category is required";
  }
  if (!journey.planName?.trim()) {
    errors.planName = "Plan name is required";
  }
  if (!journey.geographicalCover?.trim()) {
    errors.geographicalCover = "Geographical cover is required";
  }

  const countries = Array.isArray(journey.destinationCountry)
    ? journey.destinationCountry.filter((c) => Boolean(c?.trim()))
    : [];
  const geoLower = (journey.geographicalCover ?? "").trim().toLowerCase();

  if (countries.length === 0) {
    errors.destinationCountry = "Please select at least one destination country";
  } else if (
    geoLower.includes("excluding usa and canada") &&
    countries.some(isUsaOrCanadaCountry)
  ) {
    errors.destinationCountry =
      "Selected geographical cover excludes USA and Canada";
  }

  const startRaw = (journey.startDate ?? "").trim();
  const parsedStart = startRaw ? parseTravelDate(startRaw) : null;
  if (!startRaw) {
    errors.startDate = "Travel start date is required";
  } else if (!parsedStart) {
    errors.startDate = "Enter a valid travel start date";
  } else if (parsedStart.getTime() < today.getTime()) {
    errors.startDate = "Travel start date cannot be in the past";
  }

  const endRaw = (journey.endDate ?? "").trim();
  const parsedEnd = endRaw ? parseTravelDate(endRaw) : null;
  if (!endRaw) {
    errors.endDate = "Travel end date is required";
  } else if (!parsedEnd) {
    errors.endDate = "Enter a valid travel end date";
  } else if (parsedStart && parsedEnd.getTime() < parsedStart.getTime()) {
    errors.endDate = "Travel end date cannot be before start date";
  } else if (!parsedStart && parsedEnd.getTime() < today.getTime()) {
    errors.endDate = "Travel end date cannot be in the past";
  }

  const rawDays = String(journey.numberOfDays ?? "").trim();
  const numDays = Number(rawDays);
  if (
    !rawDays ||
    !Number.isFinite(numDays) ||
    !Number.isInteger(numDays) ||
    numDays < 1
  ) {
    errors.numberOfDays = "Number of travel days must be at least 1";
  } else if (
    planLimits?.minDays !== undefined &&
    numDays < planLimits.minDays
  ) {
    errors.numberOfDays = `Minimum trip duration for this plan is ${planLimits.minDays} days`;
  } else if (
    planLimits?.maxDays !== undefined &&
    numDays > planLimits.maxDays
  ) {
    errors.numberOfDays = `Maximum trip duration for this plan is ${planLimits.maxDays} days`;
  } else if (
    parsedStart &&
    parsedEnd &&
    parsedEnd.getTime() >= parsedStart.getTime()
  ) {
    const expectedDays = calculateDurationInDays(startRaw, endRaw);
    if (numDays !== expectedDays) {
      errors.numberOfDays = `Number of days must match travel dates (${expectedDays} days)`;
    }
  }

  // 3. Travellers
  const seenPassports = new Set<string>();
  const seenUniqueRelations = new Set<string>();
  const travellerErrors: Record<string, Record<string, string>> = {};
  const proposerRelationUpper = (proposer?.relation ?? "").trim().toUpperCase();

  travellers.forEach((t, idx) => {
    const key = t.id || String(idx);
    const tErr: Record<string, string> = {};

    if (!t.title?.trim()) {
      tErr.title = "Title is required";
    }

    const firstNameErr = validateName(t.firstName, "First name", true);
    if (firstNameErr) tErr.firstName = firstNameErr;

    const middleNameErr = validateName(t.middleName, "Middle name", false);
    if (middleNameErr) tErr.middleName = middleNameErr;

    const lastNameErr = validateName(t.lastName, "Last name", true);
    if (lastNameErr) tErr.lastName = lastNameErr;

    const relUpper = (t.relation ?? "").trim().toUpperCase();
    if (!relUpper) {
      tErr.relation = "Relation is required";
    } else if (UNIQUE_RELATIONS.has(relUpper)) {
      if (seenUniqueRelations.has(relUpper)) {
        tErr.relation = `Only one ${relUpper} can be added`;
      } else {
        seenUniqueRelations.add(relUpper);
      }
    }

    if (!t.gender?.trim()) {
      tErr.gender = "Gender is required";
    } else {
      const titleGenderErr = validateTitleGenderConsistency(t.title, t.gender);
      if (titleGenderErr) {
        tErr.gender = titleGenderErr;
      } else {
        const relGenderErr = validateRelationGenderConsistency(
          t.relation,
          t.gender
        );
        if (relGenderErr) tErr.gender = relGenderErr;
      }
    }

    const dobRaw = (t.dateOfBirth ?? "").trim();
    const parsedDob = dobRaw ? parseTravelDate(dobRaw) : null;
    if (!dobRaw) {
      tErr.dateOfBirth = "Date of birth is required";
    } else if (!parsedDob) {
      tErr.dateOfBirth = "Enter a valid date of birth";
    } else if (parsedDob.getTime() > today.getTime()) {
      tErr.dateOfBirth = "Date of birth cannot be in the future";
    } else {
      const age = calculateAgeInYears(dobRaw, today);
      if (age === null) {
        tErr.dateOfBirth = "Enter a valid date of birth";
      } else if (
        planLimits?.minAge !== undefined &&
        age < planLimits.minAge
      ) {
        tErr.dateOfBirth = `Minimum eligible age for this plan is ${planLimits.minAge} years`;
      } else if (
        planLimits?.maxAge !== undefined &&
        age > planLimits.maxAge
      ) {
        tErr.dateOfBirth = `Maximum eligible age for this plan is ${planLimits.maxAge} years`;
      } else if (ADULT_RELATIONS.has(relUpper) && age < 18) {
        tErr.dateOfBirth = `${formatRelationLabel(relUpper)} must be at least 18 years old`;
      } else if (
        relUpper === "SELF" &&
        (data.policyType === "FAMILY_FLOATER" ||
          proposerRelationUpper === "SELF") &&
        age < 18
      ) {
        tErr.dateOfBirth = "Self must be at least 18 years old";
      } else if (
        (relUpper === "SON" || relUpper === "DAUGHTER") &&
        data.policyType === "FAMILY_FLOATER" &&
        age > 25
      ) {
        tErr.dateOfBirth = `${formatRelationLabel(relUpper)} must be 25 years or younger for Family (Floater) policy`;
      }
    }

    const passportErr = validatePassportNumber(t.passportNumber);
    if (passportErr) {
      tErr.passportNumber = passportErr;
    } else {
      const normalizedPassport = t.passportNumber.trim().toUpperCase();
      if (seenPassports.has(normalizedPassport)) {
        tErr.passportNumber = "Passport number must be unique per traveller";
      } else {
        seenPassports.add(normalizedPassport);
      }
    }

    if ((t.mobile ?? "").trim().length > 0) {
      const mobileErr = validateMobileNumber(t.mobile, false);
      if (mobileErr) tErr.mobile = mobileErr;
    }

    if (Object.keys(tErr).length > 0) {
      travellerErrors[key] = tErr;
    }
  });

  if (Object.keys(travellerErrors).length > 0) {
    errors.travellers = travellerErrors;
  }

  const headCount = travellers.filter((t) => t.isHead === true).length;
  if (!errors.travellersCount && headCount !== 1) {
    errors.travellersCount =
      "Please select exactly one traveller as Head of Family";
  }

  // 4. Proposer
  const proposerErrors: Record<string, string> = {};

  if (!proposer?.proposerType?.trim()) {
    proposerErrors.proposerType = "Proposer type is required";
  }
  if (!proposer?.title?.trim()) {
    proposerErrors.title = "Title is required";
  }

  const propFirstErr = validateName(proposer?.firstName, "First name", true);
  if (propFirstErr) proposerErrors.firstName = propFirstErr;

  const propMidErr = validateName(proposer?.middleName, "Middle name", false);
  if (propMidErr) proposerErrors.middleName = propMidErr;

  const propLastErr = validateName(proposer?.lastName, "Last name", true);
  if (propLastErr) proposerErrors.lastName = propLastErr;

  const propDobRaw = (proposer?.dateOfBirth ?? "").trim();
  const parsedPropDob = propDobRaw ? parseTravelDate(propDobRaw) : null;
  if (!propDobRaw) {
    proposerErrors.dateOfBirth = "Date of birth is required";
  } else if (!parsedPropDob) {
    proposerErrors.dateOfBirth = "Enter a valid date of birth";
  } else if (parsedPropDob.getTime() > today.getTime()) {
    proposerErrors.dateOfBirth = "Date of birth cannot be in the future";
  } else {
    const propAge = calculateAgeInYears(propDobRaw, today);
    if (propAge === null || propAge < 18) {
      proposerErrors.dateOfBirth = "Proposer must be at least 18 years old";
    }
  }

  if (!proposer?.gender?.trim()) {
    proposerErrors.gender = "Gender is required";
  } else {
    const propTitleGenderErr = validateTitleGenderConsistency(
      proposer.title,
      proposer.gender
    );
    if (propTitleGenderErr) proposerErrors.gender = propTitleGenderErr;
  }

  if (!proposer?.relation?.trim()) {
    proposerErrors.relation = "Relation with insured is required";
  }

  const propMobileErr = validateMobileNumber(proposer?.mobile, true);
  if (propMobileErr) proposerErrors.mobile = propMobileErr;

  const propPinErr = validatePincode(proposer?.pinCode);
  if (propPinErr) proposerErrors.pinCode = propPinErr;

  if (Object.keys(proposerErrors).length > 0) {
    errors.proposer = proposerErrors;
  }

  return errors;
}
