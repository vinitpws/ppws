"use client";

import React, { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { useSidebar } from "@/hooks/use-sidebar";
import { Menu, Sun, Moon, Search, PanelLeftClose, PanelLeft } from "lucide-react";
import { NotificationPopover } from "./notification-popover";
import { UserProfileDropdown } from "./user-profile-dropdown";
import { useAtom } from "jotai";
import { globalSearchQueryAtom } from "@/stores/search-atom";

export function Header() {
  const { isCollapsed, toggleCollapse, openMobile } = useSidebar();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useAtom(globalSearchQueryAtom);

  useEffect(() => {
    setMounted(true);
  }, []);

  const toggleTheme = () => {
    setTheme(resolvedTheme === "dark" ? "light" : "dark");
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-[var(--teal-dark)]/40 bg-[var(--teal)] px-4 sm:px-6 text-white shadow-xs transition-colors select-none">
      {/* Left: Sidebar Toggles & Global Search */}
      <div className="flex items-center gap-3 flex-1 max-w-xl">
        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={openMobile}
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/25 bg-white/10 text-white hover:bg-[var(--teal-dark)] transition-colors lg:hidden cursor-pointer"
          aria-label="Open mobile navigation"
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* Desktop collapse trigger */}
        <button
          type="button"
          onClick={toggleCollapse}
          className="hidden lg:flex h-9 w-9 items-center justify-center rounded-lg border border-white/25 bg-white/10 text-white hover:bg-[var(--teal-dark)] transition-colors cursor-pointer"
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {isCollapsed ? (
            <PanelLeft className="h-4 w-4" />
          ) : (
            <PanelLeftClose className="h-4 w-4" />
          )}
        </button>

        {/* Global Search Input */}
        <div className="relative w-full max-w-sm hidden sm:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-white/75 pointer-events-none" />
          <input
            type="text"
            placeholder="Search policies, quotations, customers..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-9 w-full rounded-lg border border-white/25 bg-white/12 pl-9 pr-12 text-xs text-white placeholder:text-white/75 focus:outline-none focus:bg-white/20 focus:border-white/50 focus:ring-2 focus:ring-white/25 transition-all"
          />
          <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 hidden md:inline-flex items-center rounded border border-white/25 bg-[var(--teal-dark)]/70 px-1.5 py-0.5 text-[10px] font-mono text-white/90">
            ⌘K
          </kbd>
        </div>
      </div>

      {/* Right Controls: Theme Switcher, Notifications, Profile */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Dark/Light mode toggle */}
        {mounted && (
          <button
            type="button"
            onClick={toggleTheme}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/25 bg-white/10 text-white hover:bg-[var(--teal-dark)] transition-colors cursor-pointer"
            aria-label="Toggle dark/light theme"
            title="Toggle theme"
          >
            {resolvedTheme === "dark" ? (
              <Sun className="h-4 w-4 text-amber-200" />
            ) : (
              <Moon className="h-4 w-4 text-white" />
            )}
          </button>
        )}

        {/* Notification Popover */}
        <NotificationPopover />

        {/* User Profile Avatar Dropdown */}
        <UserProfileDropdown />
      </div>
    </header>
  );
}
