import { useAtom } from "jotai";
import { authAtom } from "@/stores/auth-atom";
import { useLoginMutation, useLogoutMutation } from "@/queries/auth/use-auth-query";
import { SystemRoleType } from "@/lib/constants/roles";

export function useAuth() {
  const [authState] = useAtom(authAtom);
  const loginMutation = useLoginMutation();
  const logoutMutation = useLogoutMutation();

  const hasRole = (role: SystemRoleType | SystemRoleType[]) => {
    const userRoles = authState.user?.roles || (authState.role ? [authState.role] : []);
    if (userRoles.length === 0) return false;
    if (Array.isArray(role)) {
      return role.some((r) => userRoles.includes(r));
    }
    return userRoles.includes(role);
  };

  const hasPermission = (permission: string) => {
    if (!authState.user) return false;
    if (hasRole("SUPER_ADMIN")) return true;
    return authState.user.permissions?.includes(permission) || false;
  };

  return {
    user: authState.user,
    token: authState.token,
    role: authState.role,
    isAuthenticated: authState.isAuthenticated,
    isLoading: loginMutation.isPending || logoutMutation.isPending,
    login: loginMutation.mutate,
    loginAsync: loginMutation.mutateAsync,
    logout: logoutMutation.mutate,
    hasRole,
    hasPermission,
  };
}
