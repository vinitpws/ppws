import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { LOCATION_ENDPOINTS } from "@/lib/api/endpoints/location.endpoints";
import { QUERY_KEYS } from "@/queries/query-keys";
import {
  Country,
  CreateCountryPayload,
  UpdateCountryPayload,
  CountriesQueryFilters,
  State,
  CreateStatePayload,
  UpdateStatePayload,
  StatesQueryFilters,
  City,
  CreateCityPayload,
  UpdateCityPayload,
  CitiesQueryFilters,
  Pincode,
  CreatePincodePayload,
  UpdatePincodePayload,
  PincodesQueryFilters,
  Area,
  CreateAreaPayload,
  UpdateAreaPayload,
  AreasQueryFilters,
  ServiceArea,
  CreateServiceAreaPayload,
  UpdateServiceAreaPayload,
  ServiceAreasQueryFilters,
  ResolveStorePayload,
  ResolveStoreResult,
  LocationPaginatedResponse,
} from "@/types/location";
import { PaginationMeta } from "@/types/rbac";
import { toast } from "sonner";

// ==========================================
// COUNTRIES
// ==========================================
export function useCountriesQuery(filters: CountriesQueryFilters = {}) {
  const queryParams: Record<string, string | number | boolean | undefined> = {
    page: filters.page ?? 1,
    limit: filters.limit ?? 50,
    search: filters.search || undefined,
  };

  return useQuery({
    queryKey: QUERY_KEYS.LOCATION.COUNTRIES(queryParams),
    queryFn: async () => {
      const response = await apiClient.get<Country[]>(
        LOCATION_ENDPOINTS.COUNTRIES,
        { params: queryParams }
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to fetch countries");
      }
      const res = response as unknown as LocationPaginatedResponse<Country>;
      return {
        countries: Array.isArray(response.data) ? response.data : [],
        pagination: res.meta?.pagination ?? {
          page: Number(filters.page || 1),
          limit: Number(filters.limit || 50),
          totalItems: Array.isArray(response.data) ? response.data.length : 0,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      };
    },
    staleTime: 30 * 1000,
  });
}

export function useCreateCountryMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateCountryPayload) => {
      const response = await apiClient.post<Country>(
        LOCATION_ENDPOINTS.COUNTRIES,
        payload
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to create country");
      }
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["location", "countries"] });
      toast.success("Country created", {
        description: `"${data?.name || "Country"}" has been added.`,
      });
    },
    onError: (error: any) => {
      toast.error("Failed to create country", {
        description: error?.message || "An unexpected error occurred",
      });
    },
  });
}

export function useUpdateCountryMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      countryId,
      payload,
    }: {
      countryId: string;
      payload: UpdateCountryPayload;
    }) => {
      const response = await apiClient.put<Country>(
        LOCATION_ENDPOINTS.COUNTRY_BY_ID(countryId),
        payload
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to update country");
      }
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["location", "countries"] });
      toast.success("Country updated successfully");
    },
    onError: (error: any) => {
      toast.error("Failed to update country", {
        description: error?.message || "An unexpected error occurred",
      });
    },
  });
}

export function useDeleteCountryMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (countryId: string) => {
      const response = await apiClient.delete(
        LOCATION_ENDPOINTS.COUNTRY_BY_ID(countryId)
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to deactivate country");
      }
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["location", "countries"] });
      toast.success("Country deactivated successfully");
    },
    onError: (error: any) => {
      toast.error("Failed to deactivate country", {
        description: error?.message || "An unexpected error occurred",
      });
    },
  });
}

