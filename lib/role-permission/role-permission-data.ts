import { apiClient } from "@/lib/api/client";
import { AUTH_ENDPOINTS } from "@/lib/api/endpoints/auth.endpoints";
import {
  listEmployeeApi,
  listLeaderapi,
  listRiskManagerApi,
  listSaleManagerApi,
} from "@/queries/leader/leader.queries";
import type { LeaderEntityStatus, LeaderRoleOption } from "@/types/leader";

/* -------------------------------------------------------------------------- */
/* Constants                                                                  */
/* -------------------------------------------------------------------------- */

export const MODULE_ACCESS_TYPES = [
  "All",
  "Branch",
  "Self",
  "Telecaller",
] as const;
export type ModuleAccessType = (typeof MODULE_ACCESS_TYPES)[number];

export const MODULE_PERMISSION_ACTIONS = [
  "Read",
  "Create",
  "Update",
  "Status",
] as const;
export type ModulePermissionAction = (typeof MODULE_PERMISSION_ACTIONS)[number];

export const MODULE_CATEGORIES = [
  "Masters",
  "Employee & HR",
  "Quote & Policy",
  "Commission & Accounts",
  "Leader & Team",
] as const;
export type ModuleCategory = (typeof MODULE_CATEGORIES)[number];

export interface AccessModuleDefinition {
  key: string;
  label: string;
  category: ModuleCategory;
}

export const ACCESS_MODULES: AccessModuleDefinition[] = [
  // Masters (12)
  { key: "branch", label: "Branch", category: "Masters" },
  { key: "company", label: "Company", category: "Masters" },
  { key: "product_category", label: "Product Category", category: "Masters" },
  { key: "product", label: "Product", category: "Masters" },
  { key: "sub_product", label: "Sub Product", category: "Masters" },
  { key: "area", label: "Area", category: "Masters" },
  { key: "agency", label: "Agency", category: "Masters" },
  { key: "commission", label: "Commission Master", category: "Masters" },
  {
    key: "endorsement_master",
    label: "Endorsement Master",
    category: "Masters",
  },
  {
    key: "cashless_hospital",
    label: "Cashless Hospital",
    category: "Masters",
  },
  { key: "billing_head", label: "Billing Head", category: "Masters" },
  { key: "disease", label: "Disease", category: "Masters" },

  // Employee & HR (4)
  { key: "employee", label: "Employee", category: "Employee & HR" },
  { key: "employee_task", label: "Employee Task", category: "Employee & HR" },
  {
    key: "leave_application",
    label: "Leave Application",
    category: "Employee & HR",
  },
  { key: "employee_loan", label: "Employee Loan", category: "Employee & HR" },

  // Quote & Policy (11)
  { key: "quote", label: "Quote", category: "Quote & Policy" },
  { key: "prospect", label: "Prospect", category: "Quote & Policy" },
  { key: "inward", label: "Inward", category: "Quote & Policy" },
  { key: "proposal", label: "Proposal", category: "Quote & Policy" },
  {
    key: "pending_proposal",
    label: "Pending Proposal",
    category: "Quote & Policy",
  },
  { key: "policy", label: "Policy", category: "Quote & Policy" },
  { key: "endorsement", label: "Endorsement", category: "Quote & Policy" },
  { key: "deposit", label: "Deposit", category: "Quote & Policy" },
  { key: "renewal", label: "Renewal", category: "Quote & Policy" },
  { key: "report", label: "Report", category: "Quote & Policy" },
  { key: "claim", label: "Claim", category: "Quote & Policy" },

  // Commission & Accounts (3)
  {
    key: "receivable_commission",
    label: "Receivable Commission",
    category: "Commission & Accounts",
  },
  {
    key: "payable_commission",
    label: "Payable Commission",
    category: "Commission & Accounts",
  },
  {
    key: "other_commission",
    label: "Other Commission",
    category: "Commission & Accounts",
  },

  // Leader & Team (11)
  { key: "ranking", label: "Ranking", category: "Leader & Team" },
  { key: "leader_master", label: "Leader Master", category: "Leader & Team" },
  { key: "leader_payment", label: "Leader Payment", category: "Leader & Team" },
  { key: "leader_expense", label: "Leader Expense", category: "Leader & Team" },
  { key: "group", label: "Group", category: "Leader & Team" },
  { key: "member", label: "Member", category: "Leader & Team" },
  {
    key: "leader_employee",
    label: "Leader Employee",
    category: "Leader & Team",
  },
  {
    key: "risk_manager_employee",
    label: "Risk Manager Employee",
    category: "Leader & Team",
  },
  { key: "leader_ranking", label: "Leader Ranking", category: "Leader & Team" },
  { key: "sales_manager", label: "Sales Manager", category: "Leader & Team" },
  {
    key: "area_sales_manager",
    label: "Area Sales Manager",
    category: "Leader & Team",
  },
];

