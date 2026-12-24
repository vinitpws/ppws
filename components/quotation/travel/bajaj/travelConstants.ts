import type { AppSelectOption } from "@/components/ui/app-select";
import type {
  TravelPlanCatalogItem,
  TravelPlanCoverItem,
  TravelPlanDetailItem,
  TravelPlansApiData,
} from "@/types/travel-quotation";

export const TRAVEL_TITLE_OPTIONS: AppSelectOption[] = [
  { label: "Mr", value: "Mr" },
  { label: "Mrs", value: "Mrs" },
  { label: "Ms", value: "Ms" },
  { label: "Master", value: "Master" },
];

export const TRAVEL_GENDER_OPTIONS: AppSelectOption[] = [
  { label: "Male", value: "MALE" },
  { label: "Female", value: "FEMALE" },
];

export const TRAVEL_PROPOSER_TYPE_OPTIONS: AppSelectOption[] = [
  { label: "Individual", value: "INDIVIDUAL" },
  { label: "Corporate", value: "CORPORATE" },
];

export const TRAVEL_TRAVELLER_RELATION_OPTIONS: AppSelectOption[] = [
  { label: "Self", value: "SELF" },
  { label: "Spouse", value: "SPOUSE" },
  { label: "Son", value: "SON" },
  { label: "Daughter", value: "DAUGHTER" },
  { label: "Father", value: "FATHER" },
  { label: "Mother", value: "MOTHER" },
  { label: "Brother", value: "BROTHER" },
  { label: "Sister", value: "SISTER" },
];

export const TRAVEL_PROPOSER_RELATION_OPTIONS: AppSelectOption[] = [
  { label: "Self", value: "SELF" },
  { label: "Spouse", value: "SPOUSE" },
  { label: "Father", value: "FATHER" },
  { label: "Mother", value: "MOTHER" },
  { label: "Son", value: "SON" },
  { label: "Daughter", value: "DAUGHTER" },
  { label: "Brother", value: "BROTHER" },
  { label: "Sister", value: "SISTER" },
  { label: "Employer", value: "EMPLOYER" },
  { label: "Other", value: "OTHER" },
];

export const TRAVEL_GEOGRAPHICAL_COVER_OPTIONS: AppSelectOption[] = [
  { label: "Worldwide", value: "Worldwide" },
  {
    label: "Worldwide Excluding USA and Canada",
    value: "Worldwide Excluding USA and Canada",
  },
  { label: "Asia", value: "Asia" },
  { label: "Schengen Countries", value: "Schengen Countries" },
];

export const TRAVEL_DESTINATION_COUNTRIES: string[] = [
  "United Arab Emirates",
  "Singapore",
  "Thailand",
  "Malaysia",
  "United Kingdom",
  "United States",
  "Canada",
  "Australia",
  "New Zealand",
  "Germany",
  "France",
  "Italy",
  "Spain",
  "Switzerland",
  "Netherlands",
  "Japan",
  "South Korea",
  "Indonesia",
  "Vietnam",
  "Sri Lanka",
  "Maldives",
  "Mauritius",
  "Saudi Arabia",
  "Qatar",
  "Oman",
  "Turkey",
  "South Africa",
  "Brazil",
];

const STANDARD_COVERS: TravelPlanCoverItem[] = [
  {
    benefit: "Medical Expenses & Evacuation",
    limit: "USD 100,000",
    deductible: "USD 100",
  },
  {
    benefit: "Personal Accident",
    limit: "USD 25,000",
    deductible: "Nil",
  },
  {
    benefit: "Loss of Checked-in Baggage",
    limit: "USD 1,000",
    deductible: "USD 25",
  },
  {
    benefit: "Loss of Passport",
    limit: "USD 300",
    deductible: "USD 25",
  },
  {
    benefit: "Trip Delay (Beyond 12 Hours)",
    limit: "USD 250",
    deductible: "12 Hours",
  },
  {
    benefit: "Personal Liability",
    limit: "USD 100,000",
    deductible: "USD 200",
  },
];

const ACE_COVERS: TravelPlanCoverItem[] = [
  {
    benefit: "Emergency Medical Expenses & Repatriation",
    limit: "USD 250,000",
    deductible: "USD 100",
  },
  {
    benefit: "Accidental Death & Dismemberment",
    limit: "USD 50,000",
    deductible: "Nil",
  },
  {
    benefit: "Baggage Delay & Total Loss",
    limit: "USD 1,500",
    deductible: "USD 25",
  },
  {
    benefit: "Trip Cancellation & Interruption",
    limit: "USD 2,500",
    deductible: "USD 100",
  },
  {
    benefit: "Loss of Passport & Travel Documents",
    limit: "USD 500",
    deductible: "USD 25",
  },
  {
    benefit: "Flight Hijack Distress Allowance",
    limit: "USD 100 / day (Max 7 days)",
    deductible: "12 Hours",
  },
];

