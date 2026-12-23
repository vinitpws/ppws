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

  const isPublicQuickQuoteRoute =
    pathname === "/app-download" ||
    pathname.startsWith("/app-download/") ||
    pathname === "/quick-quotations" ||
    pathname.startsWith("/quick-quotations/") ||
    pathname === "/payupayment" ||
    pathname.startsWith("/payupayment/") ||
    pathname.startsWith("/admin/quick-quotations/quick-preview") ||
    pathname.startsWith("/admin/bajaj-quick-quotation/quick-preview") ||
    pathname.startsWith("/admin/generali-central-quick-quotation/quick-preview");

  if (isPublicFile || isPublicQuickQuoteRoute) {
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
    // Admin-only PPL & Master Entry routes: redirect unauthorized users back to /dashboard
    if (
      (pathname === "/ppl" ||
        pathname.startsWith("/ppl/") ||
        pathname.startsWith("/ppl-dashboard") ||
        pathname === "/admin/master/company" ||
        pathname.startsWith("/admin/master/company/") ||
        pathname === "/admin/master/agency" ||
        pathname.startsWith("/admin/master/agency/") ||
        pathname === "/admin/master/productcategory" ||
        pathname.startsWith("/admin/master/productcategory/") ||
        pathname === "/admin/master/product" ||
        pathname.startsWith("/admin/master/product/") ||
        pathname === "/admin/master/sub-product" ||
        pathname.startsWith("/admin/master/sub-product/") ||
        pathname === "/admin/release-management" ||
        pathname.startsWith("/admin/release-management/") ||
        pathname === "/admin/apk-management" ||
        pathname.startsWith("/admin/apk-management/")) &&
      role !== SystemRole.ADMIN
    ) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
    if (
      (pathname === "/admin/master/branch" ||
        pathname.startsWith("/admin/master/branch/")) &&
      role !== SystemRole.ADMIN &&
      role !== SystemRole.SUPER_ADMIN
    ) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    // Super Admin and Admin have access to all other workspace routes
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
