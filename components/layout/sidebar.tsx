"use client";

import React, { useEffect, useState } from "react";
import { useSidebar } from "@/hooks/use-sidebar";
import { useAuth } from "@/hooks/use-auth";
import { ROLE_LABELS, SystemRole } from "@/lib/constants/roles";
import { cn } from "@/lib/utils";
import { SidebarBrand } from "./sidebar-brand";
import { SidebarNav } from "./sidebar-nav";

export function Sidebar() {
  const { isCollapsed } = useSidebar();
  const { user, role } = useAuth();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const currentRole = role || SystemRole.ADMIN;
  const currentRoles =
    isMounted && user?.roles && user.roles.length > 0
      ? user.roles
      : [currentRole];

  return (
    <aside
      className={cn(
        "hidden lg:flex flex-col h-dvh overflow-clip border-r border-[var(--border)] bg-[var(--surface)] transition-all duration-300 select-none z-20 shrink-0",
        isCollapsed ? "w-[68px]" : "lg:w-[236px] 2xl:w-[264px]"
      )}
    >
      {/* Brand Header with Prime Wealth Care Logo */}
      <div
        className={cn(
          "shrink-0 flex h-14 2xl:h-16 items-center justify-center border-b border-[var(--border)] bg-[var(--surface)]",
          isCollapsed ? "px-2" : "px-3"
        )}
      >
        <SidebarBrand isCollapsed={isCollapsed} />
      </div>

      {/* Navigation List */}
      <div className="flex-1 min-h-0 overflow-y-auto px-2.5 2xl:px-3 py-3 2xl:py-4">
        <SidebarNav roles={currentRoles} isCollapsed={isCollapsed} />
      </div>

      {/* Sidebar Footer */}
      {!isCollapsed && (
        <div className="shrink-0 border-t border-[var(--border)] p-3">
          <div className="rounded-lg bg-[var(--background)] px-3 py-2.5 border border-[var(--border)] flex items-center justify-between shadow-2xs">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[var(--text-primary)] leading-tight truncate">
                Prime Wealth Care
              </p>
              <p
                className="text-[10px] text-[var(--text-secondary)] leading-tight mt-0.5 truncate"
                suppressHydrationWarning
              >
                {isMounted ? ROLE_LABELS[currentRole] : ROLE_LABELS[SystemRole.ADMIN]}
              </p>
            </div>
            <span className="h-2 w-2 rounded-full bg-[var(--success)] shrink-0 ml-2" />
          </div>
        </div>
      )}
    </aside>
  );
}