function buildDefaultAreaDetails(
  areas: string[],
  limits: { minAge: number; maxAge: number; minDays: number; maxDays: number }
): TravelPlanDetailItem[] {
  return areas.map((area_name) => ({
    area_name,
    min_age: limits.minAge,
    max_age: limits.maxAge,
    min_days: limits.minDays,
    max_days: limits.maxDays,
  }));
}

export const DEFAULT_BAJAJ_TRAVEL_PLANS: TravelPlanCatalogItem[] = [
  {
    planCode: "TRAVEL_COMPANION",
    planName: "Travel Companion",
    planCategory: "NON ACE",
    geographicalCovers: [
      "Worldwide",
      "Worldwide Excluding USA and Canada",
      "Asia",
      "Schengen Countries",
    ],
    sumInsuredOptions: ["USD 50,000", "USD 100,000", "USD 250,000"],
    limits: { minAge: 0, maxAge: 70, minDays: 1, maxDays: 180 },
    plan_details: buildDefaultAreaDetails(
      [
        "Worldwide",
        "Worldwide Excluding USA and Canada",
        "Asia",
        "Schengen Countries",
      ],
      { minAge: 0, maxAge: 70, minDays: 1, maxDays: 180 }
    ),
    covers: STANDARD_COVERS,
  },
  {
    planCode: "TRAVEL_PRIME",
    planName: "Travel Prime",
    planCategory: "NON ACE",
    geographicalCovers: [
      "Worldwide",
      "Worldwide Excluding USA and Canada",
      "Asia",
      "Schengen Countries",
    ],
    sumInsuredOptions: ["USD 100,000", "USD 250,000", "USD 500,000"],
    limits: { minAge: 0, maxAge: 70, minDays: 1, maxDays: 180 },
    plan_details: buildDefaultAreaDetails(
      [
        "Worldwide",
        "Worldwide Excluding USA and Canada",
        "Asia",
        "Schengen Countries",
      ],
      { minAge: 0, maxAge: 70, minDays: 1, maxDays: 180 }
    ),
    covers: STANDARD_COVERS,
  },
  {
    planCode: "TRAVEL_PRIME_AGE",
    planName: "Travel Prime Age",
    planCategory: "NON ACE",
    geographicalCovers: ["Worldwide", "Worldwide Excluding USA and Canada", "Asia"],
    sumInsuredOptions: ["USD 50,000", "USD 100,000"],
    limits: { minAge: 61, maxAge: 85, minDays: 1, maxDays: 180 },
    plan_details: buildDefaultAreaDetails(
      ["Worldwide", "Worldwide Excluding USA and Canada", "Asia"],
      { minAge: 61, maxAge: 85, minDays: 1, maxDays: 180 }
    ),
    covers: STANDARD_COVERS,
  },
  {
    planCode: "TRAVEL_ELITE_STUDENT",
    planName: "Travel Elite Student",
    planCategory: "NON ACE",
    geographicalCovers: [
      "Worldwide",
      "Worldwide Excluding USA and Canada",
      "Schengen Countries",
    ],
    sumInsuredOptions: ["USD 50,000", "USD 100,000", "USD 250,000", "USD 500,000"],
    limits: { minAge: 16, maxAge: 35, minDays: 30, maxDays: 365 },
    plan_details: buildDefaultAreaDetails(
      [
        "Worldwide",
        "Worldwide Excluding USA and Canada",
        "Schengen Countries",
      ],
      { minAge: 16, maxAge: 35, minDays: 30, maxDays: 365 }
    ),
    covers: STANDARD_COVERS,
  },
  {
    planCode: "TRAVEL_ACE_STANDARD",
    planName: "Travel Ace Standard",
    planCategory: "ACE",
    geographicalCovers: [
      "Worldwide",
      "Worldwide Excluding USA and Canada",
      "Asia",
      "Schengen Countries",
    ],
    sumInsuredOptions: ["USD 50,000", "USD 100,000", "USD 250,000"],
    limits: { minAge: 0, maxAge: 70, minDays: 1, maxDays: 180 },
    plan_details: buildDefaultAreaDetails(
      [
        "Worldwide",
        "Worldwide Excluding USA and Canada",
        "Asia",
        "Schengen Countries",
      ],
      { minAge: 0, maxAge: 70, minDays: 1, maxDays: 180 }
    ),
    covers: ACE_COVERS,
  },
  {
    planCode: "TRAVEL_ACE_GOLD",
    planName: "Travel Ace Gold",
    planCategory: "ACE",
    geographicalCovers: [
      "Worldwide",
      "Worldwide Excluding USA and Canada",
      "Schengen Countries",
    ],
    sumInsuredOptions: ["USD 100,000", "USD 250,000", "USD 500,000"],
    limits: { minAge: 0, maxAge: 70, minDays: 1, maxDays: 180 },
    plan_details: buildDefaultAreaDetails(
      [
        "Worldwide",
        "Worldwide Excluding USA and Canada",
        "Schengen Countries",
      ],
      { minAge: 0, maxAge: 70, minDays: 1, maxDays: 180 }
    ),
    covers: ACE_COVERS,
  },
  {
    planCode: "TRAVEL_ACE_PLATINUM",
    planName: "Travel Ace Platinum",
    planCategory: "ACE",
    geographicalCovers: ["Worldwide", "Worldwide Excluding USA and Canada"],
    sumInsuredOptions: ["USD 250,000", "USD 500,000"],
    limits: { minAge: 0, maxAge: 70, minDays: 1, maxDays: 365 },
    plan_details: buildDefaultAreaDetails(
      ["Worldwide", "Worldwide Excluding USA and Canada"],
      { minAge: 0, maxAge: 70, minDays: 1, maxDays: 365 }
    ),
    covers: ACE_COVERS,
  },
];

