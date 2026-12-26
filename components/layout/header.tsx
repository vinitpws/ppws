"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { useSidebar } from "@/hooks/use-sidebar";
import {
  Menu,
  Sun,
  Moon,
  Zap,
  Snowflake,
  Wind,
  PartyPopper,
  Check,
  Search,
  PanelLeftClose,
  PanelLeft,
  X,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { NotificationPopover } from "./notification-popover";
import { UserProfileDropdown } from "./user-profile-dropdown";
import { ModuleSearch } from "./module-search";
import { AutoFillHeaderButton } from "./auto-fill-button";

export function Header() {
  const pathname = usePathname();
  const { isCollapsed, toggleCollapse, openMobile } = useSidebar();
  const { theme, resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isAuthPage = Boolean(
    pathname?.startsWith("/login") ||
      pathname?.startsWith("/forgot-password") ||
      pathname?.startsWith("/reset-password") ||
      pathname?.startsWith("/auth")
  );

  const activeTheme = (mounted ? (theme || resolvedTheme || "light") : "light") as
    | "light"
    | "dark"
    | "cyberpunk"
    | "christmas"
    | "sankranti"
    | "newyear";

  const effectiveVisualTheme =
    isAuthPage &&
    (activeTheme === "cyberpunk" ||
      activeTheme === "christmas" ||
      activeTheme === "sankranti" ||
      activeTheme === "newyear")
      ? "light"
      : activeTheme;

  const themeMeta = [
    {
      id: "light" as const,
      label: "Light",
      hint: "Clean Enterprise",
      icon: Sun,
      swatch: "bg-sky-500",
      iconClass: "text-amber-500",
    },
    {
      id: "dark" as const,
      label: "Dark",
      hint: "Midnight Slate",
      icon: Moon,
      swatch: "bg-slate-600",
      iconClass: "text-sky-400",
    },
    {
      id: "cyberpunk" as const,
      label: "Cyberpunk",
      hint: "Futuristic Neon HUD",
      icon: Zap,
      swatch: "bg-gradient-to-r from-[#00F0FF] to-[#FF2A85]",
      iconClass: "text-[#00F0FF]",
    },
    {
      id: "christmas" as const,
      label: "Winter",
      hint: "Snowfall & Frost Mounds",
      icon: Snowflake,
      swatch: "bg-gradient-to-r from-[#E0F2FE] via-[#FFFFFF] to-[#38BDF8]",
      iconClass: "text-[#0284C7]",
    },
    {
      id: "sankranti" as const,
      label: "Makar Sankranti",
      hint: "Uttarayan Flying Kites",
      icon: Wind,
      swatch: "bg-gradient-to-r from-[#EA580C] to-[#0EA5E9]",
      iconClass: "text-[#EA580C]",
    },
    {
      id: "newyear" as const,
      label: "Happy New Year",
      hint: "Bottle Pop, Balloons & 2027",
      icon: PartyPopper,
      swatch: "bg-gradient-to-r from-[#F59E0B] via-[#FDE047] to-[#EC4899]",
      iconClass: "text-[#D97706]",
    },
  ];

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

          {/* Theme Switcher: Light / Dark / Cyberpunk / Christmas / Sankranti */}
          {mounted && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className={cn(
                    "flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] shadow-2xs transition-colors cursor-pointer",
                    effectiveVisualTheme === "cyberpunk"
                      ? "border-[#00F0FF]/55 bg-[#0C1029] text-[#00F0FF] shadow-[0_0_12px_rgba(0,240,255,0.28)] hover:border-[#00F0FF] hover:bg-[#12183A]"
                      : effectiveVisualTheme === "christmas"
                        ? "border-[#38BDF8]/55 bg-[#F0F9FF] text-[#0284C7] shadow-[0_0_10px_rgba(56,189,248,0.2)] hover:border-[#0284C7]/60 hover:bg-[#E0F2FE]"
                        : effectiveVisualTheme === "sankranti"
                          ? "border-[#EA580C]/45 bg-[#FFF7ED] text-[#EA580C] shadow-[0_0_10px_rgba(234,88,12,0.16)] hover:border-[#EA580C] hover:bg-[#FFEDD5]"
                          : effectiveVisualTheme === "newyear"
                            ? "border-[#F59E0B]/55 bg-[#FFFBEB] text-[#B45309] shadow-[0_0_10px_rgba(245,158,11,0.22)] hover:border-[#D97706] hover:bg-[#FEF3C7]"
                            : "hover:border-[var(--teal)]/45 hover:bg-[var(--surface-secondary)] hover:text-[var(--text-primary)]"
                  )}
                  aria-label="Select theme (Light, Dark, Cyberpunk, Christmas, Makar Sankranti, Happy New Year)"
                  title={`Theme: ${activeTheme.charAt(0).toUpperCase() + activeTheme.slice(1)} (Press D to switch)`}
                >
                  {effectiveVisualTheme === "dark" ? (
                    <Moon className="h-4 w-4 text-amber-400" />
                  ) : effectiveVisualTheme === "cyberpunk" ? (
                    <Zap className="h-4 w-4 text-[#00F0FF]" />
                  ) : effectiveVisualTheme === "christmas" ? (
                    <Snowflake className="h-4 w-4 text-[#0284C7]" />
                  ) : effectiveVisualTheme === "sankranti" ? (
                    <Wind className="h-4 w-4 text-[#EA580C]" />
                  ) : effectiveVisualTheme === "newyear" ? (
                    <PartyPopper className="h-4 w-4 text-[#D97706]" />
                  ) : (
                    <Sun className="h-4 w-4 text-amber-500" />
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuLabel className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Interface Theme
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {themeMeta.map((item) => {
                  const Icon = item.icon;
                  const isSelected = activeTheme === item.id;
                  return (
                    <DropdownMenuItem
                      key={item.id}
                      onClick={() => setTheme(item.id)}
                      className={cn(
                        "flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-md cursor-pointer",
                        isSelected &&
                        "bg-[var(--surface-secondary)] font-semibold text-[var(--text-primary)]"
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={cn(
                            "flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--background)]",
                            item.id === "cyberpunk" &&
                            "border-[#00F0FF]/45 bg-[#070B1E] shadow-[0_0_8px_rgba(0,240,255,0.22)]",
                            item.id === "christmas" &&
                            "border-[#38BDF8]/50 bg-[#F0F9FF] shadow-[0_0_8px_rgba(56,189,248,0.18)]",
                            item.id === "sankranti" &&
                            "border-[#EA580C]/40 bg-[#FFF7ED] shadow-[0_0_8px_rgba(234,88,12,0.16)]",
                            item.id === "newyear" &&
                            "border-[#F59E0B]/45 bg-[#FFFBEB] shadow-[0_0_8px_rgba(245,158,11,0.2)]"
                          )}
                        >
                          <Icon className={cn("h-3.5 w-3.5", item.iconClass)} />
                        </span>
                        <div className="flex flex-col min-w-0">
                          <span className="text-xs font-semibold leading-tight flex items-center gap-1.5">
                            {item.label}
                            {item.id === "cyberpunk" && (
                              <span className="rounded px-1 py-0.2 text-[9px] font-bold uppercase tracking-wider bg-[#00F0FF]/15 text-[#00F0FF] border border-[#00F0FF]/40">
                                HUD
                              </span>
                            )}
                            {item.id === "christmas" && (
                              <span className="rounded px-1 py-0.2 text-[9px] font-bold uppercase tracking-wider bg-sky-500/12 text-[#0284C7] border border-sky-500/35">
                                SNOW
                              </span>
                            )}
                            {item.id === "sankranti" && (
                              <span className="rounded px-1 py-0.2 text-[9px] font-bold uppercase tracking-wider bg-[#EA580C]/12 text-[#EA580C] border border-[#EA580C]/35">
                                KITE
                              </span>
                            )}
                            {item.id === "newyear" && (
                              <span className="rounded px-1 py-0.2 text-[9px] font-bold uppercase tracking-wider bg-amber-500/15 text-[#B45309] border border-amber-500/40">
                                2027
                              </span>
                            )}
                          </span>
                          <span className="text-[10px] text-[var(--text-muted)] leading-tight truncate">
                            {item.hint}
                          </span>
                        </div>
                      </div>
                      {isSelected && (
                        <Check className="h-3.5 w-3.5 shrink-0 text-[var(--teal)]" />
                      )}
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>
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