export const ROLES_STORAGE_KEY = "pwc_custom_roles_v1";
export const PERMISSIONS_STORAGE_KEY = "pwc_user_access_permissions_v2";

/* -------------------------------------------------------------------------- */
/* Interfaces                                                                 */
/* -------------------------------------------------------------------------- */

export interface RoleRecord {
  uuid: string;
  role_name: string;
  role_code: string;
  description: string;
  status: LeaderEntityStatus;
  permissions: string[];
  created_at: string;
  updated_at?: string;
  is_system?: boolean;
}

export interface ModulePermissionEntry {
  type: ModuleAccessType | "";
  permissions: ModulePermissionAction[];
}

export type ModulePermissionsMap = Record<string, ModulePermissionEntry>;

export interface PermissionEmployeeRef {
  uuid: string;
  name: string;
  emp_code?: string;
  email?: string;
  role_name?: string;
}

export interface PermissionItem {
  uuid: string;
  role_uuid: string;
  role_name: string;
  employees: PermissionEmployeeRef[];
  module_permissions: ModulePermissionsMap;
  status: LeaderEntityStatus;
  created_at: string;
  updated_at?: string;
}

/* -------------------------------------------------------------------------- */
/* Seed Defaults                                                              */
/* -------------------------------------------------------------------------- */

const ALL_MODULE_KEYS = ACCESS_MODULES.map((m) => m.key);

export const FALLBACK_ROLES: RoleRecord[] = [
  {
    uuid: "role-admin",
    role_name: "Admin",
    role_code: "ADMIN",
    description: "Full administrative access across all modules and settings.",
    status: "ACTIVE",
    permissions: ALL_MODULE_KEYS,
    created_at: "2026-01-01",
    is_system: true,
  },
  {
    uuid: "role-leader",
    role_name: "Leader",
    role_code: "LEADER",
    description: "Team hierarchy, leader payouts, rankings, and performance view.",
    status: "ACTIVE",
    permissions: [
      "quote",
      "prospect",
      "policy",
      "renewal",
      "ranking",
      "leader_master",
      "leader_payment",
      "leader_expense",
      "leader_ranking",
    ],
    created_at: "2026-01-01",
    is_system: true,
  },
  {
    uuid: "role-risk-manager",
    role_name: "Risk Manager",
    role_code: "RISK_MANAGER",
    description: "Self-scoped quote, proposal, policy, and renewal operations.",
    status: "ACTIVE",
    permissions: ["quote", "prospect", "proposal", "policy", "renewal", "claim"],
    created_at: "2026-01-01",
    is_system: true,
  },
  {
    uuid: "role-sales-manager",
    role_name: "Sales Manager",
    role_code: "SALES_MANAGER",
    description: "Branch sales oversight, Risk Manager supervision, and quotations.",
    status: "ACTIVE",
    permissions: [
      "quote",
      "prospect",
      "proposal",
      "policy",
      "renewal",
      "risk_manager_employee",
      "sales_manager",
    ],
    created_at: "2026-01-01",
    is_system: true,
  },
  {
    uuid: "role-employee",
    role_name: "Employee",
    role_code: "EMPLOYEE",
    description: "Operational back-office policy, endorsement, and renewal workflow.",
    status: "ACTIVE",
    permissions: [
      "quote",
      "prospect",
      "inward",
      "proposal",
      "pending_proposal",
      "policy",
      "endorsement",
      "renewal",
    ],
    created_at: "2026-01-01",
    is_system: true,
  },
];

function buildAdminModulePermissions(): ModulePermissionsMap {
  const map: ModulePermissionsMap = {};
  for (const mod of ACCESS_MODULES) {
    map[mod.key] = {
      type: "All",
      permissions: [...MODULE_PERMISSION_ACTIONS],
    };
  }
  return map;
}

