import { UserProfile } from "@/types/auth";
import { SystemRole, SystemRoleType } from "@/lib/constants/roles";
import {
  COOKIE_KEYS,
  getClientCookie,
  setClientCookie,
  clearAllAuthCookies,
} from "./cookies";

const STORAGE_KEYS = {
  TOKEN: "pws_access_token",
  REFRESH_TOKEN: "pws_refresh_token",
  USER: "pws_user_profile",
  SAVED_CREDENTIALS: "pws_saved_credentials",
} as const;

export interface SavedLoginCredentials {
  email: string;
  password: string;
}

function resolveSystemRole(rawUser: any): SystemRoleType {
  const candidate =
    rawUser?.role ||
    (Array.isArray(rawUser?.user_roles) && rawUser.user_roles[0]) ||
    (Array.isArray(rawUser?.roles) && rawUser.roles[0]) ||
    rawUser?.designation;

  if (typeof candidate === "string") {
    const upper = candidate.trim().toUpperCase().replace(/\s+/g, "_");
    if (upper in SystemRole) {
      return upper as SystemRoleType;
    }
  }
  return SystemRole.ADMIN;
}

export function normalizeUserProfile(rawUser: any): UserProfile {
  if (!rawUser || typeof rawUser === "string") {
    return {
      id: typeof rawUser === "string" ? rawUser : "",
      uuid: typeof rawUser === "string" ? rawUser : "",
      email: "",
      role: SystemRole.ADMIN,
    };
  }

  const role = resolveSystemRole(rawUser);
  const profile = rawUser.profile || {};

  const id = rawUser.uuid || rawUser.id || "";
  const email =
    rawUser.office_email ||
    rawUser.initial_email ||
    rawUser.email ||
    "";
  const phone =
    rawUser.office_mobile ||
    rawUser.initial_mobile ||
    rawUser.phone ||
    "";

  const firstName =
    profile.firstName || rawUser.firstName || rawUser.first_name || "";
  const middleName =
    profile.middleName || rawUser.middleName || rawUser.middle_name || "";
  const lastName =
    profile.lastName || rawUser.lastName || rawUser.last_name || "";

  const fullName = [firstName, lastName].filter(Boolean).join(" ").trim();
  const displayName =
    profile.displayName ||
    rawUser.displayName ||
    rawUser.display_name ||
    fullName ||
    rawUser.admin_user ||
    email ||
    "User";

  const avatarUrl =
    rawUser.profile_picture_url ||
    profile.avatarUrl ||
    rawUser.avatarUrl ||
    rawUser.avatar_url ||
    undefined;

  const dateOfBirth = profile.dateOfBirth || rawUser.date_of_birth || undefined;
  const gender = profile.gender || rawUser.gender || undefined;

  const rawRoles: string[] = Array.isArray(rawUser.user_roles) && rawUser.user_roles.length > 0
    ? rawUser.user_roles
    : Array.isArray(rawUser.roles) && rawUser.roles.length > 0
      ? rawUser.roles
      : [role];

  return {
    ...rawUser,
    id,
    uuid: id,
    email,
    phone,
    role,
    roles: rawRoles.map((r) => {
      const upper = String(r).trim().toUpperCase().replace(/\s+/g, "_");
      return upper in SystemRole ? (upper as SystemRoleType) : role;
    }),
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
      dateOfBirth,
      gender,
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
    date_of_birth: dateOfBirth,
    gender,
  };
}

export function saveAuthTokens(
  accessToken: string,
  refreshToken: string
): void {
  setClientCookie(COOKIE_KEYS.ACCESS_TOKEN, accessToken, 7);
  setClientCookie(COOKIE_KEYS.REFRESH_TOKEN, refreshToken, 30);

  if (typeof window !== "undefined") {
    localStorage.setItem(STORAGE_KEYS.TOKEN, accessToken);
    localStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, refreshToken);
  }
}

function buildCookieUserSummary(user: UserProfile) {
  return {
    id: user.id,
    uuid: user.uuid,
    email: user.email,
    role: user.role,
    display_name: user.display_name,
    first_name: user.first_name,
    last_name: user.last_name,
    avatar_url: user.avatar_url,
  };
}

export function saveSession(
  accessToken: string,
  refreshToken: string,
  user: UserProfile | any
): void {
  const normalizedUser = normalizeUserProfile(user);

  saveAuthTokens(accessToken, refreshToken);
  setClientCookie(COOKIE_KEYS.ROLE, normalizedUser.role, 7);
  setClientCookie(
    COOKIE_KEYS.USER,
    JSON.stringify(buildCookieUserSummary(normalizedUser)),
    7
  );

  if (typeof window !== "undefined") {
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

/**
 * Persist email and password in localStorage so the login form can autofill them on return.
 */
export function saveLoginCredentials(email: string, password: string): void {
  if (typeof window === "undefined") return;
  try {
    const payload: SavedLoginCredentials = { email, password };
    localStorage.setItem(STORAGE_KEYS.SAVED_CREDENTIALS, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

/**
 * Retrieve previously saved login credentials from localStorage.
 */
export function getSavedLoginCredentials(): SavedLoginCredentials | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SAVED_CREDENTIALS);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedLoginCredentials>;
    if (typeof parsed?.email === "string" && typeof parsed?.password === "string") {
      return { email: parsed.email, password: parsed.password };
    }
    return null;
  } catch {
    return null;
  }
}