// ==========================================
// STATES
// ==========================================
export function useStatesQuery(filters: StatesQueryFilters = {}) {
  const queryParams: Record<string, string | number | boolean | undefined> = {
    country_id: filters.country_id || undefined,
    page: filters.page ?? 1,
    limit: filters.limit ?? 50,
    search: filters.search || undefined,
  };

  return useQuery({
    queryKey: QUERY_KEYS.LOCATION.STATES(queryParams),
    queryFn: async () => {
      const response = await apiClient.get<State[]>(
        LOCATION_ENDPOINTS.STATES,
        { params: queryParams }
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to fetch states");
      }
      const res = response as unknown as LocationPaginatedResponse<State>;
      return {
        states: Array.isArray(response.data) ? response.data : [],
        pagination: res.meta?.pagination ?? {
          page: Number(filters.page || 1),
          limit: Number(filters.limit || 50),
          totalItems: Array.isArray(response.data) ? response.data.length : 0,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      };
    },
    staleTime: 30 * 1000,
  });
}

export function useCreateStateMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateStatePayload) => {
      const response = await apiClient.post<State>(
        LOCATION_ENDPOINTS.STATES,
        payload
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to create state");
      }
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["location", "states"] });
      toast.success("State created", {
        description: `"${data?.name || "State"}" has been added.`,
      });
    },
    onError: (error: any) => {
      toast.error("Failed to create state", {
        description: error?.message || "An unexpected error occurred",
      });
    },
  });
}

export function useUpdateStateMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      stateId,
      payload,
    }: {
      stateId: string;
      payload: UpdateStatePayload;
    }) => {
      const response = await apiClient.put<State>(
        LOCATION_ENDPOINTS.STATE_BY_ID(stateId),
        payload
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to update state");
      }
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["location", "states"] });
      toast.success("State updated successfully");
    },
    onError: (error: any) => {
      toast.error("Failed to update state", {
        description: error?.message || "An unexpected error occurred",
      });
    },
  });
}

export function useDeleteStateMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (stateId: string) => {
      const response = await apiClient.delete(
        LOCATION_ENDPOINTS.STATE_BY_ID(stateId)
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to deactivate state");
      }
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["location", "states"] });
      toast.success("State deactivated successfully");
    },
    onError: (error: any) => {
      toast.error("Failed to deactivate state", {
        description: error?.message || "An unexpected error occurred",
      });
    },
  });
}

// ==========================================
// CITIES
// ==========================================
export function useCitiesQuery(filters: CitiesQueryFilters = {}) {
  const queryParams: Record<string, string | number | boolean | undefined> = {
    state_id: filters.state_id || undefined,
    page: filters.page ?? 1,
    limit: filters.limit ?? 50,
    search: filters.search || undefined,
  };

  return useQuery({
    queryKey: QUERY_KEYS.LOCATION.CITIES(queryParams),
    queryFn: async () => {
      const response = await apiClient.get<City[]>(
        LOCATION_ENDPOINTS.CITIES,
        { params: queryParams }
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to fetch cities");
      }
      const res = response as unknown as LocationPaginatedResponse<City>;
      return {
        cities: Array.isArray(response.data) ? response.data : [],
        pagination: res.meta?.pagination ?? {
          page: Number(filters.page || 1),
          limit: Number(filters.limit || 50),
          totalItems: Array.isArray(response.data) ? response.data.length : 0,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      };
    },
    staleTime: 30 * 1000,
  });
}

export function useCreateCityMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateCityPayload) => {
      const response = await apiClient.post<City>(
        LOCATION_ENDPOINTS.CITIES,
        payload
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to create city");
      }
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["location", "cities"] });
      toast.success("City created", {
        description: `"${data?.name || "City"}" has been added.`,
      });
    },
    onError: (error: any) => {
      toast.error("Failed to create city", {
        description: error?.message || "An unexpected error occurred",
      });
    },
  });
}

export function useUpdateCityMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      cityId,
      payload,
    }: {
      cityId: string;
      payload: UpdateCityPayload;
    }) => {
      const response = await apiClient.put<City>(
        LOCATION_ENDPOINTS.CITY_BY_ID(cityId),
        payload
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to update city");
      }
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["location", "cities"] });
      toast.success("City updated successfully");
    },
    onError: (error: any) => {
      toast.error("Failed to update city", {
        description: error?.message || "An unexpected error occurred",
      });
    },
  });
}

export function useDeleteCityMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (cityId: string) => {
      const response = await apiClient.delete(
        LOCATION_ENDPOINTS.CITY_BY_ID(cityId)
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to deactivate city");
      }
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["location", "cities"] });
      toast.success("City deactivated successfully");
    },
    onError: (error: any) => {
      toast.error("Failed to deactivate city", {
        description: error?.message || "An unexpected error occurred",
      });
    },
  });
}