function buildRiskManagerModulePermissions(): ModulePermissionsMap {
  const keys = ["quote", "prospect", "proposal", "policy", "renewal", "claim"];
  const map: ModulePermissionsMap = {};
  for (const key of keys) {
    map[key] = {
      type: "Self",
      permissions: ["Read", "Create", "Update"],
    };
  }
  return map;
}

export const DEFAULT_PERMISSIONS: PermissionItem[] = [
  {
    uuid: "perm-default-admin",
    role_uuid: "role-admin",
    role_name: "Admin",
    employees: [],
    module_permissions: buildAdminModulePermissions(),
    status: "ACTIVE",
    created_at: "2026-01-01",
  },
  {
    uuid: "perm-default-rm",
    role_uuid: "role-risk-manager",
    role_name: "Risk Manager",
    employees: [],
    module_permissions: buildRiskManagerModulePermissions(),
    status: "ACTIVE",
    created_at: "2026-01-01",
  },
];

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

export function toUpperSnakeCase(value: string): string {
  return String(value ?? "")
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toUpperCase();
}

export function getTodayIsoDate(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function getModuleLabel(key: string): string {
  const found = ACCESS_MODULES.find((m) => m.key === key);
  return found?.label || toUpperSnakeCase(key).replace(/_/g, " ");
}

export function loadStoredRoles(): RoleRecord[] {
  if (typeof window === "undefined") return [...FALLBACK_ROLES];
  try {
    const raw = window.localStorage.getItem(ROLES_STORAGE_KEY);
    if (!raw) return [...FALLBACK_ROLES];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [...FALLBACK_ROLES];
    }
    return parsed as RoleRecord[];
  } catch {
    return [...FALLBACK_ROLES];
  }
}

export function saveStoredRoles(roles: RoleRecord[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ROLES_STORAGE_KEY, JSON.stringify(roles));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadStoredPermissions(): PermissionItem[] {
  if (typeof window === "undefined") return [...DEFAULT_PERMISSIONS];
  try {
    const raw = window.localStorage.getItem(PERMISSIONS_STORAGE_KEY);
    if (!raw) return [...DEFAULT_PERMISSIONS];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [...DEFAULT_PERMISSIONS];
    }
    return parsed as PermissionItem[];
  } catch {
    return [...DEFAULT_PERMISSIONS];
  }
}

