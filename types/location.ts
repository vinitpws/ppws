import { PaginationMeta } from "./rbac";

// ==========================================
// COUNTRY
// ==========================================
export interface Country {
  id: string;
  name: string;
  code: string;
  dial_code?: string;
  is_active?: boolean;
  isActive?: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateCountryPayload {
  name: string;
  code: string;
  dial_code?: string;
}

export interface UpdateCountryPayload {
  name?: string;
  code?: string;
  dial_code?: string;
  is_active?: boolean;
}

export interface CountriesQueryFilters {
  page?: number;
  limit?: number;
  search?: string;
}

// ==========================================
// STATE
// ==========================================
export interface State {
  id: string;
  country_id: string;
  name: string;
  code: string;
  is_active?: boolean;
  isActive?: boolean;
  created_at: string;
  updated_at: string;
  country?: Country;
}

export interface CreateStatePayload {
  country_id: string;
  name: string;
  code: string;
}

export interface UpdateStatePayload {
  name?: string;
  code?: string;
  is_active?: boolean;
}

export interface StatesQueryFilters {
  country_id?: string;
  page?: number;
  limit?: number;
  search?: string;
}

// ==========================================
// CITY
// ==========================================
export interface City {
  id: string;
  state_id: string;
  name: string;
  is_active?: boolean;
  isActive?: boolean;
  created_at: string;
  updated_at: string;
  state?: State;
}

export interface CreateCityPayload {
  state_id: string;
  name: string;
}

export interface UpdateCityPayload {
  state_id?: string;
  name?: string;
  is_active?: boolean;
}

export interface CitiesQueryFilters {
  state_id?: string;
  page?: number;
  limit?: number;
  search?: string;
}

// ==========================================
// PINCODE
// ==========================================
export interface Pincode {
  id: string;
  city_id: string;
  code: string;
  is_active?: boolean;
  isActive?: boolean;
  created_at: string;
  updated_at: string;
  city?: City;
}

export interface CreatePincodePayload {
  city_id: string;
  code: string;
}

export interface UpdatePincodePayload {
  city_id?: string;
  code?: string;
  is_active?: boolean;
}

export interface PincodesQueryFilters {
  city_id?: string;
  page?: number;
  limit?: number;
  search?: string;
}

// ==========================================
// AREA
// ==========================================
export interface Area {
  id: string;
  city_id: string;
  pincode_id: string;
  name: string;
  slug: string;
  latitude?: string;
  longitude?: string;
  is_active?: boolean;
  isActive?: boolean;
  created_at: string;
  updated_at: string;
  city?: City;
  pincode?: Pincode;
}

export interface CreateAreaPayload {
  city_id: string;
  pincode_id: string;
  name: string;
  slug: string;
  latitude?: string;
  longitude?: string;
}

export interface UpdateAreaPayload {
  name?: string;
  slug?: string;
  latitude?: string;
  longitude?: string;
  is_active?: boolean;
}

export interface AreasQueryFilters {
  city_id?: string;
  pincode_id?: string;
  page?: number;
  limit?: number;
  search?: string;
}

// ==========================================
// SERVICE AREA
// ==========================================
export interface ServiceArea {
  id: string;
  area_id: string;
  name: string;
  is_active?: boolean;
  isActive?: boolean;
  created_at: string;
  updated_at: string;
  area?: Area;
}

export interface CreateServiceAreaPayload {
  area_id: string;
  name: string;
}

export interface UpdateServiceAreaPayload {
  area_id?: string;
  name?: string;
  is_active?: boolean;
}

export interface ServiceAreasQueryFilters {
  area_id?: string;
  page?: number;
  limit?: number;
  search?: string;
}

// ==========================================
// STORE RESOLUTION
// ==========================================
export interface ResolveStorePayload {
  area_id: string;
}

export interface ResolveStoreResult {
  serviceAreas: ServiceArea[];
}

// ==========================================
// GENERIC PAGINATION WRAPPER
// ==========================================
export interface LocationPaginatedResponse<T> {
  success: boolean;
  data: T[];
  meta?: {
    pagination?: PaginationMeta;
  };
  message?: string;
}

