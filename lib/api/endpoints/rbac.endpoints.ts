export const RBAC_ENDPOINTS = {
  // Roles CRUD
  ROLES: "/rbac/roles",
  ROLE_BY_ID: (id: string) => `/rbac/roles/${id}`,

  // Role Permissions
  ROLE_PERMISSIONS: (roleId: string) => `/rbac/roles/${roleId}/permissions`,
  ROLE_PERMISSION_ITEM: (roleId: string, permissionId: string) =>
    `/rbac/roles/${roleId}/permissions/${permissionId}`,

  // Permissions CRUD
  PERMISSIONS: "/rbac/permissions",
  PERMISSIONS_GROUPED: "/rbac/permissions/grouped",
  PERMISSION_BY_ID: (id: string) => `/rbac/permissions/${id}`,

  // User Roles & Evaluation
  USER_ROLES: (userId: string) => `/rbac/users/${userId}/roles`,
  USER_ROLE_ITEM: (userId: string, roleId: string) =>
    `/rbac/users/${userId}/roles/${roleId}`,
  USER_PERMISSIONS: (userId: string) => `/rbac/users/${userId}/permissions`,
  CHECK_USER_PERMISSION: (userId: string) =>
    `/rbac/users/${userId}/check-permission`,
} as const;
