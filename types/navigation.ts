import { SystemRoleType } from "@/lib/constants/roles";
import { LucideIcon } from "lucide-react";

export interface NavSubItem {
  title: string;
  href: string;
  badge?: string;
  allowedRoles?: SystemRoleType[];
  matchPrefix?: boolean;
  activePathPrefixes?: string[];
  exactHrefOnly?: boolean;
}

export interface NavItem {
  title: string;
  href?: string;
  icon: LucideIcon;
  badge?: string | number;
  allowedRoles?: SystemRoleType[];
  /** @deprecated Prefer allowedRoles */
  roles?: SystemRoleType[];
  matchPrefix?: boolean;
  activePathPrefixes?: string[];
  children?: NavSubItem[];
}

export interface NavSection {
  title?: string;
  items: NavItem[];
}
