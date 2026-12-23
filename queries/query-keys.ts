export const QUERY_KEYS = {
  AUTH: {
    ME: ["auth", "me"],
    SESSIONS: ["auth", "sessions"],
  },
  MASTER: {
    BRANCHES: ["branches"] as const,
    BRANCH_LIST: (params?: Record<string, any>) => ["branches", "list", params],
    BRANCH_DETAIL: (id: string) => ["branches", "detail", id],
    COMPANIES: ["companies"] as const,
    COMPANY_LIST: (params?: Record<string, any>) => ["companies", "list", params],
    COMPANY_DETAIL: (id: string) => ["companies", "detail", id],
    AGENCIES: ["agencies"] as const,
    AGENCY_LIST: (params?: Record<string, any>) => ["agencies", "list", params],
    AGENCY_DETAIL: (id: string) => ["agencies", "detail", id],
    PRODUCT_CATEGORIES: ["productCategories"] as const,
    PRODUCT_CATEGORY_LIST: (params?: Record<string, any>) => [
      "productCategories",
      "list",
      params,
    ],
    PRODUCT_CATEGORY_DETAIL: (id: string) => [
      "productCategories",
      "detail",
      id,
    ],
    PRODUCTS: ["products"] as const,
    PRODUCT_LIST: (params?: Record<string, any>) => ["products", "list", params],
    PRODUCT_DETAIL: (id: string) => ["products", "detail", id],
    SUB_PRODUCTS: ["subProducts"] as const,
    SUB_PRODUCTS_ALT: ["subproducts"] as const,
    SUB_PRODUCT_LIST: (params?: Record<string, any>) => [
      "subProducts",
      "list",
      params,
    ],
    SUB_PRODUCT_DETAIL: (id: string) => ["subProducts", "detail", id],
  },
  QUOTATION: {
    ALL: ["quotations"] as const,
    DASHBOARD: (params?: Record<string, any>) => [
      "quotations",
      "dashboard",
      params,
    ],
    COUNTS: (userUuid?: string) => ["quotations", "counts", userUuid || "all"],
    DETAIL: (id: string) => ["quotations", "detail", id],
    RIDERS: ["quotation", "riders"],
  },
  POLICY: {
    ALL: ["policy"] as const,
    LIST: (params?: Record<string, any>) => ["policy", "list", params],
    DASHBOARD: (params?: Record<string, any>) => ["policy", "dashboard", params],
    COUNTS: (params?: Record<string, any>) => ["policy", "counts", params],
    RENEW_DASHBOARD: ["policy", "renew-dashboard"],
    GROUPS: ["policy", "groups"],
  },
  COMMISSION: {
    ALL: ["commission"] as const,
    LIST: (params?: Record<string, any>) => ["commission", "list", params] as const,
    DETAIL: (id: string) => ["commission", "detail", id] as const,
    RECEIVABLE: ["commission", "receivable"] as const,
    RECOVERY_ALL: ["commission", "recovery"] as const,
    RECOVERY_LIST: (params?: Record<string, any>) =>
      ["commission", "recovery", "list", params] as const,
    RECOVERY_DETAIL: (id: string) =>
      ["commission", "recovery", "detail", id] as const,
    EMPLOYEES: (employeeType: string) =>
      ["commission", "recovery", "employees", employeeType] as const,
  },
  LEADER: {
    ALL: ["leader"] as const,
    LIST: (params?: Record<string, any>) => ["leader", "list", params] as const,
    DETAIL: (id: string) => ["leader", "detail", id] as const,
    ROLES: ["leader", "roles"] as const,
    GLOBAL_DROPDOWN: (role?: string) =>
      ["leader", "global-dropdown", role || "ALL"] as const,
    RISK_MANAGERS: ["leader", "risk-managers"] as const,
    RISK_MANAGERS_LIST: (params?: Record<string, any>) =>
      ["leader", "risk-managers", "list", params] as const,
    RISK_MANAGER_DETAIL: (id: string) =>
      ["leader", "risk-managers", "detail", id] as const,
    SALES_MANAGERS: ["leader", "sales-managers"] as const,
    SALES_MANAGERS_LIST: (params?: Record<string, any>) =>
      ["leader", "sales-managers", "list", params] as const,
    SALES_MANAGER_DETAIL: (id: string) =>
      ["leader", "sales-managers", "detail", id] as const,
    RM_UNDER_SM: (smUuid: string) =>
      ["leader", "sales-managers", "risk-managers", smUuid] as const,
    REPORTING_HEADS: ["leader", "reporting-heads"] as const,
    STATES: ["states"] as const,
    CITIES: (stateId: string | number) => ["cities", String(stateId)] as const,
  },
  EMPLOYEE: {
    ALL: ["employees"] as const,
    LIST: (params?: Record<string, any>) =>
      ["employees", "list", params] as const,
    DETAIL: (id: string) => ["employees", "detail", id] as const,
  },
  PPL: {
    LIST: (params?: Record<string, any>) => ["ppl", "list", params],
    COUNT: (userUuid?: string, fromDate?: string, toDate?: string) =>
      ["ppl-count", userUuid, fromDate, toDate] as const,
    COUNTS: (params?: Record<string, any>) => ["ppl", "counts", params],
    DETAIL: (id: string) => ["ppl", "detail", id],
    USERS: (search?: string) => ["ppl", "users", search],
  },
} as const;
