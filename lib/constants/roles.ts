export const SystemRole = {
  SUPER_ADMIN: "SUPER_ADMIN",
  ADMIN: "ADMIN",
  PRODUCT_MANAGER: "PRODUCT_MANAGER",
  INVENTORY_MANAGER: "INVENTORY_MANAGER",
  ORDER_MANAGER: "ORDER_MANAGER",
  FINANCE_MANAGER: "FINANCE_MANAGER",
  CUSTOMER_SUPPORT: "CUSTOMER_SUPPORT",
  MARKETING_MANAGER: "MARKETING_MANAGER",
  CUSTOMER: "CUSTOMER",
} as const;

export type SystemRoleType = (typeof SystemRole)[keyof typeof SystemRole];

/**
 * Human-readable role labels
 */
export const ROLE_LABELS: Record<SystemRoleType, string> = {
  [SystemRole.SUPER_ADMIN]: "Super Administrator",
  [SystemRole.ADMIN]: "Administrator",
  [SystemRole.PRODUCT_MANAGER]: "Product Manager",
  [SystemRole.INVENTORY_MANAGER]: "Operations Manager",
  [SystemRole.ORDER_MANAGER]: "Policy Manager",
  [SystemRole.FINANCE_MANAGER]: "Finance & Commission Manager",
  [SystemRole.CUSTOMER_SUPPORT]: "Claims & Support",
  [SystemRole.MARKETING_MANAGER]: "Sales Manager",
  [SystemRole.CUSTOMER]: "Customer",
};

/**
 * Default landing route for each role upon login
 */
export const ROLE_DEFAULT_ROUTES: Record<SystemRoleType, string> = {
  [SystemRole.SUPER_ADMIN]: "/dashboard",
  [SystemRole.ADMIN]: "/dashboard",
  [SystemRole.PRODUCT_MANAGER]: "/dashboard",
  [SystemRole.INVENTORY_MANAGER]: "/dashboard",
  [SystemRole.ORDER_MANAGER]: "/dashboard",
  [SystemRole.FINANCE_MANAGER]: "/dashboard",
  [SystemRole.CUSTOMER_SUPPORT]: "/dashboard",
  [SystemRole.MARKETING_MANAGER]: "/dashboard",
  [SystemRole.CUSTOMER]: "/unauthorized",
};

const CORE_PWC_ROUTES = [
  "/dashboard",
  "/admin",
  "/leader",
  "/commission",
  "/employee",
  "/customer",
  "/premium",
  "/claim",
  "/groups",
  "/members",
  "/profile",
];

/**
 * Route access whitelist permissions map for each role
 */
export const ROLE_ALLOWED_ROUTES: Record<SystemRoleType, string[]> = {
  [SystemRole.SUPER_ADMIN]: CORE_PWC_ROUTES,
  [SystemRole.ADMIN]: [...CORE_PWC_ROUTES, "/ppl", "/ppl-dashboard"],
  [SystemRole.PRODUCT_MANAGER]: [
    "/dashboard",
    "/admin/master/productcategory",
    "/admin/master/product",
    "/admin/master/sub-product",
    "/profile",
  ],
  [SystemRole.INVENTORY_MANAGER]: CORE_PWC_ROUTES,
  [SystemRole.ORDER_MANAGER]: [
    "/dashboard",
    "/admin/quotations",
    "/admin/bajaj-quick-quotation",
    "/admin/generali-central-quick-quotation",
    "/admin/generali-central-proposal",
    "/admin/generali-central-manual",
    "/admin/bajaj-proposal",
    "/admin/quick-quotations",
    "/admin/quotation",
    "/admin/policy",
    "/admin/new-policy",
    "/customer",
    "/profile",
  ],
  [SystemRole.FINANCE_MANAGER]: [
    "/dashboard",
    "/admin/master/commission",
    "/commission",
    "/premium",
    "/profile",
  ],
  [SystemRole.CUSTOMER_SUPPORT]: [
    "/dashboard",
    "/customer",
    "/claim",
    "/groups",
    "/members",
    "/profile",
  ],
  [SystemRole.MARKETING_MANAGER]: [
    "/dashboard",
    "/admin/quotations",
    "/admin/bajaj-quick-quotation",
    "/admin/generali-central-quick-quotation",
    "/admin/generali-central-proposal",
    "/admin/generali-central-manual",
    "/admin/bajaj-proposal",
    "/admin/quick-quotations",
    "/admin/quotation",
    "/admin/policy",
    "/admin/leader",
    "/admin/leader-master",
    "/admin/leader-expense",
    "/admin/leader-commission",
    "/admin/leader-ranking",
    "/admin/risk-manager",
    "/admin/sale_manager",
    "/leader",
    "/customer",
    "/profile",
  ],
  [SystemRole.CUSTOMER]: ["/unauthorized"],
};
