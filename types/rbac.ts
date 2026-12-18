export interface PaginationMeta {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface Role {
  id: string;
  name: string;
  code: string;
  description?: string | null;
  is_system_role?: boolean;
  isSystemRole?: boolean;
  is_active?: boolean;
  isActive?: boolean;
  created_at: string;
  updated_at: string;
  permissions_count?: number;
  permissions?: Permission[];
}

export interface Permission {
  id: string;
  resource: string;
  action: string;
  code: string;
  description?: string | null;
  is_active?: boolean;
  isActive?: boolean;
  created_at: string;
  updated_at: string;
}

export interface GroupedPermissionItem {
  resource: string;
  permissions: Permission[];
}

export interface RolesQueryFilters {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean | string;
  isSystemRole?: boolean | string;
}

export interface PermissionsQueryFilters {
  page?: number;
  limit?: number;
  search?: string;
  resource?: string;
  action?: string;
  isActive?: boolean | string;
}

export interface CreateRolePayload {
  name: string;
  code: string;
  description?: string;
}

export interface UpdateRolePayload {
  name?: string;
  description?: string;
  isActive?: boolean;
}

export interface CreatePermissionPayload {
  resource: string;
  action: string;
  description?: string;
}

export interface UpdatePermissionPayload {
  description?: string;
  isActive?: boolean;
}

export interface RolePermissionsPayload {
  permissionIds: string[];
}

export interface UserRolesPayload {
  roleIds: string[];
}

export interface CheckPermissionPayload {
  permissionCode: string;
}

export interface UserEffectivePermission {
  id: string;
  code: string;
  resource: string;
  action: string;
}
