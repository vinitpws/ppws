export const QUERY_KEYS = {
  AUTH: {
    ME: ["auth", "me"],
    SESSIONS: ["auth", "sessions"],
  },
  ADMIN: {
    STATS: ["admin", "stats"],
    USERS: ["admin", "users"],
    AUDIT_LOGS: ["admin", "audit-logs"],
  },
  PRODUCTS: {
    ALL: ["products"],
    DETAIL: (id: string) => ["products", id],
    CATEGORIES: ["products", "categories"],
  },
  INVENTORY: {
    ALL: ["inventory"],
    WAREHOUSES: ["inventory", "warehouses"],
    ALERTS: ["inventory", "alerts"],
  },
  ORDERS: {
    ALL: ["orders"],
    DETAIL: (id: string) => ["orders", id],
  },
  FINANCE: {
    OVERVIEW: ["finance", "overview"],
    TRANSACTIONS: ["finance", "transactions"],
  },
  MARKETING: {
    CAMPAIGNS: ["marketing", "campaigns"],
  },
  SUPPORT: {
    TICKETS: ["support", "tickets"],
  },
  RBAC: {
    ROLES: (params?: any) => ["rbac", "roles", params],
    ROLE: (id: string) => ["rbac", "roles", id],
    ROLE_PERMISSIONS: (roleId: string) => ["rbac", "roles", roleId, "permissions"],
    PERMISSIONS: (params?: any) => ["rbac", "permissions", params],
    PERMISSIONS_GROUPED: ["rbac", "permissions", "grouped"],
    PERMISSION: (id: string) => ["rbac", "permissions", id],
    USER_ROLES: (userId: string) => ["rbac", "users", userId, "roles"],
    USER_PERMISSIONS: (userId: string) => ["rbac", "users", userId, "permissions"],
  },
  LOCATION: {
    COUNTRIES: (params?: any) => ["location", "countries", params],
    COUNTRY: (id: string) => ["location", "countries", id],
    STATES: (params?: any) => ["location", "states", params],
    STATE: (id: string) => ["location", "states", id],
    CITIES: (params?: any) => ["location", "cities", params],
    CITY: (id: string) => ["location", "cities", id],
    PINCODES: (params?: any) => ["location", "pincodes", params],
    PINCODE: (id: string) => ["location", "pincodes", id],
    AREAS: (params?: any) => ["location", "areas", params],
    AREA: (id: string) => ["location", "areas", id],
    AREA_BY_SLUG: (slug: string) => ["location", "areas", "slug", slug],
    SERVICE_AREAS: (params?: any) => ["location", "service-areas", params],
    SERVICE_AREA: (id: string) => ["location", "service-areas", id],
    RESOLVE_STORE: (areaId?: string) => ["location", "resolve-store", areaId],
  },
} as const;
