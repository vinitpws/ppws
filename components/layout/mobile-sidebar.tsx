"use client";

import React, { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useSidebar } from "@/hooks/use-sidebar";
import { useAuth } from "@/hooks/use-auth";
import { ROLE_LABELS, SystemRole } from "@/lib/constants/roles";
import { X } from "lucide-react";
import { SidebarBrand } from "./sidebar-brand";
import { SidebarNav } from "./sidebar-nav";

export function MobileSidebar() {
  const pathname = usePathname();
  const { isMobileOpen, closeMobile } = useSidebar();
  const { user, role } = useAuth();
  const previousPathnameRef = useRef(pathname);

  const currentRole = role || SystemRole.ADMIN;
  const currentRoles =
    user?.roles && user.roles.length > 0 ? user.roles : [currentRole];

  // Auto-close drawer only when the route actually changes
  useEffect(() => {
    if (previousPathnameRef.current !== pathname) {
      previousPathnameRef.current = pathname;
      closeMobile();
    }
  }, [pathname, closeMobile]);

  // Close drawer on Escape key press
  useEffect(() => {
    if (!isMobileOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeMobile();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMobileOpen, closeMobile]);

  if (!isMobileOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[60] lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Mobile navigation"
    >
      {/* Backdrop Overlay */}
      <div
        className="fixed inset-0 bg-[#173F5F]/45 backdrop-blur-xs transition-opacity"
        onClick={closeMobile}
        aria-hidden="true"
      />

      {/* Drawer */}
      <aside className="fixed inset-y-0 left-0 w-[290px] max-w-[85vw] bg-[var(--surface)] shadow-2xl flex flex-col border-r border-[var(--border)] animate-in slide-in-from-left duration-200">
        {/* Brand Header */}
        <div className="relative flex h-14 shrink-0 items-center justify-center border-b border-[var(--border)] bg-[var(--surface)] px-12">
          <SidebarBrand onNavigate={closeMobile} />
          <button
            type="button"
            onClick={closeMobile}
            className="absolute right-3 text-[var(--text-secondary)] hover:text-[var(--text-primary)] p-1.5 rounded-lg border border-[var(--border)] hover:bg-[var(--surface-secondary)] cursor-pointer shrink-0 transition-colors"
            aria-label="Close navigation menu"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Items */}
        <div className="flex-1 min-h-0 overflow-y-auto px-3.5 py-4">
          <SidebarNav roles={currentRoles} onItemClick={closeMobile} />
        </div>

        {/* Footer */}
        <div className="shrink-0 border-t border-[var(--border)] bg-[var(--background)] px-4 py-3 flex items-center justify-between">
          <span className="text-[11px] font-semibold text-[var(--text-primary)] truncate">
            Prime Wealth Care
          </span>
          <span className="text-[10px] font-medium text-[var(--text-secondary)] truncate">
            {ROLE_LABELS[currentRole]}
          </span>
        </div>
      </aside>
    </div>
  );
}
