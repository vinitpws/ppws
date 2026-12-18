import type {
  ParsedPincodeData,
  PincodeApiResponse,
  PostOfficeEntry,
  ZoneCode,
  ZoneName,
  ZoneResult,
} from "@/types/quick-quotation";

export const ZONE_LABEL_MAP: Record<ZoneCode, string> = {
  "1": "Zone A (1)",
  "2": "Zone B (2)",
  "3": "Zone C (3)",
};

const ZONE_A_CITIES = new Set([
  "delhi",
  "new delhi",
  "gurgaon",
  "gurugram",
  "noida",
  "greater noida",
  "faridabad",
  "ghaziabad",
  "mumbai",
  "navi mumbai",
  "thane",
  "kalyan",
  "dombivli",
  "mira bhayandar",
  "vasai",
  "virar",
  "panvel",
  "hyderabad",
  "secunderabad",
  "kolkata",
  "howrah",
  "ahmedabad",
  "ahmadabad",
  "vadodara",
  "baroda",
  "surat",
]);

const ZONE_A_STATES = new Set(["delhi", "nct of delhi"]);

// Zone C States / UTs for Bajaj Health Zones
const ZONE_C_STATES = new Set([
  "bihar",
  "punjab",
  "goa",
  "odisha",
  "orissa",
  "jharkhand",
  "uttarakhand",
  "uttaranchal",
  "jammu and kashmir",
  "jammu & kashmir",
  "ladakh",
  "himachal pradesh",
  "assam",
  "arunachal pradesh",
  "manipur",
  "meghalaya",
  "mizoram",
  "nagaland",
  "sikkim",
  "tripura",
  "chandigarh",
  "andaman and nicobar islands",
  "andaman & nicobar islands",
  "lakshadweep",
  "dadra and nagar haveli and daman and diu",
  "dadra and nagar haveli",
  "daman and diu",
  "puducherry",
  "pondicherry",
]);

export function getZone(
  state?: string,
  city?: string,
  district?: string
): ZoneResult {
  const s = (state || "").trim().toLowerCase();
  const c = (city || "").trim().toLowerCase();
  const d = (district || "").trim().toLowerCase();

  if (ZONE_A_CITIES.has(c) || ZONE_A_CITIES.has(d) || ZONE_A_STATES.has(s)) {
    return { zone_id: 1, zone_name: "Zone A", zone_code: "1" };
  }

  if (ZONE_C_STATES.has(s)) {
    return { zone_id: 3, zone_name: "Zone C", zone_code: "3" };
  }

  return { zone_id: 2, zone_name: "Zone B", zone_code: "2" };
}

export function extractPostOffices(
  apiData: PincodeApiResponse | null | undefined
): PostOfficeEntry[] {
  if (!apiData) return [];

  if (Array.isArray(apiData)) {
    if (Array.isArray(apiData[0]?.PostOffice)) {
      return apiData[0].PostOffice;
    }
    return [];
  }

  if (Array.isArray(apiData.data) && Array.isArray(apiData.data[0]?.PostOffice)) {
    return apiData.data[0].PostOffice;
  }
  if (
    !Array.isArray(apiData.data) &&
    Array.isArray(apiData.data?.data?.[0]?.PostOffice)
  ) {
    return apiData.data.data[0].PostOffice;
  }
  if (Array.isArray(apiData.PostOffice)) {
    return apiData.PostOffice;
  }
  return [];
}

export function processPincodeWithSelection(
  apiData: PincodeApiResponse | null | undefined,
  selectedPostOfficeIndex = 0
): ParsedPincodeData | null {
  const postOffices = extractPostOffices(apiData);
  const postOffice = postOffices[selectedPostOfficeIndex] ?? postOffices[0];
  if (!postOffice) return null;

  const district = postOffice.District?.trim() ?? "";
  const state = postOffice.State?.trim() ?? "";
  const city = postOffice.Name?.trim() || postOffice.Block?.trim() || district;

  const zoneResult: ZoneResult = getZone(state, city, district);

  return {
    city: district || city,
    district,
    state,
    zone: zoneResult.zone_code,
    zoneName: zoneResult.zone_name,
    zoneId: zoneResult.zone_id,
    postOffices,
  };
}

export function formatZoneDisplay(zone?: string): string {
  const clean = (zone || "").trim();
  if (!clean) return "";
  if (clean === "1" || clean === "2" || clean === "3") {
    return ZONE_LABEL_MAP[clean as ZoneCode];
  }
  const upper = clean.toUpperCase();
  if (upper === "ZONE A" || upper === "ZONE 1" || upper === "ZONE1") {
    return ZONE_LABEL_MAP["1"];
  }
  if (upper === "ZONE B" || upper === "ZONE 2" || upper === "ZONE2") {
    return ZONE_LABEL_MAP["2"];
  }
  if (upper === "ZONE C" || upper === "ZONE 3" || upper === "ZONE3") {
    return ZONE_LABEL_MAP["3"];
  }
  return clean;
}

export function getZoneCodeValue(zone?: string): ZoneCode | "" {
  const clean = (zone || "").trim().toUpperCase();
  if (
    clean === "1" ||
    clean === "ZONE 1" ||
    clean === "ZONE1" ||
    clean === "ZONE A" ||
    clean === "A"
  ) {
    return "1";
  }
  if (
    clean === "2" ||
    clean === "ZONE 2" ||
    clean === "ZONE2" ||
    clean === "ZONE B" ||
    clean === "B"
  ) {
    return "2";
  }
  if (
    clean === "3" ||
    clean === "ZONE 3" ||
    clean === "ZONE3" ||
    clean === "ZONE C" ||
    clean === "C"
  ) {
    return "3";
  }
  return "";
}

export type {
  ZoneCode,
  ZoneName,
  ZoneResult,
  PostOfficeEntry,
  PincodeApiResponse,
  ParsedPincodeData,
};