export function saveStoredPermissions(list: PermissionItem[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PERMISSIONS_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Merges roles from `GET /leader/role` with locally stored/edited roles
 * without overwriting local edits (name/code/description/modules/status).
 */
export function mergeApiRolesWithStored(
  rawApiRoles: LeaderRoleOption[],
  storedRoles: RoleRecord[] = loadStoredRoles()
): RoleRecord[] {
  const result = [...storedRoles];

  for (const apiRole of rawApiRoles) {
    const apiUuid = String(apiRole.uuid || apiRole.value || "").trim();
    const apiName = String(apiRole.name || apiRole.label || "").trim();
    if (!apiName) continue;
    const apiCode = toUpperSnakeCase(apiName);

    const existing = result.find(
      (r) =>
        (apiUuid && r.uuid === apiUuid) ||
        r.role_code.toUpperCase() === apiCode ||
        r.role_name.toLowerCase() === apiName.toLowerCase()
    );

    if (!existing) {
      result.push({
        uuid: apiUuid || `role-${apiCode.toLowerCase()}`,
        role_name: apiName,
        role_code: apiCode,
        description: `${apiName} role permissions`,
        status: "ACTIVE",
        permissions: [],
        created_at: getTodayIsoDate(),
      });
    }
  }

  return result;
}

/**
 * Keeps the Role-Wide `PermissionItem` synced in `PERMISSIONS_STORAGE_KEY`
 * whenever a Role's module list is saved in RoleManagement.
 */
export function syncRoleModulesToPermissionStore(
  role: RoleRecord,
  selectedModuleKeys: string[]
): PermissionItem[] {
  const list = loadStoredPermissions();
  const existingIdx = list.findIndex(
    (p) => p.role_uuid === role.uuid && (!p.employees || p.employees.length === 0)
  );

  const selectedSet = new Set(selectedModuleKeys);
  const prevMap = existingIdx >= 0 ? list[existingIdx].module_permissions : {};
  const nextMap: ModulePermissionsMap = {};

  for (const key of selectedModuleKeys) {
    const existingEntry = prevMap[key];
    nextMap[key] =
      existingEntry &&
      (existingEntry.type || existingEntry.permissions.length > 0)
        ? {
            type: existingEntry.type || "All",
            permissions:
              existingEntry.permissions.length > 0
                ? existingEntry.permissions
                : [...MODULE_PERMISSION_ACTIONS],
          }
        : {
            type: "All",
            permissions: [...MODULE_PERMISSION_ACTIONS],
          };
  }

  // Keep keys only in selectedSet
  for (const key of Object.keys(nextMap)) {
    if (!selectedSet.has(key)) delete nextMap[key];
  }

  const now = getTodayIsoDate();
  if (existingIdx >= 0) {
    list[existingIdx] = {
      ...list[existingIdx],
      role_name: role.role_name,
      module_permissions: nextMap,
      status: role.status,
      updated_at: now,
    };
  } else if (selectedModuleKeys.length > 0) {
    list.unshift({
      uuid: `perm-${role.uuid}-${Date.now()}`,
      role_uuid: role.uuid,
      role_name: role.role_name,
      employees: [],
      module_permissions: nextMap,
      status: role.status,
      created_at: now,
      updated_at: now,
    });
  }

  saveStoredPermissions(list);
  return list;
}

/**
 * Keeps `role.permissions` synced in `ROLES_STORAGE_KEY` whenever a Role-Wide
 * rule is saved in PermissionForm.
 */
export function syncRoleWideToStoredRole(
  roleUuid: string,
  modulePermissions: ModulePermissionsMap,
  seedRoles: RoleRecord[] = loadStoredRoles()
): RoleRecord[] {
  const configuredKeys = Object.entries(modulePermissions)
    .filter(([, val]) => Boolean(val?.type) || (val?.permissions?.length ?? 0) > 0)
    .map(([key]) => key);

  const roles = [...seedRoles];
  const idx = roles.findIndex((r) => r.uuid === roleUuid);
  if (idx >= 0) {
    roles[idx] = {
      ...roles[idx],
      permissions: configuredKeys,
      updated_at: getTodayIsoDate(),
    };
    saveStoredRoles(roles);
  }
  return roles;
}

export function findRoleWidePermission(
  roleUuid: string,
  list: PermissionItem[] = loadStoredPermissions()
): PermissionItem | undefined {
  return list.find(
    (p) =>
      p.role_uuid === roleUuid &&
      (!p.employees || p.employees.length === 0)
  );
}

export function findEmployeePermission(
  roleUuid: string,
  employeeUuid: string,
  list: PermissionItem[] = loadStoredPermissions()
): PermissionItem | undefined {
  return list.find(
    (p) =>
      p.role_uuid === roleUuid &&
      Array.isArray(p.employees) &&
      p.employees.some((e) => e.uuid === employeeUuid)
  );
}

/**
 * Resolves effective permissions for a role or specific employee:
 * checks active person-wise override first, then falls back to Role-Wide default.
 */
export function resolveEffectivePermissions(
  roleUuid: string,
  employeeUuid?: string
): {
  source: "employee" | "role" | "none";
  permission: PermissionItem | null;
  module_permissions: ModulePermissionsMap;
} {
  const all = loadStoredPermissions().filter((p) => p.status === "ACTIVE");

  if (employeeUuid) {
    const empRule = findEmployeePermission(roleUuid, employeeUuid, all);
    if (empRule) {
      return {
        source: "employee",
        permission: empRule,
        module_permissions: empRule.module_permissions,
      };
    }
  }

  const roleRule = findRoleWidePermission(roleUuid, all);
  if (roleRule) {
    return {
      source: "role",
      permission: roleRule,
      module_permissions: roleRule.module_permissions,
    };
  }

  return { source: "none", permission: null, module_permissions: {} };
}

/* -------------------------------------------------------------------------- */
/* Role -> Employee Lookup                                                    */
/* -------------------------------------------------------------------------- */

function recordMatchesRole(item: any, role: RoleRecord): boolean {
  const targetName = role.role_name.toLowerCase();
  const targetCode = toUpperSnakeCase(role.role_code || role.role_name);
  const candidates: string[] = [];

  if (typeof item?.role === "string") candidates.push(item.role);
  if (typeof item?.role_type === "string") candidates.push(item.role_type);
  if (typeof item?.role_name === "string") candidates.push(item.role_name);
  if (Array.isArray(item?.roles)) {
    for (const r of item.roles) {
      if (typeof r === "string") candidates.push(r);
      else if (r && typeof r === "object") {
        if (r.uuid) candidates.push(String(r.uuid));
        if (r.name) candidates.push(String(r.name));
        if (r.role_name) candidates.push(String(r.role_name));
      }
    }
  }
  if (Array.isArray(item?.role_names)) {
    candidates.push(...item.role_names.map(String));
  }

  if (candidates.length === 0) return true;

  return candidates.some((c) => {
    const cStr = String(c).trim();
    const cSnake = toUpperSnakeCase(cStr);
    return (
      cStr === role.uuid ||
      cStr.toLowerCase() === targetName ||
      cSnake === targetCode ||
      cSnake.includes(targetCode) ||
      targetCode.includes(cSnake)
    );
  });
}

function extractUsersArray(payload: any): any[] {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.rows)) return payload.rows;
  if (Array.isArray(payload?.items)) return payload.items;
  return [];
}

