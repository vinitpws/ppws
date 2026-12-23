const normalizedEnvironment = (
  process.env.NEXT_PUBLIC_ENVIRONMENT || "production"
)
  .trim()
  .toLowerCase();

export const APP_ENV = {
  environment: normalizedEnvironment,
  isLocal: normalizedEnvironment === "local",
  apiBaseUrl:
    process.env.NEXT_PUBLIC_API_URL || "https://test.primewealthcare.in/v1",
  frontendUrl:
    process.env.NEXT_PUBLIC_APP_URL || "https://testing.primewealthcare.in",
  returnUrl:
    process.env.NEXT_PUBLIC_RETURN_URL ||
    "https://pressable-krystal-overjoyously.ngrok-free.dev/v1/fibe/payment/call_back",
  gatewayUrl:
    process.env.NEXT_PUBLIC_GATEWAY_URL ||
    "https://fgnluat.fggeneral.in/Ecom_UAT/WEBAPPLN/UI/Common/WebAggPayNew.aspx",
  bajaj: {
    userId: process.env.NEXT_PUBLIC_BAJAJ_USER_ID || "",
    password: process.env.NEXT_PUBLIC_BAJAJ_PASSWORD || "",
    paymentStatusUrl:
      process.env.NEXT_PUBLIC_BAJAJ_PAYMENT_STATUS_URL ||
      "https://htapi.preprod.bajajgeneral.com/bagicHws/health/checkpgtransstatus",
    pdfDownloadUrl:
      process.env.NEXT_PUBLIC_BAJAJ_PDF_DOWNLOAD_URL ||
      "https://htapi.preprod.bajajgeneral.com/ext/common/commoncs/BjazDownloadPDFWs/policypdfdownload",
    scrutinyStatusUrl:
      process.env.NEXT_PUBLIC_BAJAJ_SCRUTINY_STATUS_URL ||
      "https://htapi.preprod.bajajgeneral.com/bagicHws/health/getscrutinystatus",
    callbackDomain:
      process.env.NEXT_PUBLIC_BAJAJ_CALLBACK_DOMAIN ||
      "https://testing.primewealthcare.in",
  },
  googleFontsUrl:
    process.env.NEXT_PUBLIC_GOOGLE_FONTS_URL ||
    "https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700&display=swap",
} as const;

/**
 * Returns the same-origin Next.js rewrite base (`/api/v1`) in the browser whenever
 * `NEXT_PUBLIC_API_URL` points to a different origin, eliminating CORS `OPTIONS`
 * preflight requests on every API call. Uses `APP_ENV.apiBaseUrl` directly on the server.
 */
export function getEffectiveApiBaseUrl(): string {
  const configured = APP_ENV.apiBaseUrl.replace(/\/$/, "");
  if (typeof window === "undefined") {
    return configured;
  }
  if (configured.startsWith("/")) {
    return `${window.location.origin}${configured}`;
  }
  try {
    const parsed = new URL(configured);
    if (parsed.origin !== window.location.origin) {
      return `${window.location.origin}/api/v1`;
    }
    return configured;
  } catch {
    return `${window.location.origin}/api/v1`;
  }
}
