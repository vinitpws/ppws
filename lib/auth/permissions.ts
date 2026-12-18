import { SystemRole, SystemRoleType, ROLE_ALLOWED_ROUTES } from "@/lib/constants/roles";

/**
 * Checks if a specific role is allowed to access a given pathname
 */
export function hasRouteAccess(role: SystemRoleType | null | undefined, pathname: string): boolean {
  if (!role) return false;

  // Super Admin & Admin have access to all routes
  if (role === SystemRole.SUPER_ADMIN || role === SystemRole.ADMIN) {
    return true;
  }

  // Customer has no access to admin dashboard
  if (role === SystemRole.CUSTOMER) {
    return false;
  }

  const allowedRoutes = ROLE_ALLOWED_ROUTES[role] || [];
  return allowedRoutes.some((route) => pathname.startsWith(route));
}
