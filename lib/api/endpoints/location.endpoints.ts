export const LOCATION_ENDPOINTS = {
  // Countries
  COUNTRIES: "/location/countries",
  COUNTRY_BY_ID: (id: string) => `/location/countries/${id}`,

  // States
  STATES: "/location/states",
  STATE_BY_ID: (id: string) => `/location/states/${id}`,

  // Cities
  CITIES: "/location/cities",
  CITY_BY_ID: (id: string) => `/location/cities/${id}`,

  // Pincodes
  PINCODES: "/location/pincodes",
  PINCODE_BY_ID: (id: string) => `/location/pincodes/${id}`,

  // Areas
  AREAS: "/location/areas",
  AREA_BY_ID: (id: string) => `/location/areas/${id}`,
  AREA_BY_SLUG: (slug: string) => `/location/areas/slug/${slug}`,

  // Service Areas
  SERVICE_AREAS: "/location/service-areas",
  SERVICE_AREA_BY_ID: (id: string) => `/location/service-areas/${id}`,

  // Store Resolution
  RESOLVE_STORE: "/location/resolve-store",
} as const;
