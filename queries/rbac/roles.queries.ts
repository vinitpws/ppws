import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { RBAC_ENDPOINTS } from "@/lib/api/endpoints/rbac.endpoints";
import { QUERY_KEYS } from "@/queries/query-keys";
import {
  Role,
  Permission,
  RolesQueryFilters,
  CreateRolePayload,
  UpdateRolePayload,
  RolePermissionsPayload,
  PaginationMeta,
} from "@/types/rbac";
import { toast } from "sonner";

interface RolesResponse {
  success: boolean;
  data: Role[];
  meta?: {
    pagination?: PaginationMeta;
  };
  message?: string;
}

export function useRolesQuery(filters: RolesQueryFilters = {}) {
  const queryParams: Record<string, string | number | boolean | undefined> = {
    page: filters.page ?? 1,
    limit: filters.limit ?? 20,
    search: filters.search || undefined,
    isActive: filters.isActive !== undefined && filters.isActive !== "" ? filters.isActive : undefined,
    isSystemRole: filters.isSystemRole !== undefined && filters.isSystemRole !== "" ? filters.isSystemRole : undefined,
  };

  return useQuery({
    queryKey: QUERY_KEYS.RBAC.ROLES(queryParams),
    queryFn: async () => {
      const response = await apiClient.get<Role[]>(RBAC_ENDPOINTS.ROLES, {
        params: queryParams,
      });

      if (!response.success) {
        throw new Error(response.message || "Failed to fetch roles");
      }

      const resWithMeta = response as unknown as RolesResponse;
      return {
        roles: Array.isArray(response.data) ? response.data : [],
        pagination: resWithMeta.meta?.pagination ?? {
          page: Number(filters.page || 1),
          limit: Number(filters.limit || 20),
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

export function useRoleDetailQuery(roleId: string, enabled = true) {
  return useQuery({
    queryKey: QUERY_KEYS.RBAC.ROLE(roleId),
    queryFn: async () => {
      const response = await apiClient.get<Role>(
        RBAC_ENDPOINTS.ROLE_BY_ID(roleId)
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to fetch role details");
      }
      return response.data;
    },
    enabled: Boolean(roleId) && enabled,
  });
}

export function useRolePermissionsQuery(roleId: string, enabled = true) {
  return useQuery({
    queryKey: QUERY_KEYS.RBAC.ROLE_PERMISSIONS(roleId),
    queryFn: async () => {
      const response = await apiClient.get<Permission[]>(
        RBAC_ENDPOINTS.ROLE_PERMISSIONS(roleId)
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to fetch role permissions");
      }
      return Array.isArray(response.data) ? response.data : [];
    },
    enabled: Boolean(roleId) && enabled,
  });
}

export function useCreateRoleMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateRolePayload) => {
      const response = await apiClient.post<Role>(
        RBAC_ENDPOINTS.ROLES,
        payload
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to create role");
      }
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["rbac", "roles"] });
      toast.success("Role created successfully", {
        description: `Role "${data?.name || "New Role"}" has been created.`,
      });
    },
    onError: (error: any) => {
      toast.error("Failed to create role", {
        description: error?.message || "An unexpected error occurred",
      });
    },
  });
}

export function useUpdateRoleMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      roleId,
      payload,
    }: {
      roleId: string;
      payload: UpdateRolePayload;
    }) => {
      const response = await apiClient.patch<Role>(
        RBAC_ENDPOINTS.ROLE_BY_ID(roleId),
        payload
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to update role");
      }
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["rbac", "roles"] });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.RBAC.ROLE(variables.roleId),
      });
      toast.success("Role updated successfully");
    },
    onError: (error: any) => {
      toast.error("Failed to update role", {
        description: error?.message || "An unexpected error occurred",
      });
    },
  });
}

export function useDeleteRoleMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (roleId: string) => {
      const response = await apiClient.delete(
        RBAC_ENDPOINTS.ROLE_BY_ID(roleId)
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to delete role");
      }
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rbac", "roles"] });
      toast.success("Role deleted successfully");
    },
    onError: (error: any) => {
      toast.error("Failed to delete role", {
        description: error?.message || "An unexpected error occurred",
      });
    },
  });
}

export function useSyncRolePermissionsMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      roleId,
      permissionIds,
    }: {
      roleId: string;
      permissionIds: string[];
    }) => {
      const response = await apiClient.put(
        RBAC_ENDPOINTS.ROLE_PERMISSIONS(roleId),
        { permissionIds }
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to sync permissions");
      }
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.RBAC.ROLE_PERMISSIONS(variables.roleId),
      });
      queryClient.invalidateQueries({ queryKey: ["rbac", "roles"] });
      toast.success("Permissions updated successfully");
    },
    onError: (error: any) => {
      toast.error("Failed to update role permissions", {
        description: error?.message || "An unexpected error occurred",
      });
    },
  });
}
