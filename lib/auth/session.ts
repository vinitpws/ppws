import { UserProfile } from "@/types/auth";
import { SystemRole, SystemRoleType } from "@/lib/constants/roles";
import {
  COOKIE_KEYS,
  getClientCookie,
  setClientCookie,
  clearAllAuthCookies,
} from "./cookies";

const STORAGE_KEYS = {
  TOKEN: "pwc_access_token",
  REFRESH_TOKEN: "pwc_refresh_token",
  USER: "pwc_user_profile",
} as const;

const VALID_ROLES = new Set<string>(Object.values(SystemRole));

function resolveRole(rawRole: unknown): SystemRoleType {
  if (typeof rawRole === "string") {
    const upper = rawRole.trim().toUpperCase().replace(/\s+/g, "_");
    if (VALID_ROLES.has(upper)) {
      return upper as SystemRoleType;
    }
  }
  return SystemRole.ADMIN;
}

export function normalizeUserProfile(rawUser: any): UserProfile {
  if (!rawUser) {
    return {
      id: "",
      email: "",
      role: SystemRole.ADMIN,
    };
  }

  if (typeof rawUser === "string") {
    return {
      id: rawUser,
      uuid: rawUser,
      email: "",
      role: SystemRole.ADMIN,
    };
  }

  const rawRolesList: string[] = Array.isArray(rawUser.user_roles)
    ? rawUser.user_roles
    : Array.isArray(rawUser.roles)
      ? rawUser.roles
      : [];

  const primaryRoleSource =
    rawRolesList[0] || rawUser.role || rawUser.designation;
  const role = resolveRole(primaryRoleSource);
  const roles: SystemRoleType[] =
    rawRolesList.length > 0 ? rawRolesList.map(resolveRole) : [role];

  const profile = rawUser.profile || {};
  const firstName =
    profile.firstName || rawUser.firstName || rawUser.first_name || "";
  const middleName =
    profile.middleName || rawUser.middleName || rawUser.middle_name || null;
  const lastName =
    profile.lastName || rawUser.lastName || rawUser.last_name || "";

  const email =
    rawUser.email || rawUser.office_email || rawUser.initial_email || "";
  const phone =
    rawUser.phone || rawUser.office_mobile || rawUser.initial_mobile || "";

  const displayName =
    profile.displayName ||
    rawUser.displayName ||
    rawUser.display_name ||
    [firstName, lastName].filter(Boolean).join(" ").trim() ||
    rawUser.admin_user ||
    email ||
    "User";

  const avatarUrl =
    profile.avatarUrl ||
    rawUser.avatarUrl ||
    rawUser.avatar_url ||
    rawUser.profile_picture_url;

  const id = rawUser.id || rawUser.uuid || "";

  return {
    ...rawUser,
    id,
    uuid: rawUser.uuid || id,
    email,
    phone,
    role,
    roles,
    user_roles: rawRolesList.length > 0 ? rawRolesList : [role],
    permissions: Array.isArray(rawUser.permissions) ? rawUser.permissions : [],
    status: rawUser.status || "ACTIVE",
    verification: rawUser.verification,
    profile: {
      ...profile,
      firstName,
      middleName,
      lastName,
      displayName,
      avatarUrl,
      dateOfBirth: profile.dateOfBirth || rawUser.date_of_birth,
      gender: profile.gender || rawUser.gender,
    },
    first_name: firstName,
    firstName,
    middle_name: middleName,
    last_name: lastName,
    lastName,
    display_name: displayName,
    displayName,
    avatar_url: avatarUrl,
    avatarUrl,
    profile_picture_url: rawUser.profile_picture_url || avatarUrl,
  };
}

function buildCookieUserSummary(user: UserProfile) {
  return {
    id: user.id,
    uuid: user.uuid,
    email: user.email,
    phone: user.phone,
    role: user.role,
    roles: user.roles,
    first_name: user.first_name,
    last_name: user.last_name,
    display_name: user.display_name,
    avatar_url: user.avatar_url,
    emp_code: user.emp_code,
    designation: user.designation,
    department: user.department,
    user_branches: user.user_branches,
  };
}

export function saveSession(
  accessToken: string,
  refreshToken: string,
  user: UserProfile | any
): void {
  const normalizedUser = normalizeUserProfile(user);

  setClientCookie(COOKIE_KEYS.ACCESS_TOKEN, accessToken, 7);
  setClientCookie(COOKIE_KEYS.REFRESH_TOKEN, refreshToken, 30);
  setClientCookie(COOKIE_KEYS.ROLE, normalizedUser.role, 7);
  setClientCookie(
    COOKIE_KEYS.USER,
    JSON.stringify(buildCookieUserSummary(normalizedUser)),
    7
  );

  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_KEYS.TOKEN, accessToken);
    localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, refreshToken);
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(normalizedUser));
  }
}

export function updateStoredUser(user: UserProfile | any): UserProfile {
  const normalizedUser = normalizeUserProfile(user);
  setClientCookie(COOKIE_KEYS.ROLE, normalizedUser.role, 7);
  setClientCookie(
    COOKIE_KEYS.USER,
    JSON.stringify(buildCookieUserSummary(normalizedUser)),
    7
  );
  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(normalizedUser));
  }
  return normalizedUser;
}

export function clearSession(): void {
  clearAllAuthCookies();
  if (typeof window !== "undefined") {
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
    localStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER);
  }
}

export function getStoredToken(): string | null {
  if (typeof window !== "undefined") {
    const local = localStorage.getItem(STORAGE_KEYS.TOKEN);
    if (local) return local;
  }
  return getClientCookie(COOKIE_KEYS.ACCESS_TOKEN);
}

export function getStoredRefreshToken(): string | null {
  if (typeof window !== "undefined") {
    const local = localStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
    if (local) return local;
  }
  return getClientCookie(COOKIE_KEYS.REFRESH_TOKEN);
}

export function getStoredUser(): UserProfile | null {
  try {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem(STORAGE_KEYS.USER);
      if (stored) return normalizeUserProfile(JSON.parse(stored));
    }
    const cookieUser = getClientCookie(COOKIE_KEYS.USER);
    if (cookieUser) return normalizeUserProfile(JSON.parse(cookieUser));
  } catch {
    return null;
  }
  return null;
}
