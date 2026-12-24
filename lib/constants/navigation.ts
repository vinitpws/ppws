import {
  LayoutDashboard,
  Database,
  ReceiptText,
  ShieldCheck,
  BarChart3,
  UsersRound,
  UserCog,
  KeyRound,
  Smartphone,
  Users,
  Wallet,
  ClipboardCheck,
  ClipboardList,
  Layers,
  UserPlus,
} from "lucide-react";
import { SystemRole, SystemRoleType } from "@/lib/constants/roles";
import { NavItem, NavSection, NavSubItem } from "@/types/navigation";
import type { LucideIcon } from "lucide-react";

/**
 * Prime Wealth Care Sidebar Menu Structure.
 * Optional `allowedRoles` can be specified on any parent item or submenu item;
 * when omitted, the item is visible to all authenticated roles.
 */
export const SIDEBAR_MENU_ITEMS: NavItem[] = [
  {
    title: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    matchPrefix: true,
  },
  {
    title: "PPL",
    href: "/ppl",
    icon: ClipboardList,
    allowedRoles: [SystemRole.ADMIN],
    matchPrefix: true,
    activePathPrefixes: ["/ppl", "/ppl-dashboard"],
  },
  {
    title: "Master Entry",
    icon: Database,
    children: [
      {
        title: "Branch",
        href: "/admin/master/branch",
        allowedRoles: [SystemRole.ADMIN, SystemRole.SUPER_ADMIN],
        matchPrefix: true,
      },
      {
        title: "Companies",
        href: "/admin/master/company",
        allowedRoles: [SystemRole.ADMIN],
        matchPrefix: true,
      },
      {
        title: "Agency",
        href: "/admin/master/agency",
        allowedRoles: [SystemRole.ADMIN],
        matchPrefix: true,
      },
      {
        title: "Product Category",
        href: "/admin/master/productcategory",
        allowedRoles: [SystemRole.ADMIN],
        matchPrefix: true,
      },
      {
        title: "Product",
        href: "/admin/master/product",
        allowedRoles: [SystemRole.ADMIN],
        matchPrefix: true,
      },
      {
        title: "Sub Product",
        href: "/admin/master/sub-product",
        allowedRoles: [SystemRole.ADMIN],
        matchPrefix: true,
      },
    ],
  },
  {
    title: "Quote",
    icon: ReceiptText,
    children: [
      {
        title: "Quotation Dashboard",
        href: "/admin/quotations",
        exactHrefOnly: true,
        activePathPrefixes: [
          "/admin/quotations/quotationdetails",
        ],
      },
      {
        title: "Quick Quotation",
        href: "/admin/quotations/quick-quotations/create",
        matchPrefix: true,
        activePathPrefixes: [
          "/admin/quotations/quick-quotations",
          "/admin/bajaj-quick-quotation",
          "/admin/generali-central-quick-quotation",
          "/admin/quick-quotations",
        ],
      },
      {
        title: "Full Quotation",
        href: "/admin/quotations/full-quotations/create",
        matchPrefix: true,
        activePathPrefixes: [
          "/admin/quotations/full-quotations",
          "/admin/quotation/full-quotations",
        ],
      },
      {
        title: "Travel Quotation",
        href: "/admin/quotation/travel/create/bajaj",
        matchPrefix: true,
        activePathPrefixes: ["/admin/quotation/travel"],
      },
    ],
  },
  {
    title: "Policy",
    icon: ShieldCheck,
    children: [
      {
        title: "Policy Dashboard",
        href: "/admin/policy",
        exactHrefOnly: true,
        activePathPrefixes: [
          "/admin/generali-central-proposal",
          "/admin/generali-central-manual",
          "/admin/bajaj-proposal",
        ],
      },
      { title: "Renew Policy", href: "/admin/policy/renew", matchPrefix: true },
      {
        title: "Create Manual Policy",
        href: "/admin/new-policy/create",
        badge: "Soon",
      },
    ],
  },
  {
    title: "Commission",
    icon: BarChart3,
    children: [
      {
        title: "Commission Master",
        href: "/admin/master/commission",
        matchPrefix: true,
        activePathPrefixes: ["/admin/master/commission", "/commission/master"],
      },
      { title: "Recovery", href: "/commission/recovery", matchPrefix: true },
      {
        title: "Commission Reports",
        href: "/commission/reports",
        matchPrefix: true,
        badge: "Soon",
      },
      {
        title: "Payouts",
        href: "/commission/payouts",
        matchPrefix: true,
        badge: "Soon",
      },
    ],
  },
  {
    title: "Leader",
    icon: UsersRound,
    children: [
      {
        title: "Leaders",
        href: "/admin/leader",
        matchPrefix: true,
      },
      {
        title: "Risk Manager",
        href: "/admin/risk-manager",
        matchPrefix: true,
      },
      {
        title: "Sales Manager",
        href: "/admin/sale_manager",
        matchPrefix: true,
        activePathPrefixes: ["/admin/sale_manager", "/leader/sale_manager"],
      },
      {
        title: "Leaders Master",
        href: "/admin/leader-master",
        matchPrefix: true,
        badge: "Soon",
      },
      {
        title: "Leaders Expense",
        href: "/admin/leader-expense",
        matchPrefix: true,
        badge: "Soon",
      },
      {
        title: "Leaders Commission",
        href: "/admin/leader-commission",
        matchPrefix: true,
        badge: "Soon",
      },
      {
        title: "Leaders Rankings",
        href: "/admin/leader-ranking",
        matchPrefix: true,
        badge: "Soon",
      },
      {
        title: "Area Sales Manager",
        href: "/leader/area-sales-manager",
        matchPrefix: true,
        badge: "Soon",
      },
    ],
  },
  {
    title: "Employee Mgmt.",
    icon: Users,
    children: [{ title: "Employee", href: "/employee", matchPrefix: true }],
  },
  {
    title: "Role & Permission",
    icon: KeyRound,
    children: [
      { title: "Role", href: "/admin/role", matchPrefix: true },
      { title: "Permission", href: "/admin/permission", matchPrefix: true },
    ],
  },
  {
    title: "APK Management",
    href: "/admin/release-management",
    icon: Smartphone,
    allowedRoles: [SystemRole.ADMIN],
    matchPrefix: true,
    activePathPrefixes: ["/admin/release-management", "/admin/apk-management"],
  },
  {
    title: "Customer Mgmt.",
    icon: Users,
    badge: "Soon",
    children: [
      { title: "All Customers", href: "/customer", badge: "Soon" },
      { title: "Add Customer", href: "/customer/add", badge: "Soon" },
      { title: "Customer Groups", href: "/customer/groups", badge: "Soon" },
    ],
  },
  {
    title: "Premium Mgmt.",
    icon: Wallet,
    badge: "Soon",
    children: [
      { title: "All Premiums", href: "/premium", badge: "Soon" },
      { title: "Pending", href: "/premium/pending", badge: "Soon" },
      { title: "Paid", href: "/premium/paid", badge: "Soon" },
    ],
  },
  {
    title: "Claim",
    icon: ClipboardCheck,
    badge: "Soon",
    children: [
      { title: "All Claims", href: "/claim", badge: "Soon" },
      { title: "Pending Claims", href: "/claim/pending", badge: "Soon" },
      { title: "Approved Claims", href: "/claim/approved", badge: "Soon" },
    ],
  },
  {
    title: "Groups",
    icon: Layers,
    badge: "Soon",
    children: [
      { title: "All Groups", href: "/groups", badge: "Soon" },
      { title: "Create Group", href: "/groups/create", badge: "Soon" },
    ],
  },
  {
    title: "Members",
    icon: UserPlus,
    badge: "Soon",
    children: [
      { title: "All Members", href: "/members", badge: "Soon" },
      { title: "Add Member", href: "/members/add", badge: "Soon" },
    ],
  },
];

