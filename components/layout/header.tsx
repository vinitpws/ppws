"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { useSidebar } from "@/hooks/use-sidebar";
import { Menu, Sun, Moon, Search, PanelLeftClose, PanelLeft, X } from "lucide-react";
import { NotificationPopover } from "./notification-popover";
import { UserProfileDropdown } from "./user-profile-dropdown";
import { ModuleSearch } from "./module-search";
import { AutoFillHeaderButton } from "./auto-fill-button";

export function Header() {
  const { isCollapsed, toggleCollapse, openMobile } = useSidebar();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const toggleTheme = () => {
    setTheme(resolvedTheme === "dark" ? "light" : "dark");
  };

  return (
    <header className="shrink-0 relative z-30 w-full border-b border-[var(--border)] bg-[var(--surface)] text-[var(--text-primary)] shadow-2xs transition-colors select-none">
      <div className="flex h-14 2xl:h-16 w-full items-center justify-between gap-2 sm:gap-3 px-3.5 sm:px-5 2xl:px-6">
        {/* Left: Sidebar Toggles, Mobile Brand Mark & Module Search */}
        <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
          {/* Mobile menu trigger */}
          <button
            type="button"
            onClick={openMobile}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:border-[var(--teal)]/45 hover:bg-[var(--surface-secondary)] hover:text-[var(--text-primary)] transition-colors lg:hidden cursor-pointer shrink-0"
            aria-label="Open mobile navigation"
          >
            <Menu className="h-5 w-5" />
          </button>

          {/* Compact Mobile Brand Link */}
          <Link
            href="/dashboard"
            className="flex items-center gap-2 min-w-0 lg:hidden"
            aria-label="Prime Wealth Care Dashboard"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icons/pws-mark.png"
              alt="Prime Wealth Care"
              className="h-7 w-7 rounded-md object-contain shrink-0"
            />
            <span className="hidden min-[440px]:inline text-xs font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
              Prime Wealth Care
            </span>
          </Link>

          {/* Desktop collapse trigger */}
          <button
            type="button"
            onClick={toggleCollapse}
            className="hidden lg:flex h-9 w-9 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer shrink-0"
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {isCollapsed ? (
              <PanelLeft className="h-4.5 w-4.5" />
            ) : (
              <PanelLeftClose className="h-4.5 w-4.5" />
            )}
          </button>

          {/* Left-Side Module Search */}
          <div className="hidden md:block w-full max-w-xs lg:max-w-sm 2xl:max-w-md">
            <ModuleSearch />
          </div>
        </div>

        {/* Right Controls: Auto Fill (Local), Mobile Search Toggle, Theme, Notifications, Profile */}
        <div className="flex items-center justify-end gap-1.5 sm:gap-2 shrink-0">
          <AutoFillHeaderButton />

          {/* Mobile Search Toggle */}
          <button
            type="button"
            onClick={() => setMobileSearchOpen((prev) => !prev)}
            className="flex md:hidden h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] shadow-2xs hover:border-[var(--teal)]/45 hover:bg-[var(--surface-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            aria-label="Search modules"
          >
            {mobileSearchOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Search className="h-4 w-4" />
            )}
          </button>

          {/* Light / Dark Toggle */}
          {mounted && (
            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] shadow-2xs hover:border-[var(--teal)]/45 hover:bg-[var(--surface-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              aria-label="Toggle dark/light theme"
              title="Toggle theme"
            >
              {resolvedTheme === "dark" ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          )}

          {/* Notification Popover */}
          <NotificationPopover />

          {/* User Profile Avatar Dropdown */}
          <UserProfileDropdown />
        </div>
      </div>

      {/* Mobile Expandable Module Search Bar */}
      {mobileSearchOpen && (
        <div className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 md:hidden">
          <ModuleSearch />
        </div>
      )}
    </header>
  );
}
