import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSetAtom } from "jotai";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { apiClient } from "@/lib/api/client";
import { AUTH_ENDPOINTS } from "@/lib/api/endpoints/auth.endpoints";
import { QUERY_KEYS } from "@/queries/query-keys";
import { authAtom } from "@/stores/auth-atom";
import { saveSession, clearSession, normalizeUserProfile, updateStoredUser, getStoredUser } from "@/lib/auth/session";
import { ROLE_DEFAULT_ROUTES } from "@/lib/constants/roles";
import { ERROR_MESSAGES, SUCCESS_MESSAGES } from "@/lib/constants/messages.constants";
import {
  LoginPayload,
  AuthResponseData,
  UserProfile,
  UserSession,
  UpdateProfilePayload,
  ChangePasswordPayload,
  ForgotPasswordPayload,
  ResetPasswordPayload,
} from "@/types/auth";
import { ApiResponse } from "@/lib/api/types";
import { UPLOAD_ENDPOINTS } from "@/lib/api/endpoints/app.endpoints";

/**
 * Hook to retrieve current user profile GET /user/me
 */
export function useCurrentUserQuery() {
  const setAuth = useSetAtom(authAtom);

  return useQuery({
    queryKey: QUERY_KEYS.AUTH.ME,
    queryFn: async () => {
      const res = await apiClient.get<UserProfile>(AUTH_ENDPOINTS.GETME);
      if (!res.success || !res.data) {
        throw new Error(res.message || "Failed to fetch user");
      }
      const normalized = normalizeUserProfile(res.data);
      updateStoredUser(normalized);
      setAuth((prev) => ({
        ...prev,
        user: normalized,
        role: normalized.role || prev.role,
        isAuthenticated: true,
      }));
      return normalized;
    },
    staleTime: 30 * 1000,
  });
}

/**
 * Hook to list active device sessions GET /api/v1/auth/sessions
 */
export function useUserSessionsQuery() {
  return useQuery({
    queryKey: QUERY_KEYS.AUTH.SESSIONS,
    queryFn: async () => {
      const res = await apiClient.get<any>(AUTH_ENDPOINTS.SESSIONS);
      if (res.success && res.data) {
        if (Array.isArray(res.data)) {
          return res.data as UserSession[];
        }
        if (Array.isArray(res.data.sessions)) {
          return res.data.sessions as UserSession[];
        }
        if (Array.isArray(res.data.activeSessions)) {
          return res.data.activeSessions as UserSession[];
        }
      }
      return null;
    },
  });
}

/**
 * Hook to revoke an active session DELETE /api/v1/auth/sessions/:id
 */
export function useRevokeSessionMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (sessionId: string) => {
      const res = await apiClient.delete(AUTH_ENDPOINTS.REVOKE_SESSION(sessionId));
      if (!res.success) {
        throw new Error(res.message || "Failed to revoke session");
      }
      return res;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.AUTH.SESSIONS });
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.AUTH.ME });
      toast.success(SUCCESS_MESSAGES.AUTH.SESSION_REVOKED);
    },
    onError: (err: any) => {
      toast.error(err.message || "Could not revoke session");
    },
  });
}

/**
 * Hook for profile updates PUT /api/v1/auth/profile
 */
export function useUpdateProfileMutation() {
  const queryClient = useQueryClient();
  const setAuth = useSetAtom(authAtom);

  return useMutation({
    mutationFn: async (payload: UpdateProfilePayload) => {
      const res = await apiClient.put<UserProfile>(
        AUTH_ENDPOINTS.UPDATE_PROFILE,
        payload
      );
      if (!res.success || !res.data) {
        throw new Error(res.message || "Failed to update profile");
      }
      return res.data;
    },
    onSuccess: (updated) => {
      const normalized = normalizeUserProfile(updated);
      updateStoredUser(normalized);
      setAuth((prev) => ({
        ...prev,
        user: normalized,
        role: normalized.role || prev.role,
      }));
      queryClient.setQueryData(QUERY_KEYS.AUTH.ME, normalized);
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.AUTH.ME });
      toast.success(SUCCESS_MESSAGES.OPERATION.SAVED);
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to update profile");
    },
  });
}

/**
 * Hook for password change POST /api/v1/auth/change-password
 */
export function useChangePasswordMutation() {
  return useMutation({
    mutationFn: async (payload: ChangePasswordPayload) => {
      const res = await apiClient.post(AUTH_ENDPOINTS.CHANGE_PASSWORD, payload);
      if (!res.success) {
        throw new Error(res.message || "Failed to update password");
      }
      return res;
    },
    onSuccess: () => {
      toast.success(SUCCESS_MESSAGES.AUTH.PASSWORD_CHANGED);
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to update password");
    },
  });
}

/**
 * Hook for avatar upload via POST /api/v1/upload/image with folder=avatar and file
 */