export const DEFAULT_TRAVEL_PLANS_DATA: TravelPlansApiData = {
  plan_category: ["NON ACE", "ACE"],
  non_ace_plans: DEFAULT_BAJAJ_TRAVEL_PLANS.filter(
    (p) => p.planCategory === "NON ACE"
  ).map((p) => ({ plan_name: p.planName, plan_code: p.planCode })),
  ace_plans: DEFAULT_BAJAJ_TRAVEL_PLANS.filter(
    (p) => p.planCategory === "ACE"
  ).map((p) => ({ plan_name: p.planName, plan_code: p.planCode })),
  area_plans: TRAVEL_GEOGRAPHICAL_COVER_OPTIONS.map((o) => o.value),
};

export const TRAVEL_TOOLTIPS = {
  policyType:
    "Individual covers 1 traveller. Family (Floater) covers 2 or more family members under a single shared policy with one designated Head of Family.",
  planCategory:
    "Select ACE or NON ACE travel category to filter eligible Bajaj travel plans.",
  planName:
    "Choose the Bajaj travel plan. Age bands, maximum travel days, and covered benefits automatically load for the selected plan.",
  geographicalCover:
    "Defines insured geographical area. Selecting 'Excluding USA and Canada' blocks United States, USA, and Canada from destination countries.",
  destinationCountry:
    "Select at least one destination country. USA and Canada cannot be selected when 'Excluding USA and Canada' cover is active.",
  startDate:
    "Trip departure date (DD-MM-YYYY). Must be today or a future date.",
  endDate:
    "Trip return date (DD-MM-YYYY). Must be on or after the travel start date.",
  numberOfDays:
    "Total inclusive travel days between Start Date and End Date. Must be at least 1 and within the selected plan's Max Days limit.",
  headOfFamily:
    "Exactly one traveller must be marked as the Head of Family. Individual policies automatically assign the sole traveller as Head.",
  title:
    "Salutation must match the selected gender: Mr/Master for Male, Mrs/Ms for Female.",
  firstName:
    "Required. Enter legal first name as on passport (minimum 2 characters; letters and spaces only).",
  middleName:
    "Optional. Enter middle name if printed on passport (letters and spaces only).",
  lastName:
    "Required. Enter legal surname as on passport (minimum 2 characters; letters and spaces only).",
  relation:
    "Self, Spouse, Father, and Mother can each appear only once. Spouse/Father/Mother must be 18+; Son/Daughter in Family Floater must be 25 or younger.",
  gender:
    "Must align with both Title (Mr/Master vs Mrs/Ms) and Relation (Father/Son/Brother vs Mother/Daughter/Sister).",
  dateOfBirth:
    "Required (DD-MM-YYYY). Must not be in the future and must meet plan age limits and relation age rules.",
  passportNumber:
    "Required. 8-character Indian passport format: 1 uppercase letter followed by 7 digits (e.g. P1234567). Must be unique per traveller.",
  travellerMobile:
    "Optional for travellers. When provided, must be a valid 10-digit Indian mobile number starting with 6-9.",
  proposerType:
    "Select whether the policy proposer/payer is an Individual or a Corporate entity.",
  proposerDob:
    "Required (DD-MM-YYYY). Proposer must be an adult at least 18 years old.",
  proposerRelation:
    "Required. Specify the proposer's relationship with the insured traveller(s).",
  proposerMobile:
    "Required. Enter a valid 10-digit Indian mobile number starting with 6-9 for policy updates and OTPs.",
  proposerPincode:
    "Required. Enter a valid 6-digit Indian postal pincode (cannot start with 0).",
} as const;
