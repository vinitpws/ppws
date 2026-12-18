export type DeviceType = "DESKTOP" | "MOBILE" | "TABLET";

export interface DeviceInfo {
  deviceName: string;
  deviceType: DeviceType;
  browser: string;
  os: string;
}

/**
 * Automatically inspects browser client environment to detect
 * device name and device type (DESKTOP, MOBILE, TABLET) for auth login
 */
export function getDeviceInfo(): DeviceInfo {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return {
      deviceName: "Web Client",
      deviceType: "DESKTOP",
      browser: "Unknown",
      os: "Unknown",
    };
  }

  const ua = navigator.userAgent;
  let deviceType: DeviceType = "DESKTOP";

  // Check Tablet first
  if (/(tablet|ipad|playbook|silk)|(android(?!.*mobi))/i.test(ua)) {
    deviceType = "TABLET";
  } else if (
    /Mobile|Android|iP(hone|od)|IEMobile|BlackBerry|Kindle|Silk-Accelerated|(hpw|web)OS|Opera M(obi|ini)/i.test(
      ua
    )
  ) {
    deviceType = "MOBILE";
  }

  // Detect OS
  let os = "Desktop";
  if (/Win/i.test(ua)) os = "Windows";
  else if (/Mac/i.test(ua) && !/iPhone|iPad/i.test(ua)) os = "macOS";
  else if (/Linux/i.test(ua) && !/Android/i.test(ua)) os = "Linux";
  else if (/Android/i.test(ua)) os = "Android";
  else if (/iPhone|iPad|iPod/i.test(ua)) os = "iOS";

  // Detect Browser
  let browser = "Browser";
  if (/Edg/i.test(ua)) browser = "Edge";
  else if (/Chrome/i.test(ua) && !/Chromium|Edg/i.test(ua)) browser = "Chrome";
  else if (/Safari/i.test(ua) && !/Chrome/i.test(ua)) browser = "Safari";
  else if (/Firefox/i.test(ua)) browser = "Firefox";

  const deviceName = `${browser} on ${os}`;

  return {
    deviceName,
    deviceType,
    browser,
    os,
  };
}