export const NAVIGATION_CONFIG: NavSection[] = [
  {
    items: SIDEBAR_MENU_ITEMS,
  },
];

function isRoleAllowed(
  allowedRoles: SystemRoleType[] | undefined,
  userRoles: SystemRoleType | SystemRoleType[]
): boolean {
  if (!allowedRoles || allowedRoles.length === 0) return true;
  const activeRoles = Array.isArray(userRoles) ? userRoles : [userRoles];
  return activeRoles.some((r) => allowedRoles.includes(r));
}

/**
 * Filters menu items and nested submenu children against the user's roles array.
 */
export function getVisibleMenuItems(
  items: NavItem[],
  userRoles: SystemRoleType | SystemRoleType[]
): NavItem[] {
  return items.reduce<NavItem[]>((acc, item) => {
    const roles = item.allowedRoles ?? item.roles;
    if (!isRoleAllowed(roles, userRoles)) return acc;

    if (item.children) {
      const visibleChildren = item.children.filter((child) =>
        isRoleAllowed(child.allowedRoles, userRoles)
      );
      if (visibleChildren.length === 0) return acc;
      acc.push({ ...item, children: visibleChildren });
      return acc;
    }

    acc.push(item);
    return acc;
  }, []);
}

/**
 * Checks whether a leaf or submenu route matches the current pathname.
 * Honors explicit `matchPrefix` and `activePathPrefixes` (e.g. /ppl and /ppl-dashboard/:id)
 * and prevents sibling routes from double-highlighting when a sibling matches more specifically.
 */
