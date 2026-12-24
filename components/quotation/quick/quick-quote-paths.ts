"use client";

import { usePathname } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { ROLE_DEFAULT_ROUTES, SystemRole } from "@/lib/constants/roles";

export interface QuickQuotePaths {
  isPublic: boolean;
  companySelect: string;
  gcForm: string;
  bajajForm: string;
  gcPreview: string;
  bajajPreview: string;
  bajajTravelForm: string;
  bajajTravelPreview: string;
  quotationHome: string;
}

/**
 * Resolves role- and auth-aware routes for Quick Quotation so authenticated
 * users stay inside `/admin/quotations/...` (or role home) while unauthenticated
 * visitors coming from Login use `/quick-quotations/...` & `quick-preview`.
 */
export function useQuickQuotePaths(forcePublic?: boolean): QuickQuotePaths {
  const pathname = usePathname() || "";
  const { isAuthenticated, role } = useAuth();

  const onPublicUrl =
    pathname.startsWith("/quick-quotations") ||
    pathname.startsWith("/admin/quick-quotations/quick-preview") ||
    pathname.startsWith("/admin/bajaj-quick-quotation/quick-preview") ||
    pathname.startsWith("/admin/generali-central-quick-quotation/quick-preview");

  // Deterministic across SSR & client hydration (never rely on localStorage auth before mount)
  const isPublic = Boolean(forcePublic || onPublicUrl);

  const quotationHome = isPublic
    ? "/login"
    : role === SystemRole.ADMIN ||
        role === SystemRole.SUPER_ADMIN ||
        role === SystemRole.ORDER_MANAGER ||
        role === SystemRole.MARKETING_MANAGER ||
        role === SystemRole.INVENTORY_MANAGER ||
        !isAuthenticated
      ? "/admin/quotations"
      : (role && ROLE_DEFAULT_ROUTES[role]) || "/dashboard";

  return {
    isPublic,
    companySelect: isPublic
      ? "/quick-quotations/create"
      : "/admin/quotations/quick-quotations/create",
    gcForm: isPublic
      ? "/quick-quotations/create/generali_central"
      : "/admin/quotations/quick-quotations/create/generali_central",
    bajajForm: isPublic
      ? "/quick-quotations/create/bajaj"
      : "/admin/quotations/quick-quotations/create/bajaj",
    gcPreview: isPublic
      ? "/admin/generali-central-quick-quotation/quick-preview"
      : "/admin/generali-central-quick-quotation/preview",
    bajajPreview: isPublic
      ? "/admin/bajaj-quick-quotation/quick-preview"
      : "/admin/bajaj-quick-quotation/preview",
    bajajTravelForm: isPublic
      ? "/quick-quotations/travel/create/bajaj"
      : "/admin/quotation/travel/create/bajaj",
    bajajTravelPreview: isPublic
      ? "/quick-quotations/travel/bajaj/preview"
      : "/admin/quotation/travel/bajaj/preview",
    quotationHome,
  };
}