export function useUploadAvatarMutation() {
  const queryClient = useQueryClient();
  const setAuth = useSetAtom(authAtom);

  return useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("folder", "avatar");
      formData.append("file", file);

      const res = await apiClient.upload<{
        url?: string;
        secure_url?: string;
        imageUrl?: string;
        avatar_url?: string;
        path?: string;
        public_id?: string;
      } | string>(UPLOAD_ENDPOINTS.IMAGE, formData);

      if (!res.success || !res.data) {
        throw new Error(res.message || "Failed to upload image");
      }

      let imageUrl = "";
      if (typeof res.data === "string") {
        imageUrl = res.data;
      } else if (typeof res.data === "object") {
        imageUrl =
          res.data.url ||
          res.data.secure_url ||
          res.data.imageUrl ||
          res.data.avatar_url ||
          res.data.path ||
          "";
      }

      if (!imageUrl) {
        throw new Error("No image URL returned by the server");
      }

      // Update backend user profile with the new avatar_url
      const updateRes = await apiClient.put<UserProfile>(
        AUTH_ENDPOINTS.UPDATE_PROFILE,
        {
          avatar_url: imageUrl,
        }
      );

      let finalUser: UserProfile;
      if (updateRes.success && updateRes.data) {
        finalUser = normalizeUserProfile(updateRes.data);
      } else {
        const currentUser = getStoredUser();
        finalUser = normalizeUserProfile({
          ...currentUser,
          avatar_url: imageUrl,
          avatarUrl: imageUrl,
        });
      }

      updateStoredUser(finalUser);
      setAuth((prev) => ({
        ...prev,
        user: finalUser,
        role: finalUser.role || prev.role,
      }));
      queryClient.setQueryData(QUERY_KEYS.AUTH.ME, finalUser);
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.AUTH.ME });

      return { imageUrl, user: finalUser };
    },
    onSuccess: () => {
      toast.success("Profile photo updated successfully!");
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to upload profile photo");
    },
  });
}
export function useLoginMutation() {
  const queryClient = useQueryClient();
  const setAuth = useSetAtom(authAtom);
  const router = useRouter();

  return useMutation({
    mutationFn: async (payload: LoginPayload) => {
      const res = await apiClient.post<AuthResponseData>(
        AUTH_ENDPOINTS.LOGIN,
        payload,
        { skipAuth: true }
      );
      if (!res.success || !res.data) {
        throw new Error(res.message || ERROR_MESSAGES.AUTH.INVALID_CREDENTIALS);
      }

      const accessToken = res.data.access_token || res.data.accessToken || "";
      const refreshToken = res.data.refresh_token || res.data.refreshToken || "";
      if (!accessToken) {
        throw new Error(ERROR_MESSAGES.AUTH.INVALID_CREDENTIALS);
      }

      let rawUser: any = res.data.user;
      if (!rawUser || typeof rawUser === "string" || !rawUser.email) {
        const meRes = await apiClient.get<UserProfile>(AUTH_ENDPOINTS.GETME, {
          skipAuth: true,
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        });
        if (meRes.success && meRes.data) {
          rawUser = meRes.data;
        } else if (typeof rawUser === "string") {
          rawUser = { uuid: rawUser, email: payload.email };
        }
      }

      return {
        accessToken,
        refreshToken,
        user: normalizeUserProfile(rawUser),
      };
    },
    onSuccess: ({ accessToken, refreshToken, user }) => {
      saveSession(accessToken, refreshToken, user);
      setAuth({
        user,
        token: accessToken,
        role: user.role,
        isAuthenticated: true,
        isLoading: false,
      });

      queryClient.setQueryData(QUERY_KEYS.AUTH.ME, user);
      toast.success(SUCCESS_MESSAGES.AUTH.LOGIN_SUCCESS);

      const targetRoute = ROLE_DEFAULT_ROUTES[user.role] || "/dashboard";
      router.push(targetRoute);
    },
    onError: (err: any) => {
      toast.error(err.message || ERROR_MESSAGES.AUTH.INVALID_CREDENTIALS);
    },
  });
}

/**
 * Hook for logout mutation against Node.js POST /api/v1/auth/logout
 */
export function useLogoutMutation() {
  const queryClient = useQueryClient();
  const setAuth = useSetAtom(authAtom);
  const router = useRouter();

  return useMutation({
    mutationFn: async () => {
      try {
        await apiClient.post(AUTH_ENDPOINTS.LOGOUT);
      } catch {
        // Proceed even if server is offline
      }
    },
    onSettled: () => {
      clearSession();
      setAuth({
        user: null,
        token: null,
        role: null,
        isAuthenticated: false,
        isLoading: false,
      });
      queryClient.clear();
      toast.success(SUCCESS_MESSAGES.AUTH.LOGOUT_SUCCESS);
      router.push("/login");
    },
  });
}

/**
 * Hook for forgot password POST /api/v1/auth/forgot-password
 */
export function useForgotPasswordMutation() {
  return useMutation({
    mutationFn: async (payload: ForgotPasswordPayload) => {
      const res = await apiClient.post(AUTH_ENDPOINTS.FORGOT_PASSWORD, payload, {
        skipAuth: true,
      });
      if (!res.success) {
        throw new Error(res.message || "Failed to send reset link");
      }
      return res;
    },
    onSuccess: () => {
      toast.success(SUCCESS_MESSAGES.AUTH.PASSWORD_RESET_SENT);
    },
    onError: (err: any) => {
      toast.error(err.message || "Unable to send reset instructions");
    },
  });
}

/**
 * Hook for reset password POST /api/v1/auth/reset-password
 */
export function useResetPasswordMutation() {
  return useMutation({
    mutationFn: async (payload: ResetPasswordPayload) => {
      const res = await apiClient.post(AUTH_ENDPOINTS.RESET_PASSWORD, payload, {
        skipAuth: true,
      });
      if (!res.success) {
        const error: any = new Error(res.message || ERROR_MESSAGES.AUTH.PASSWORD_RESET_FAILED);
        const errorData = typeof res.error === "object" && res.error !== null ? (res.error as any) : undefined;
        error.data = res.error;
        error.details = Array.isArray(errorData?.details) ? errorData.details : undefined;
        throw error;
      }
      return res;
    },
    onSuccess: () => {
      toast.success(SUCCESS_MESSAGES.AUTH.PASSWORD_CHANGED);
    },
    onError: (err: any) => {
      toast.error(err.message || ERROR_MESSAGES.AUTH.PASSWORD_RESET_FAILED);
    },
  });
}
