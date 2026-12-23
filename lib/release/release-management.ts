import { DEFAULT_APK_FILENAME } from "./apk-api";

export const STORAGE_KEY = "pwc_app_release_details";
export const STATIC_IOS_URL = "https://testflight.apple.com/join/4SbEKcdb";

export interface AppReleaseDetails {
  uuid: string;
  app_link_url: string;
  app_link_uuid: string;
  ios_link_url: string;
  apk_url: string;
  ios_url: string;
  version_name: string;
  version_code: string;
  release_notes: string;
  file_size: number;
  updated_at: string;
}

function getDefaultApkUrl(): string {
  if (typeof window !== "undefined") {
    return `${window.location.origin}/apk/${DEFAULT_APK_FILENAME}`;
  }
  return `/apk/${DEFAULT_APK_FILENAME}`;
}

export function normalizeReleaseData(
  raw?: Partial<AppReleaseDetails> | null
): AppReleaseDetails {
  const defaultApk = getDefaultApkUrl();
  const resolvedApk = String(
    raw?.apk_url || raw?.app_link_url || defaultApk
  ).trim();
  const resolvedIos = String(
    raw?.ios_url || raw?.ios_link_url || STATIC_IOS_URL
  ).trim();

  return {
    uuid: String(raw?.uuid || "pwc-release-default"),
    app_link_url: resolvedApk,
    app_link_uuid: String(raw?.app_link_uuid || ""),
    ios_link_url: resolvedIos,
    apk_url: resolvedApk,
    ios_url: resolvedIos,
    version_name: String(raw?.version_name || "1.0.0"),
    version_code: String(raw?.version_code || "1"),
    release_notes: String(
      raw?.release_notes ||
        "Latest Prime Wealth Care Android & iOS companion build with policy management, quick quotes, and instant KYC sync."
    ),
    file_size: Number(raw?.file_size || 0),
    updated_at: String(raw?.updated_at || new Date().toISOString()),
  };
}

export function getAppReleaseDetails(): AppReleaseDetails {
  if (typeof window === "undefined") {
    return normalizeReleaseData(null);
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return normalizeReleaseData(null);
    return normalizeReleaseData(JSON.parse(raw) as Partial<AppReleaseDetails>);
  } catch {
    return normalizeReleaseData(null);
  }
}

export function saveAppReleaseDetails(
  patch: Partial<AppReleaseDetails>
): AppReleaseDetails {
  const current = getAppReleaseDetails();
  const next = normalizeReleaseData({
    ...current,
    ...patch,
    updated_at: new Date().toISOString(),
  });
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

export const getAppRelease = getAppReleaseDetails;
export const createAppRelease = saveAppReleaseDetails;
export const updateAppRelease = saveAppReleaseDetails;