// ==========================================
// PINCODES
// ==========================================
export function usePincodesQuery(filters: PincodesQueryFilters = {}) {
  const queryParams: Record<string, string | number | boolean | undefined> = {
    city_id: filters.city_id || undefined,
    page: filters.page ?? 1,
    limit: filters.limit ?? 50,
    search: filters.search || undefined,
  };

  return useQuery({
    queryKey: QUERY_KEYS.LOCATION.PINCODES(queryParams),
    queryFn: async () => {
      const response = await apiClient.get<Pincode[]>(
        LOCATION_ENDPOINTS.PINCODES,
        { params: queryParams }
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to fetch pincodes");
      }
      const res = response as unknown as LocationPaginatedResponse<Pincode>;
      return {
        pincodes: Array.isArray(response.data) ? response.data : [],
        pagination: res.meta?.pagination ?? {
          page: Number(filters.page || 1),
          limit: Number(filters.limit || 50),
          totalItems: Array.isArray(response.data) ? response.data.length : 0,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      };
    },
    staleTime: 30 * 1000,
  });
}

export function useCreatePincodeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreatePincodePayload) => {
      const response = await apiClient.post<Pincode>(
        LOCATION_ENDPOINTS.PINCODES,
        payload
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to create pincode");
      }
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["location", "pincodes"] });
      toast.success("Pincode created", {
        description: `Pincode "${data?.code || ""}" has been added.`,
      });
    },
    onError: (error: any) => {
      toast.error("Failed to create pincode", {
        description: error?.message || "An unexpected error occurred",
      });
    },
  });
}

export function useUpdatePincodeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      pincodeId,
      payload,
    }: {
      pincodeId: string;
      payload: UpdatePincodePayload;
    }) => {
      const response = await apiClient.put<Pincode>(
        LOCATION_ENDPOINTS.PINCODE_BY_ID(pincodeId),
        payload
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to update pincode");
      }
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["location", "pincodes"] });
      toast.success("Pincode updated successfully");
    },
    onError: (error: any) => {
      toast.error("Failed to update pincode", {
        description: error?.message || "An unexpected error occurred",
      });
    },
  });
}

export function useDeletePincodeMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (pincodeId: string) => {
      const response = await apiClient.delete(
        LOCATION_ENDPOINTS.PINCODE_BY_ID(pincodeId)
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to deactivate pincode");
      }
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["location", "pincodes"] });
      toast.success("Pincode deactivated successfully");
    },
    onError: (error: any) => {
      toast.error("Failed to deactivate pincode", {
        description: error?.message || "An unexpected error occurred",
      });
    },
  });
}

// ==========================================
// AREAS
// ==========================================
export function useAreasQuery(filters: AreasQueryFilters = {}) {
  const queryParams: Record<string, string | number | boolean | undefined> = {
    city_id: filters.city_id || undefined,
    pincode_id: filters.pincode_id || undefined,
    page: filters.page ?? 1,
    limit: filters.limit ?? 50,
    search: filters.search || undefined,
  };

  return useQuery({
    queryKey: QUERY_KEYS.LOCATION.AREAS(queryParams),
    queryFn: async () => {
      const response = await apiClient.get<Area[]>(
        LOCATION_ENDPOINTS.AREAS,
        { params: queryParams }
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to fetch areas");
      }
      const res = response as unknown as LocationPaginatedResponse<Area>;
      return {
        areas: Array.isArray(response.data) ? response.data : [],
        pagination: res.meta?.pagination ?? {
          page: Number(filters.page || 1),
          limit: Number(filters.limit || 50),
          totalItems: Array.isArray(response.data) ? response.data.length : 0,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      };
    },
    staleTime: 30 * 1000,
  });
}

export function useCreateAreaMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateAreaPayload) => {
      const response = await apiClient.post<Area>(
        LOCATION_ENDPOINTS.AREAS,
        payload
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to create area");
      }
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["location", "areas"] });
      toast.success("Area created", {
        description: `"${data?.name || "Area"}" has been added.`,
      });
    },
    onError: (error: any) => {
      toast.error("Failed to create area", {
        description: error?.message || "An unexpected error occurred",
      });
    },
  });
}

