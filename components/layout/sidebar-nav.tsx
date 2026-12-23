"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, ChevronRight } from "lucide-react";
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
  roles: SystemRoleType[];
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
  roles,
  isCollapsed = false,
  onItemClick,
}: SidebarNavProps) {
  const pathname = usePathname();

  const visibleItems = useMemo(
    () => getVisibleMenuItems(SIDEBAR_MENU_ITEMS, roles),
    [roles]
  );

  // Track expanded parent submenu (single-open accordion: opening one closes others)
  const [expandedMenus, setExpandedMenus] = useState<Record<string, boolean>>(
    () => {
      for (const item of visibleItems) {
        if (item.children && isParentMenuActive(pathname, item)) {
          return { [item.title]: true };
        }
      }
      return {};
    }
  );

  // Auto-expand only the parent menu item whose submenu matches the current URL
  useEffect(() => {
    for (const item of visibleItems) {
      if (item.children && isParentMenuActive(pathname, item)) {
        setExpandedMenus({ [item.title]: true });
        return;
      }
    }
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
    setExpandedMenus((prev) => (prev[title] ? {} : { [title]: true }));
  };

  return (
    <>
      <nav aria-label="Main navigation" className="space-y-1.5 2xl:space-y-2">
        {visibleItems.map((item, index) => {
          const Icon = item.icon;
          const hasChildren = Boolean(item.children && item.children.length > 0);
          const isActive = isParentMenuActive(pathname, item);
          const isExpanded = Boolean(expandedMenus[item.title]);
          const prevItem = index > 0 ? visibleItems[index - 1] : null;
          const showComingSoonDivider =
            !isCollapsed &&
            item.badge !== undefined &&
            (!prevItem || prevItem.badge === undefined);

          if (!hasChildren && item.href) {
            return (
              <React.Fragment key={item.title}>
                {showComingSoonDivider && (
                  <div className="pt-3 pb-1 px-2">
                    <div className="border-t border-[var(--border-light)] mb-2.5" />
                    <span className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                      Coming Soon
                    </span>
                  </div>
                )}
                <Link
                  href={item.href}
                  prefetch={false}
                  onClick={onItemClick}
                  onMouseEnter={(e) => handleOpenFlyout(item, e.currentTarget)}
                  onMouseLeave={scheduleCloseFlyout}
                  className={cn(
                    "group relative flex items-center rounded-lg transition-colors duration-150 select-none cursor-pointer",
                    isCollapsed
                      ? "justify-center p-2.5"
                      : "gap-3 px-3.5 py-2.5 2xl:gap-3.5 text-[13.5px] 2xl:text-sm",
                    isActive
                      ? "bg-[var(--teal-light)] text-[var(--teal-dark)] font-semibold before:absolute before:left-0.5 before:top-2 before:bottom-2 before:w-[3px] before:rounded-full before:bg-[var(--teal-dark)]"
                      : "text-[var(--text-primary)] font-medium hover:bg-[var(--section-teal)] hover:text-[var(--teal-dark)]",
                    !isActive && item.badge !== undefined && "opacity-85 hover:opacity-100"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-5 w-5 shrink-0 transition-colors",
                      isActive
                        ? "text-[var(--teal-dark)]"
                        : "text-[var(--text-secondary)] group-hover:text-[var(--teal-dark)]"
                    )}
                  />
                  {!isCollapsed && (
                    <>
                      <span className="truncate flex-1 tracking-tight">
                        {item.title}
                      </span>
                      {item.badge !== undefined && (
                        <span className="ml-2 shrink-0 rounded-full border border-amber-300/80 bg-amber-50 px-2 py-0.5 text-[8.5px] leading-none font-bold uppercase tracking-wider text-amber-700 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-300">
                          {item.badge}
                        </span>
                      )}
                    </>
                  )}
                </Link>
              </React.Fragment>
            );
          }

          return (
            <React.Fragment key={item.title}>
              {showComingSoonDivider && (
                <div className="pt-3 pb-1 px-2">
                  <div className="border-t border-[var(--border-light)] mb-2.5" />
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Coming Soon
                  </span>
                </div>
              )}
              <div className="space-y-1">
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
                      : "gap-3 px-3.5 py-2.5 2xl:gap-3.5 text-[13.5px] 2xl:text-sm",
                    isActive
                      ? "bg-[var(--teal-light)] text-[var(--teal-dark)] font-semibold before:absolute before:left-0.5 before:top-2 before:bottom-2 before:w-[3px] before:rounded-full before:bg-[var(--teal-dark)]"
                      : "text-[var(--text-primary)] font-medium hover:bg-[var(--section-teal)] hover:text-[var(--teal-dark)]",
                    !isActive && item.badge !== undefined && "opacity-85 hover:opacity-100"
                  )}
                >
                  <Icon
                    className={cn(
                      "h-5 w-5 shrink-0 transition-colors",
                      isActive
                        ? "text-[var(--teal-dark)]"
                        : "text-[var(--text-secondary)] group-hover:text-[var(--teal-dark)]"
                    )}
                  />
                  {!isCollapsed && (
                    <>
                      <span className="truncate flex-1 tracking-tight">
                        {item.title}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        {item.badge !== undefined && (
                          <span className="shrink-0 rounded-full border border-amber-300/80 bg-amber-50 px-2 py-0.5 text-[8.5px] leading-none font-bold uppercase tracking-wider text-amber-700 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-300">
                            {item.badge}
                          </span>
                        )}
                        <ChevronDown
                          className={cn(
                            "h-[18px] w-[18px] shrink-0 transition-transform duration-200",
                            isExpanded ? "rotate-180" : "rotate-0",
                            isActive
                              ? "text-[var(--teal-dark)]"
                              : "text-[var(--text-secondary)] group-hover:text-[var(--teal-dark)]"
                          )}
                        />
                      </div>
                    </>
                  )}
                </button>

                {/* Expanded Submenu List with Curved Tree Branch Connectors */}
                {!isCollapsed && isExpanded && item.children && (
                  <div className="relative ml-6 mt-1 mb-1.5 space-y-0.5">
                  {item.children.map((sub, idx) => {
                    const isSubActive = isRouteActive(
                      pathname,
                      sub,
                      item.children
                    );
                    const isLast = idx === item.children!.length - 1;
                    return (
                      <Link
                        key={sub.href}
                        href={sub.href}
                        prefetch={false}
                        onClick={onItemClick}
                        className="group/sub relative flex items-center pl-6 pr-2.5 py-2 text-[13.5px] select-none cursor-pointer"
                      >
                        {/* Continuous vertical trunk line for non-last items */}
                        {!isLast && (
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute left-0 top-0 bottom-0 w-[1.5px] bg-[var(--input-border)]"
                          />
                        )}
                        {/* Smooth curved L-branch connector */}
                        <span
                          aria-hidden="true"
                          className={cn(
                            "pointer-events-none absolute left-0 top-0 h-1/2 w-4 rounded-bl-[10px] border-b-[1.5px] border-l-[1.5px] transition-colors duration-150",
                            isSubActive
                              ? "z-10 border-[var(--teal)]"
                              : "border-[var(--input-border)] group-hover/sub:z-10 group-hover/sub:border-[var(--teal)]"
                          )}
                        />
                        <span
                          className={cn(
                            "truncate flex-1 transition-colors duration-150",
                            isSubActive
                              ? "font-bold text-[var(--teal-dark)] dark:text-[var(--teal)]"
                              : "font-medium text-[var(--text-body)] group-hover/sub:text-[var(--teal-dark)]"
                          )}
                        >
                          {sub.title}
                        </span>
                        {sub.badge && (
                          <span className="ml-2 shrink-0 rounded-full border border-amber-300/80 bg-amber-50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-amber-700 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-300">
                            {sub.badge}
                          </span>
                        )}
                      </Link>
                    );
                  })}
                </div>
              )}
              </div>
            </React.Fragment>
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
              <p className="text-[13px] font-bold tracking-tight text-[var(--text-primary)]">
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
                      prefetch={false}
                      onClick={() => {
                        setFlyout(null);
                        onItemClick?.();
                      }}
                      className={cn(
                        "group/sub flex items-center justify-between gap-2.5 rounded-lg px-3 py-2 text-[13px] transition-colors",
                        isSubActive
                          ? "bg-[var(--teal-light)] text-[var(--teal-dark)] font-semibold"
                          : "text-[var(--text-body)] font-medium hover:bg-[var(--section-teal)] hover:text-[var(--teal-dark)]"
                      )}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <ChevronRight
                          className={cn(
                            "h-4 w-4 shrink-0 transition-transform duration-150",
                            isSubActive
                              ? "text-[var(--teal-dark)] translate-x-0.5"
                              : "text-[var(--text-muted)] group-hover/sub:text-[var(--teal-dark)] group-hover/sub:translate-x-0.5"
                          )}
                        />
                        <span className="truncate">{sub.title}</span>
                      </span>
                      {sub.badge && (
                        <span className="shrink-0 rounded-full border border-amber-300/80 bg-amber-50 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-amber-700 dark:border-amber-700/60 dark:bg-amber-950/50 dark:text-amber-300">
                          {sub.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            ) : flyout.item.href ? (
              <div className="p-1.5">
                <Link
                  href={flyout.item.href}
                  prefetch={false}
                  onClick={() => {
                    setFlyout(null);
                    onItemClick?.();
                  }}
                  className={cn(
                    "flex items-center rounded-lg px-3 py-2 text-[13px] transition-colors",
                    isRouteActive(pathname, flyout.item)
                      ? "bg-[var(--teal-light)] text-[var(--teal-dark)] font-semibold"
                      : "text-[var(--text-body)] font-medium hover:bg-[var(--section-teal)] hover:text-[var(--teal-dark)]"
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
