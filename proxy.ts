import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { COOKIE_KEYS } from "@/lib/auth/cookies";
import {
  SystemRole,
  SystemRoleType,
  ROLE_DEFAULT_ROUTES,
  ROLE_ALLOWED_ROUTES,
} from "@/lib/constants/roles";

/**
 * Next.js 16 Root Request Proxy (Successor to middleware.ts)
 * Handles route protection and role-based access redirection.
 */
export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const token = request.cookies.get(COOKIE_KEYS.ACCESS_TOKEN)?.value;
  const role = request.cookies.get(COOKIE_KEYS.ROLE)?.value as
    | SystemRoleType
    | undefined;

  const isAuthPage =
    pathname.startsWith("/login") ||
    pathname.startsWith("/auth/login") ||
    pathname.startsWith("/forgot-password") ||
    pathname.startsWith("/auth/forgot-password") ||
    pathname.startsWith("/reset-password") ||
    pathname.startsWith("/auth/reset-password");

  const isPublicFile =
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api") ||
    pathname.includes(".") || // e.g. favicon.ico, manifest.webmanifest
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml" ||
    pathname.includes("opengraph-image");

  if (isPublicFile) {
    return NextResponse.next();
  }

  // 1. If user is logged in and visits auth pages (login/forgot-password)
  if (token && role && isAuthPage) {
    const targetRoute = ROLE_DEFAULT_ROUTES[role] || "/dashboard";
    return NextResponse.redirect(new URL(targetRoute, request.url));
  }

  // 2. If user is NOT logged in and visits protected workspace routes
  const isProtectedRoute = !isAuthPage && !isPublicFile && pathname !== "/";

  if (!token && isProtectedRoute) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // 3. Role-based Route Permissions Gating
  if (token && role && isProtectedRoute) {
    // Super Admin and Admin have access everywhere
    if (role === SystemRole.SUPER_ADMIN || role === SystemRole.ADMIN) {
      return NextResponse.next();
    }

    // Customer accounts are forbidden from management routes
    if (role === SystemRole.CUSTOMER) {
      if (pathname !== "/unauthorized") {
        return NextResponse.redirect(new URL("/unauthorized", request.url));
      }
      return NextResponse.next();
    }

    // Role whitelist check
    const allowed = ROLE_ALLOWED_ROUTES[role] || [];
    const hasAccess = allowed.some((allowedPrefix) =>
      pathname.startsWith(allowedPrefix)
    );

    if (!hasAccess && pathname !== "/unauthorized") {
      return NextResponse.redirect(new URL("/unauthorized", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, images, manifest, sitemap
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
