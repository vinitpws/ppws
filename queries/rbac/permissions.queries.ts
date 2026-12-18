import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api/client";
import { RBAC_ENDPOINTS } from "@/lib/api/endpoints/rbac.endpoints";
import { QUERY_KEYS } from "@/queries/query-keys";
import {
  Permission,
  PermissionsQueryFilters,
  CreatePermissionPayload,
  UpdatePermissionPayload,
  PaginationMeta,
  GroupedPermissionItem,
} from "@/types/rbac";
import { toast } from "sonner";

interface PermissionsResponse {
  success: boolean;
  data: Permission[];
  meta?: {
    pagination?: PaginationMeta;
  };
  message?: string;
}

export function usePermissionsQuery(filters: PermissionsQueryFilters = {}) {
  const queryParams: Record<string, string | number | boolean | undefined> = {
    page: filters.page ?? 1,
    limit: filters.limit ?? 20,
    search: filters.search || undefined,
    resource: filters.resource || undefined,
    action: filters.action || undefined,
    isActive: filters.isActive !== undefined && filters.isActive !== "" ? filters.isActive : undefined,
  };

  return useQuery({
    queryKey: QUERY_KEYS.RBAC.PERMISSIONS(queryParams),
    queryFn: async () => {
      const response = await apiClient.get<Permission[]>(
        RBAC_ENDPOINTS.PERMISSIONS,
        { params: queryParams }
      );

      if (!response.success) {
        throw new Error(response.message || "Failed to fetch permissions");
      }

      const resWithMeta = response as unknown as PermissionsResponse;
      return {
        permissions: Array.isArray(response.data) ? response.data : [],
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

export function useGroupedPermissionsQuery() {
  return useQuery({
    queryKey: QUERY_KEYS.RBAC.PERMISSIONS_GROUPED,
    queryFn: async () => {
      const response = await apiClient.get<
        Record<string, Permission[]> | GroupedPermissionItem[]
      >(RBAC_ENDPOINTS.PERMISSIONS_GROUPED);

      if (!response.success) {
        throw new Error(response.message || "Failed to fetch grouped permissions");
      }

      // Format gracefully whether backend returns { [resource]: Permission[] } or [ { resource, permissions: [] } ]
      if (Array.isArray(response.data)) {
        return response.data;
      } else if (response.data && typeof response.data === "object") {
        return Object.entries(response.data).map(([resource, permissions]) => ({
          resource,
          permissions: Array.isArray(permissions) ? permissions : [],
        }));
      }

      return [];
    },
    staleTime: 60 * 1000,
  });
}

export function useCreatePermissionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreatePermissionPayload) => {
      const response = await apiClient.post<Permission>(
        RBAC_ENDPOINTS.PERMISSIONS,
        payload
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to create permission");
      }
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["rbac", "permissions"] });
      toast.success("Permission created successfully", {
        description: `Permission "${data?.code || `${payloadToCode(data)}`}" created.`,
      });
    },
    onError: (error: any) => {
      toast.error("Failed to create permission", {
        description: error?.message || "An unexpected error occurred",
      });
    },
  });
}

function payloadToCode(data?: Permission): string {
  if (!data) return "New Permission";
  return data.code || `${data.resource}:${data.action}`;
}

export function useUpdatePermissionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      permissionId,
      payload,
    }: {
      permissionId: string;
      payload: UpdatePermissionPayload;
    }) => {
      const response = await apiClient.patch<Permission>(
        RBAC_ENDPOINTS.PERMISSION_BY_ID(permissionId),
        payload
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to update permission");
      }
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["rbac", "permissions"] });
      queryClient.invalidateQueries({
        queryKey: QUERY_KEYS.RBAC.PERMISSION(variables.permissionId),
      });
      toast.success("Permission updated successfully");
    },
    onError: (error: any) => {
      toast.error("Failed to update permission", {
        description: error?.message || "An unexpected error occurred",
      });
    },
  });
}

export function useDeletePermissionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (permissionId: string) => {
      const response = await apiClient.delete(
        RBAC_ENDPOINTS.PERMISSION_BY_ID(permissionId)
      );
      if (!response.success) {
        throw new Error(response.message || "Failed to delete permission");
      }
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rbac", "permissions"] });
      toast.success("Permission deleted successfully");
    },
    onError: (error: any) => {
      toast.error("Failed to delete permission", {
        description: error?.message || "An unexpected error occurred",
      });
    },
  });
}
