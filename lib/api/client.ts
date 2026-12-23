import { ApiResponse } from "./types";
import { AUTH_ENDPOINTS } from "./endpoints/auth.endpoints";
import { APP_ENV, getEffectiveApiBaseUrl } from "@/lib/config/env";
import {
  getStoredToken,
  getStoredRefreshToken,
  saveSession,
  clearSession,
  getStoredUser,
} from "@/lib/auth/session";
import { ERROR_MESSAGES } from "@/lib/constants/messages.constants";

const API_BASE_URL = APP_ENV.apiBaseUrl;

interface RequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined>;
  skipAuth?: boolean;
}

let isRefreshing = false;
let refreshSubscribers: ((token: string) => void)[] = [];

function subscribeTokenRefresh(cb: (token: string) => void) {
  refreshSubscribers.push(cb);
}

function onRefreshed(token: string) {
  refreshSubscribers.forEach((cb) => cb(token));
  refreshSubscribers = [];
}

/**
 * Universal Fetch API Client for direct Node.js Backend communication
 */
class ApiClient {
  private fallbackBaseUrl: string;

  constructor(baseUrl: string) {
    this.fallbackBaseUrl = baseUrl.replace(/\/$/, "");
  }

  private getBaseUrl(): string {
    return getEffectiveApiBaseUrl() || this.fallbackBaseUrl;
  }

  private buildUrl(
    endpoint: string,
    params?: Record<string, string | number | boolean | undefined>
  ): string {
    const cleanEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
    const url = new URL(`${this.getBaseUrl()}${cleanEndpoint}`);

    if (params) {
      Object.entries(params).forEach(([key, val]) => {
        if (val !== undefined && val !== null) {
          url.searchParams.append(key, String(val));
        }
      });
    }

    return url.toString();
  }

  private async refreshAccessToken(): Promise<string | null> {
    const refreshToken = getStoredRefreshToken();
    if (!refreshToken) {
      clearSession();
      return null;
    }

    try {
      const res = await fetch(`${this.getBaseUrl()}${AUTH_ENDPOINTS.REFRESH_TOKEN}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ refresh_token: refreshToken, refreshToken }),
      });

      const json = await res.json();
      const isOk =
        res.ok &&
        (json?.success === true || json?.status === "success");
      const newAccessToken =
        json?.data?.access_token || json?.data?.accessToken;
      const newRefreshToken =
        json?.data?.refresh_token || json?.data?.refreshToken || refreshToken;

      if (isOk && newAccessToken) {
        const currentUser = getStoredUser();
        if (currentUser) {
          saveSession(newAccessToken, newRefreshToken, currentUser);
        }
        return newAccessToken;
      } else {
        clearSession();
        return null;
      }
    } catch {
      clearSession();
      return null;
    }
  }

  public async request<T = any>(
    endpoint: string,
    options: RequestOptions = {}
  ): Promise<ApiResponse<T>> {
    const { params, skipAuth = false, headers = {}, ...rest } = options;
    const url = this.buildUrl(endpoint, params);

    const token = getStoredToken();
    const isFormData =
      typeof FormData !== "undefined" && rest.body instanceof FormData;
    const defaultHeaders: Record<string, string> = {
      Accept: "application/json",
    };

    if (!isFormData) {
      defaultHeaders["Content-Type"] = "application/json";
    }

    if (token && !skipAuth) {
      defaultHeaders["Authorization"] = `Bearer ${token}`;
    }

    const mergedHeaders = {
      ...defaultHeaders,
      ...(headers as Record<string, string>),
    };

    if (isFormData) {
      delete mergedHeaders["Content-Type"];
    }

    try {
      let response = await fetch(url, {
        ...rest,
        headers: mergedHeaders,
      });

      // Handle 401 Token Expiry & Automatic Refresh
      if (response.status === 401 && !skipAuth) {
        if (!isRefreshing) {
          isRefreshing = true;
          const newToken = await this.refreshAccessToken();
          isRefreshing = false;

          if (newToken) {
            onRefreshed(newToken);
            mergedHeaders["Authorization"] = `Bearer ${newToken}`;
            response = await fetch(url, { ...rest, headers: mergedHeaders });
          } else {
            if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
              window.location.href = `/login?redirect=${encodeURIComponent(
                window.location.pathname
              )}`;
            }
          }
        } else {
          // Wait for token refresh to complete
          const retryPromise = new Promise<ApiResponse<T>>((resolve) => {
            subscribeTokenRefresh(async (newToken) => {
              mergedHeaders["Authorization"] = `Bearer ${newToken}`;
              const retryRes = await fetch(url, { ...rest, headers: mergedHeaders });
              const json = await retryRes.json();
              resolve(json);
            });
          });
          return retryPromise;
        }
      }

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        let errorMessage: string = ERROR_MESSAGES.API.SERVER_ERROR;

        if (typeof data?.error === "object" && data?.error !== null) {
          if (Array.isArray(data.error.details) && data.error.details.length > 0) {
            errorMessage = data.error.details[0]?.message || data.error.message || errorMessage;
          } else if (data.error.message) {
            errorMessage = data.error.message;
          }
        } else if (typeof data?.error === "string") {
          errorMessage = data.error;
        } else if (typeof data?.message === "string") {
          errorMessage = data.message;
        }

        return {
          success: false,
          message: errorMessage,
          error: data?.error,
          errors: data?.errors,
          statusCode: response.status,
        };
      }

      return {
        ...data,
        success:
          typeof data?.success === "boolean"
            ? data.success
            : data?.status !== "error" && data?.status !== "fail",
        statusCode: response.status,
      } as ApiResponse<T>;
    } catch (err: any) {
      return {
        success: false,
        message: err?.message || ERROR_MESSAGES.API.NETWORK_ERROR,
        statusCode: 0,
      };
    }
  }

  public get<T = any>(endpoint: string, options?: RequestOptions) {
    return this.request<T>(endpoint, { ...options, method: "GET" });
  }

  public post<T = any>(endpoint: string, body?: any, options?: RequestOptions) {
    return this.request<T>(endpoint, {
      ...options,
      method: "POST",
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  public put<T = any>(endpoint: string, body?: any, options?: RequestOptions) {
    return this.request<T>(endpoint, {
      ...options,
      method: "PUT",
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  public patch<T = any>(endpoint: string, body?: any, options?: RequestOptions) {
    return this.request<T>(endpoint, {
      ...options,
      method: "PATCH",
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  public delete<T = any>(endpoint: string, options?: RequestOptions) {
    return this.request<T>(endpoint, { ...options, method: "DELETE" });
  }

  public upload<T = any>(
    endpoint: string,
    formData: FormData,
    options?: RequestOptions
  ) {
    return this.request<T>(endpoint, {
      ...options,
      method: "POST",
      body: formData,
    });
  }
}

export const apiClient = new ApiClient(API_BASE_URL);