export function useUpdateAreaMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      areaId,
      payload,
    }: {
      areaId: string;
      payload: UpdateAreaPayload;
    }) => {
      const response = await apiClient.put<Area>(
        LOCATION_ENDPOINTS.AREA_BY_ID(areaId),
        payload
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to update area");
      }
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["location", "areas"] });
      toast.success("Area updated successfully");
    },
    onError: (error: any) => {
      toast.error("Failed to update area", {
        description: error?.message || "An unexpected error occurred",
      });
    },
  });
}

export function useDeleteAreaMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (areaId: string) => {
      const response = await apiClient.delete(
        LOCATION_ENDPOINTS.AREA_BY_ID(areaId)
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to deactivate area");
      }
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["location", "areas"] });
      toast.success("Area deactivated successfully");
    },
    onError: (error: any) => {
      toast.error("Failed to deactivate area", {
        description: error?.message || "An unexpected error occurred",
      });
    },
  });
}

// ==========================================
// SERVICE AREAS
// ==========================================
export function useServiceAreasQuery(filters: ServiceAreasQueryFilters = {}) {
  const queryParams: Record<string, string | number | boolean | undefined> = {
    area_id: filters.area_id || undefined,
    page: filters.page ?? 1,
    limit: filters.limit ?? 50,
    search: filters.search || undefined,
  };

  return useQuery({
    queryKey: QUERY_KEYS.LOCATION.SERVICE_AREAS(queryParams),
    queryFn: async () => {
      const response = await apiClient.get<ServiceArea[]>(
        LOCATION_ENDPOINTS.SERVICE_AREAS,
        { params: queryParams }
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to fetch service areas");
      }
      const res = response as unknown as LocationPaginatedResponse<ServiceArea>;
      return {
        serviceAreas: Array.isArray(response.data) ? response.data : [],
        pagination: res.meta?.pagination ?? {
          page: Number(filters.page || 1),
          limit: Number(filters.limit || 50),
          totalItems: Array.isArray(response.data) ? response.data.length : 0,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      };
    },
    staleTime: 30 * 1000,
  });
}

export function useCreateServiceAreaMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateServiceAreaPayload) => {
      const response = await apiClient.post<ServiceArea>(
        LOCATION_ENDPOINTS.SERVICE_AREAS,
        payload
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to create service area");
      }
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({
        queryKey: ["location", "service-areas"],
      });
      toast.success("Service area created", {
        description: `"${data?.name || "Service Area"}" has been added.`,
      });
    },
    onError: (error: any) => {
      toast.error("Failed to create service area", {
        description: error?.message || "An unexpected error occurred",
      });
    },
  });
}

export function useUpdateServiceAreaMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      serviceAreaId,
      payload,
    }: {
      serviceAreaId: string;
      payload: UpdateServiceAreaPayload;
    }) => {
      const response = await apiClient.put<ServiceArea>(
        LOCATION_ENDPOINTS.SERVICE_AREA_BY_ID(serviceAreaId),
        payload
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to update service area");
      }
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["location", "service-areas"],
      });
      toast.success("Service area updated successfully");
    },
    onError: (error: any) => {
      toast.error("Failed to update service area", {
        description: error?.message || "An unexpected error occurred",
      });
    },
  });
}

export function useDeleteServiceAreaMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (serviceAreaId: string) => {
      const response = await apiClient.delete(
        LOCATION_ENDPOINTS.SERVICE_AREA_BY_ID(serviceAreaId)
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to deactivate service area");
      }
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["location", "service-areas"],
      });
      toast.success("Service area deactivated successfully");
    },
    onError: (error: any) => {
      toast.error("Failed to deactivate service area", {
        description: error?.message || "An unexpected error occurred",
      });
    },
  });
}

// ==========================================
// SINGLE ENTITY LOOKUP QUERIES
// ==========================================