/**
 * Fetches active personnel matching a selected role across employee, risk-manager,
 * sales-manager, leader, and general user endpoints.
 */
export async function fetchEmployeesByRole(
  role: RoleRecord
): Promise<PermissionEmployeeRef[]> {
  const code = toUpperSnakeCase(role.role_code || role.role_name);
  const map = new Map<string, PermissionEmployeeRef>();

  const pushRef = (
    uuid: string,
    name: string,
    emp_code?: string,
    email?: string,
    role_name?: string
  ) => {
    const cleanId = String(uuid || "").trim();
    const cleanName = String(name || "").trim();
    if (!cleanId || !cleanName || cleanName === "—") return;
    if (!map.has(cleanId)) {
      map.set(cleanId, {
        uuid: cleanId,
        name: cleanName,
        emp_code: emp_code || undefined,
        email: email || undefined,
        role_name: role_name || role.role_name,
      });
    }
  };

  const tasks: Promise<void>[] = [];

  // Primary role-scoped employee query
  tasks.push(
    listEmployeeApi({
      page: 1,
      per_page: 500,
      status: "ACTIVE",
      role: role.role_name,
    })
      .then((res) => {
        for (const item of res.items) {
          if (recordMatchesRole(item.raw || item, role)) {
            pushRef(
              item.uuid,
              item.full_name,
              item.emp_code,
              item.office_email,
              role.role_name
            );
          }
        }
      })
      .catch(() => {})
  );

  if (code.includes("RISK")) {
    tasks.push(
      listRiskManagerApi({ page: 1, per_page: 500, status: "ACTIVE" })
        .then((res) => {
          for (const item of res.items) {
            pushRef(
              item.uuid,
              item.full_name,
              item.emp_code,
              item.office_email,
              "Risk Manager"
            );
          }
        })
        .catch(() => {})
    );
  }

  if (code.includes("SALES")) {
    tasks.push(
      listSaleManagerApi({ page: 1, per_page: 500, status: "ACTIVE" })
        .then((res) => {
          for (const item of res.items) {
            pushRef(
              item.uuid,
              item.full_name,
              item.emp_code,
              item.office_email,
              "Sales Manager"
            );
          }
        })
        .catch(() => {})
    );
  }

  if (code.includes("LEADER")) {
    tasks.push(
      listLeaderapi({ page: 1, per_page: 500, status: "ACTIVE" })
        .then((res) => {
          for (const item of res.items) {
            pushRef(
              item.uuid,
              item.full_name,
              item.emp_code,
              item.office_email,
              "Leader"
            );
          }
        })
        .catch(() => {})
    );
  }

  // Fallback general users endpoint
  tasks.push(
    apiClient
      .get<any>(AUTH_ENDPOINTS.USERS, {
        params: { page: 1, per_page: 250, status: "ACTIVE" },
      })
      .then((res) => {
        if (!res.success) return;
        for (const u of extractUsersArray(res.data)) {
          if (!recordMatchesRole(u, role)) continue;
          const uuid = String(u?.uuid || u?.id || "").trim();
          const name =
            [u?.first_name, u?.middle_name, u?.last_name]
              .filter((x) => typeof x === "string" && x.trim())
              .join(" ") || String(u?.name || u?.full_name || "").trim();
          pushRef(uuid, name, u?.emp_code, u?.office_email || u?.email);
        }
      })
      .catch(() => {})
  );

  await Promise.all(tasks);
  return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
}
