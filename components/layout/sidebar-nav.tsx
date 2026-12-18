"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown } from "lucide-react";
import {
  SIDEBAR_MENU_ITEMS,
  getVisibleMenuItems,
  isParentMenuActive,
  isRouteActive,
} from "@/lib/constants/navigation";
import { SystemRoleType } from "@/lib/constants/roles";
import { NavItem } from "@/types/navigation";
import { cn } from "@/lib/utils";

interface SidebarNavProps {
  role: SystemRoleType;
  isCollapsed?: boolean;
  onItemClick?: () => void;
}

interface FlyoutState {
  item: NavItem;
  top: number;
  left: number;
}

/**
 * Shared navigation list supporting expanded nested submenus, auto-expansion
 * of the active parent route, role filtering, and a portal hover flyout menu
 * when the desktop sidebar is collapsed.
 */
export function SidebarNav({
  role,
  isCollapsed = false,
  onItemClick,
}: SidebarNavProps) {
  const pathname = usePathname();

  const visibleItems = useMemo(
    () => getVisibleMenuItems(SIDEBAR_MENU_ITEMS, role),
    [role]
  );

  // Track expanded parent submenus by title
  const [expandedMenus, setExpandedMenus] = useState<Record<string, boolean>>(
    () => {
      const initial: Record<string, boolean> = {};
      for (const item of visibleItems) {
        if (item.children && isParentMenuActive(pathname, item)) {
          initial[item.title] = true;
        }
      }
      return initial;
    }
  );

  // Auto-expand the parent menu item whose submenu matches the current URL
  useEffect(() => {
    setExpandedMenus((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const item of visibleItems) {
        if (item.children && isParentMenuActive(pathname, item) && !next[item.title]) {
          next[item.title] = true;
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [pathname, visibleItems]);

  // Portal hover flyout state for collapsed desktop mode
  const [flyout, setFlyout] = useState<FlyoutState | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setIsMounted(true);
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  // Close flyout on route change or expand
  useEffect(() => {
    setFlyout(null);
  }, [pathname, isCollapsed]);

  const clearCloseTimer = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const scheduleCloseFlyout = () => {
    clearCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      setFlyout(null);
    }, 120);
  };

  const handleOpenFlyout = (
    item: NavItem,
    el: HTMLElement
  ) => {
    if (!isCollapsed) return;
    clearCloseTimer();
    const rect = el.getBoundingClientRect();
    const estimatedHeight = item.children
      ? 46 + item.children.length * 36
      : 44;
    const maxTop =
      typeof window !== "undefined"
        ? Math.max(12, window.innerHeight - estimatedHeight - 16)
        : rect.top;

    setFlyout({
      item,
      top: Math.min(rect.top, maxTop),
      left: rect.right + 10,
    });
  };

  const toggleMenu = (title: string) => {
    setExpandedMenus((prev) => ({
      ...prev,
      [title]: !prev[title],
    }));
  };

  return (
    <>
      <nav aria-label="Main navigation" className="space-y-1">
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const hasChildren = Boolean(item.children && item.children.length > 0);
          const isActive = isParentMenuActive(pathname, item);
          const isExpanded = Boolean(expandedMenus[item.title]);

          if (!hasChildren && item.href) {
            return (
              <Link
                key={item.title}
                href={item.href}
                onClick={onItemClick}
                onMouseEnter={(e) => handleOpenFlyout(item, e.currentTarget)}
                onMouseLeave={scheduleCloseFlyout}
                className={cn(
                  "group relative flex items-center rounded-lg transition-colors duration-150 select-none cursor-pointer",
                  isCollapsed
                    ? "justify-center p-2.5"
                    : "gap-3 px-3 py-2.5 text-[13px]",
                  isActive
                    ? "bg-[var(--teal-light)] text-[var(--teal-dark)] font-semibold before:absolute before:left-0 before:top-1.5 before:bottom-1.5 before:w-[3px] before:rounded-r-full before:bg-[var(--teal-dark)]"
                    : "text-[var(--text-primary)] font-medium hover:bg-[var(--surface-hover)] hover:text-[var(--primary-hover)]"
                )}
              >
                <Icon
                  className={cn(
                    "h-[18px] w-[18px] shrink-0 transition-colors",
                    isActive
                      ? "text-[var(--teal-dark)]"
                      : "text-[var(--text-secondary)] group-hover:text-[var(--primary)]"
                  )}
                />
                {!isCollapsed && (
                  <span className="truncate flex-1 tracking-tight">
                    {item.title}
                  </span>
                )}
              </Link>
            );
          }

          return (
            <div key={item.title} className="space-y-0.5">
              <button
                type="button"
                onClick={() => !isCollapsed && toggleMenu(item.title)}
                onMouseEnter={(e) => handleOpenFlyout(item, e.currentTarget)}
                onMouseLeave={scheduleCloseFlyout}
                aria-expanded={!isCollapsed ? isExpanded : undefined}
                className={cn(
                  "group relative flex w-full items-center rounded-lg transition-colors duration-150 select-none cursor-pointer text-left",
                  isCollapsed
                    ? "justify-center p-2.5"
                    : "gap-3 px-3 py-2.5 text-[13px]",
                  isActive
                    ? "bg-[var(--teal-light)] text-[var(--teal-dark)] font-semibold before:absolute before:left-0 before:top-1.5 before:bottom-1.5 before:w-[3px] before:rounded-r-full before:bg-[var(--teal-dark)]"
                    : "text-[var(--text-primary)] font-medium hover:bg-[var(--surface-hover)] hover:text-[var(--primary-hover)]"
                )}
              >
                <Icon
                  className={cn(
                    "h-[18px] w-[18px] shrink-0 transition-colors",
                    isActive
                      ? "text-[var(--teal-dark)]"
                      : "text-[var(--text-secondary)] group-hover:text-[var(--primary)]"
                  )}
                />
                {!isCollapsed && (
                  <>
                    <span className="truncate flex-1 tracking-tight">
                      {item.title}
                    </span>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 shrink-0 transition-transform duration-200",
                        isExpanded ? "rotate-180" : "rotate-0",
                        isActive
                          ? "text-[var(--teal-dark)]"
                          : "text-[var(--text-secondary)]"
                      )}
                    />
                  </>
                )}
              </button>

              {/* Expanded Submenu List */}
              {!isCollapsed && isExpanded && item.children && (
                <div className="ml-4 pl-3 border-l border-[var(--border)] space-y-0.5 py-0.5">
                  {item.children.map((sub) => {
                    const isSubActive = isRouteActive(
                      pathname,
                      sub,
                      item.children
                    );
                    return (
                      <Link
                        key={sub.href}
                        href={sub.href}
                        onClick={onItemClick}
                        className={cn(
                          "flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[12.5px] transition-colors duration-150 select-none cursor-pointer",
                          isSubActive
                            ? "bg-[var(--teal-light)] text-[var(--teal-dark)] font-semibold"
                            : "text-[var(--text-body)] font-medium hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
                        )}
                      >
                        <span
                          className={cn(
                            "h-1.5 w-1.5 rounded-full shrink-0 transition-colors",
                            isSubActive
                              ? "bg-[var(--teal-dark)]"
                              : "bg-[var(--text-muted)]"
                          )}
                        />
                        <span className="truncate">{sub.title}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Portal Hover Flyout Menu when Collapsed on Desktop */}
      {isMounted &&
        isCollapsed &&
        flyout &&
        createPortal(
          <div
            style={{
              position: "fixed",
              top: flyout.top,
              left: flyout.left,
            }}
            onMouseEnter={clearCloseTimer}
            onMouseLeave={scheduleCloseFlyout}
            className="z-50 min-w-[220px] max-w-[260px] overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-xl animate-in fade-in-0 zoom-in-95 duration-150"
          >
            {/* Flyout Parent Header */}
            <div className="border-b border-[var(--border)] bg-[var(--surface-secondary)] px-3.5 py-2.5">
              <p className="text-xs font-bold tracking-tight text-[var(--text-primary)]">
                {flyout.item.title}
              </p>
            </div>

            {flyout.item.children ? (
              <div className="p-1.5 space-y-0.5 max-h-[70vh] overflow-y-auto">
                {flyout.item.children.map((sub) => {
                  const isSubActive = isRouteActive(
                    pathname,
                    sub,
                    flyout.item.children
                  );
                  return (
                    <Link
                      key={sub.href}
                      href={sub.href}
                      onClick={() => {
                        setFlyout(null);
                        onItemClick?.();
                      }}
                      className={cn(
                        "flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs transition-colors",
                        isSubActive
                          ? "bg-[var(--teal-light)] text-[var(--teal-dark)] font-semibold"
                          : "text-[var(--text-body)] font-medium hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
                      )}
                    >
                      <span
                        className={cn(
                          "h-1.5 w-1.5 rounded-full shrink-0",
                          isSubActive
                            ? "bg-[var(--teal-dark)]"
                            : "bg-[var(--text-muted)]"
                        )}
                      />
                      <span className="truncate">{sub.title}</span>
                    </Link>
                  );
                })}
              </div>
            ) : flyout.item.href ? (
              <div className="p-1.5">
                <Link
                  href={flyout.item.href}
                  onClick={() => {
                    setFlyout(null);
                    onItemClick?.();
                  }}
                  className={cn(
                    "flex items-center rounded-lg px-3 py-2 text-xs transition-colors",
                    isRouteActive(pathname, flyout.item)
                      ? "bg-[var(--teal-light)] text-[var(--teal-dark)] font-semibold"
                      : "text-[var(--text-body)] font-medium hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]"
                  )}
                >
                  Open {flyout.item.title}
                </Link>
              </div>
            ) : null}
          </div>,
          document.body
        )}
    </>
  );
}