export function useCountryQuery(id?: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: QUERY_KEYS.LOCATION.COUNTRY(id || ""),
    queryFn: async () => {
      if (!id) return null;
      const response = await apiClient.get<Country>(
        LOCATION_ENDPOINTS.COUNTRY_BY_ID(id)
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to fetch country");
      }
      return response.data;
    },
    enabled: Boolean(id) && (options?.enabled ?? true),
  });
}

export function useStateQuery(id?: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: QUERY_KEYS.LOCATION.STATE(id || ""),
    queryFn: async () => {
      if (!id) return null;
      const response = await apiClient.get<State>(
        LOCATION_ENDPOINTS.STATE_BY_ID(id)
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to fetch state");
      }
      return response.data;
    },
    enabled: Boolean(id) && (options?.enabled ?? true),
  });
}

export function useCityQuery(id?: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: QUERY_KEYS.LOCATION.CITY(id || ""),
    queryFn: async () => {
      if (!id) return null;
      const response = await apiClient.get<City>(
        LOCATION_ENDPOINTS.CITY_BY_ID(id)
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to fetch city");
      }
      return response.data;
    },
    enabled: Boolean(id) && (options?.enabled ?? true),
  });
}

export function usePincodeQuery(id?: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: QUERY_KEYS.LOCATION.PINCODE(id || ""),
    queryFn: async () => {
      if (!id) return null;
      const response = await apiClient.get<Pincode>(
        LOCATION_ENDPOINTS.PINCODE_BY_ID(id)
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to fetch pincode");
      }
      return response.data;
    },
    enabled: Boolean(id) && (options?.enabled ?? true),
  });
}

export function useAreaQuery(id?: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: QUERY_KEYS.LOCATION.AREA(id || ""),
    queryFn: async () => {
      if (!id) return null;
      const response = await apiClient.get<Area>(
        LOCATION_ENDPOINTS.AREA_BY_ID(id)
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to fetch area");
      }
      return response.data;
    },
    enabled: Boolean(id) && (options?.enabled ?? true),
  });
}

export function useAreaBySlugQuery(slug?: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: QUERY_KEYS.LOCATION.AREA_BY_SLUG(slug || ""),
    queryFn: async () => {
      if (!slug) return null;
      const response = await apiClient.get<Area>(
        LOCATION_ENDPOINTS.AREA_BY_SLUG(slug)
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to fetch area by slug");
      }
      return response.data;
    },
    enabled: Boolean(slug) && (options?.enabled ?? true),
  });
}

export function useServiceAreaQuery(id?: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: QUERY_KEYS.LOCATION.SERVICE_AREA(id || ""),
    queryFn: async () => {
      if (!id) return null;
      const response = await apiClient.get<ServiceArea>(
        LOCATION_ENDPOINTS.SERVICE_AREA_BY_ID(id)
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to fetch service area");
      }
      return response.data;
    },
    enabled: Boolean(id) && (options?.enabled ?? true),
  });
}

// ==========================================
// STORE RESOLUTION
// ==========================================

export function useResolveStoreMutation() {
  return useMutation({
    mutationFn: async (payload: ResolveStorePayload) => {
      const response = await apiClient.post<ResolveStoreResult>(
        LOCATION_ENDPOINTS.RESOLVE_STORE,
        payload
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to resolve store serviceability");
      }
      return response.data;
    },
    onSuccess: (data) => {
      const count = data?.serviceAreas?.length || 0;
      if (count > 0) {
        toast.success(`Resolved ${count} active service area${count > 1 ? "s" : ""}`);
      } else {
        toast.info("No active service areas found for this location");
      }
    },
    onError: (error: any) => {
      toast.error("Store Resolution Failed", {
        description: error?.message || "Failed to resolve store serviceability",
      });
    },
  });
}

export function useResolveStoreQuery(areaId?: string, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: QUERY_KEYS.LOCATION.RESOLVE_STORE(areaId || ""),
    queryFn: async () => {
      if (!areaId) return null;
      const response = await apiClient.post<ResolveStoreResult>(
        LOCATION_ENDPOINTS.RESOLVE_STORE,
        { area_id: areaId }
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to resolve store serviceability");
      }
      return response.data;
    },
    enabled: Boolean(areaId) && (options?.enabled ?? false),
  });
}

