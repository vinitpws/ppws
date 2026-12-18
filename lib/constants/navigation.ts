import {
  LayoutDashboard,
  Database,
  FileSpreadsheet,
  ShieldCheck,
  BadgePercent,
  Award,
  UserCog,
  KeyRound,
  Smartphone,
  Users,
  Wallet,
  ClipboardCheck,
  Layers,
  UserPlus,
} from "lucide-react";
import { SystemRoleType } from "@/lib/constants/roles";
import { NavItem, NavSection, NavSubItem } from "@/types/navigation";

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
    title: "Master Entry",
    icon: Database,
    children: [
      { title: "Branch", href: "/admin/master/branch" },
      { title: "Companies", href: "/admin/master/company" },
      { title: "Agency", href: "/admin/master/agency" },
      { title: "Product Category", href: "/admin/master/productcategory" },
      { title: "Product", href: "/admin/master/product" },
      { title: "Sub Product", href: "/admin/master/sub-product" },
    ],
  },
  {
    title: "Quote",
    icon: FileSpreadsheet,
    children: [
      { title: "Quotation Dashboard", href: "/admin/quotations" },
      {
        title: "Quick Quotation",
        href: "/admin/quotations/quick-quotations/create",
      },
      {
        title: "Full Quotation",
        href: "/admin/quotations/full-quotations/create",
      },
    ],
  },
  {
    title: "Policy",
    icon: ShieldCheck,
    children: [
      { title: "Policy Dashboard", href: "/admin/policy" },
      { title: "Renew Policy", href: "/admin/policy/renew" },
      { title: "Create Manual Policy", href: "/admin/new-policy/create" },
    ],
  },
  {
    title: "Commission",
    icon: BadgePercent,
    children: [
      { title: "Commission Master", href: "/admin/master/commission" },
      { title: "Recovery", href: "/commission/recovery" },
      { title: "Commission Reports", href: "/commission/reports" },
      { title: "Payouts", href: "/commission/payouts" },
    ],
  },
  {
    title: "Leader",
    icon: Award,
    children: [
      { title: "Leaders", href: "/admin/leader" },
      { title: "Risk Manager", href: "/admin/risk-manager" },
      { title: "Sales Manager", href: "/admin/sale_manager" },
    ],
  },
  {
    title: "Employee Mgmt.",
    icon: UserCog,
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
    matchPrefix: true,
  },
  {
    title: "Customer Mgmt.",
    icon: Users,
    children: [
      { title: "All Customers", href: "/customer" },
      { title: "Add Customer", href: "/customer/add" },
      { title: "Customer Groups", href: "/customer/groups" },
    ],
  },
  {
    title: "Premium Mgmt.",
    icon: Wallet,
    children: [
      { title: "All Premiums", href: "/premium" },
      { title: "Pending", href: "/premium/pending" },
      { title: "Paid", href: "/premium/paid" },
    ],
  },
  {
    title: "Claim",
    icon: ClipboardCheck,
    children: [
      { title: "All Claims", href: "/claim" },
      { title: "Pending Claims", href: "/claim/pending" },
      { title: "Approved Claims", href: "/claim/approved" },
    ],
  },
  {
    title: "Groups",
    icon: Layers,
    children: [
      { title: "All Groups", href: "/groups" },
      { title: "Create Group", href: "/groups/create" },
    ],
  },
  {
    title: "Members",
    icon: UserPlus,
    children: [
      { title: "All Members", href: "/members" },
      { title: "Add Member", href: "/members/add" },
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
  role: SystemRoleType
): boolean {
  if (!allowedRoles || allowedRoles.length === 0) return true;
  return allowedRoles.includes(role);
}

/**
 * Filters menu items and nested submenu children by the active user role.
 */
export function getVisibleMenuItems(
  items: NavItem[],
  role: SystemRoleType
): NavItem[] {
  return items.reduce<NavItem[]>((acc, item) => {
    const roles = item.allowedRoles ?? item.roles;
    if (!isRoleAllowed(roles, role)) return acc;

    if (item.children) {
      const visibleChildren = item.children.filter((child) =>
        isRoleAllowed(child.allowedRoles, role)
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
 * Honors explicit `matchPrefix` (e.g. /employee, /admin/role, /admin/permission)
 * and prevents parent-like sibling routes (e.g. /admin/policy vs /admin/policy/renew)
 * from double-highlighting when a sibling matches more specifically.
 */
export function isRouteActive(
  pathname: string,
  target: { href?: string; matchPrefix?: boolean },
  siblings: NavSubItem[] = []
): boolean {
  const href = target.href;
  if (!href) return false;

  if (pathname === href) return true;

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