export function isRouteActive(
  pathname: string,
  target: {
    href?: string;
    matchPrefix?: boolean;
    activePathPrefixes?: string[];
    exactHrefOnly?: boolean;
  },
  siblings: NavSubItem[] = []
): boolean {
  if (target.activePathPrefixes && target.activePathPrefixes.length > 0) {
    const matchesCustomPrefix = target.activePathPrefixes.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    );
    if (matchesCustomPrefix) return true;
  }

  const href = target.href;
  if (!href) return false;

  if (pathname === href) return true;
  if (target.exactHrefOnly) return false;

  const isChildPath = pathname.startsWith(`${href}/`);
  if (!isChildPath) return false;

  if (target.matchPrefix) return true;

  const hasMoreSpecificSibling = siblings.some(
    (sib) =>
      sib.href !== href &&
      (pathname === sib.href || pathname.startsWith(`${sib.href}/`))
  );

  return !hasMoreSpecificSibling;
}

/**
 * Checks whether a parent menu item (direct link or submenu group) is active.
 */
export function isParentMenuActive(pathname: string, item: NavItem): boolean {
  if (item.href && isRouteActive(pathname, item)) {
    return true;
  }
  if (item.children) {
    return item.children.some((child) =>
      isRouteActive(pathname, child, item.children)
    );
  }
  return false;
}

export interface SearchableModuleItem {
  title: string;
  section: string;
  href: string;
  icon: LucideIcon;
  acronym: string;
}

function buildAcronym(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0])
    .join("");
}

/**
 * Flattens visible sidebar modules & submenu routes for search & quick navigation.
 */
export function getSearchableModules(
  userRoles: SystemRoleType | SystemRoleType[]
): SearchableModuleItem[] {
  const visible = getVisibleMenuItems(SIDEBAR_MENU_ITEMS, userRoles);
  const results: SearchableModuleItem[] = [];

  for (const item of visible) {
    if (item.href) {
      results.push({
        title: item.title,
        section: "Core",
        href: item.href,
        icon: item.icon,
        acronym: buildAcronym(item.title),
      });
    }
    if (item.children) {
      for (const sub of item.children) {
        results.push({
          title: sub.title,
          section: item.title,
          href: sub.href,
          icon: item.icon,
          acronym: buildAcronym(`${item.title} ${sub.title}`),
        });
      }
    }
  }

  return results;
}

/**
 * Searches sidebar modules by title, parent section, route path, or word acronyms
 * (e.g. "qq" -> Quick Quotation, "rp" -> Role & Permission, "cmp" -> Create Manual Policy).
 */
export function searchSidebarModules(
  query: string,
  userRoles: SystemRoleType | SystemRoleType[]
): SearchableModuleItem[] {
  const all = getSearchableModules(userRoles);
  const normalized = query.trim().toLowerCase();
  if (!normalized) return all;

  const compactQuery = normalized.replace(/[^a-z0-9]/g, "");

  const scored = all
    .map((mod) => {
      const titleLower = mod.title.toLowerCase();
      const sectionLower = mod.section.toLowerCase();
      const hrefLower = mod.href.toLowerCase();
      const titleAcronym = buildAcronym(mod.title);

      let score = 0;
      if (titleLower === normalized) score = 100;
      else if (titleLower.startsWith(normalized)) score = 90;
      else if (
        compactQuery.length >= 2 &&
        (titleAcronym === compactQuery || titleAcronym.startsWith(compactQuery))
      )
        score = 80;
      else if (
        compactQuery.length >= 2 &&
        mod.acronym.includes(compactQuery)
      )
        score = 70;
      else if (titleLower.includes(normalized)) score = 65;
      else if (sectionLower.startsWith(normalized)) score = 55;
      else if (sectionLower.includes(normalized)) score = 45;
      else if (hrefLower.includes(normalized)) score = 35;

      return { mod, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.map((entry) => entry.mod);
}
