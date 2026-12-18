import type { Country, State, City, Pincode, Area, ServiceArea } from "@/types/location";

export type LocationTab =
  | "countries"
  | "states"
  | "cities"
  | "pincodes"
  | "areas"
  | "service-areas"
  | "store-resolution";

export interface LocationLookupMaps {
  countryMap: Map<string, Country>;
  stateMap: Map<string, State>;
  cityMap: Map<string, City>;
  pincodeMap: Map<string, Pincode>;
  areaMap: Map<string, Area>;
}
