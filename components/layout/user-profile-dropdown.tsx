"use client";

import React from "react";
import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { getInitials } from "@/lib/formatters/string";
import { ROLE_LABELS } from "@/lib/constants/roles";
import {
  isPwaStandalone,
  openPwaInstallPrompt,
} from "@/components/pwa/pwa-install-banner";
import {
  User,
  LogOut,
  Laptop,
  ChevronDown,
  Download,
} from "lucide-react";

export function UserProfileDropdown() {
  const { user, role, logout, isLoading } = useAuth();
  const [mounted, setMounted] = React.useState(false);
  const [standalone, setStandalone] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
    setStandalone(isPwaStandalone());
  }, []);

  const displayName =
    mounted && user
      ? user.display_name ||
        `${user.first_name || ""} ${user.last_name || ""}`.trim() ||
        user.email ||
        "Prime Wealth User"
      : "Prime Wealth User";

  const email =
    mounted && user?.email ? user.email : "advisor@primewealthcare.com";
  const roleLabel = mounted && role ? ROLE_LABELS[role] || "Staff" : "Staff";
  const initials = mounted && displayName ? getInitials(displayName) : "PW";
  const avatarSrc =
    mounted && (user?.avatar_url || user?.profile_picture_url)
      ? user.avatar_url || user.profile_picture_url
      : undefined;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex items-center gap-2.5 rounded-lg border border-white/25 bg-white/10 p-1 pr-2.5 text-left text-white hover:bg-[var(--teal-dark)] transition-colors cursor-pointer select-none"
        >
          <Avatar className="h-7 w-7 border-white/30">
            {avatarSrc && <AvatarImage src={avatarSrc} alt={displayName} />}
            <AvatarFallback
              className="bg-white/95 text-[var(--teal-dark)] font-bold"
              suppressHydrationWarning
            >
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="hidden md:flex flex-col">
            <span
              className="text-xs font-semibold text-white leading-tight max-w-[140px] truncate"
              suppressHydrationWarning
            >
              {displayName}
            </span>
            <span
              className="text-[10px] text-white/80 leading-tight"
              suppressHydrationWarning
            >
              {roleLabel}
            </span>
          </div>
          <ChevronDown className="h-3.5 w-3.5 text-white/80 hidden md:block" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1">
            <p
              className="text-xs font-bold text-[var(--text-primary)] leading-none"
              suppressHydrationWarning
            >
              {displayName}
            </p>
            <p
              className="text-[11px] text-[var(--text-muted)] leading-none truncate"
              suppressHydrationWarning
            >
              {email}
            </p>
            <div className="flex flex-wrap items-center gap-1.5 pt-1.5">
              <Badge
                variant="default"
                className="text-[10px]"
                suppressHydrationWarning
              >
                {roleLabel}
              </Badge>
              {mounted && user?.emp_code && (
                <span className="rounded bg-[var(--surface-secondary)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-primary)]">
                  {user.emp_code}
                </span>
              )}
              {mounted && user?.user_branches?.[0] && (
                <span className="rounded bg-[var(--teal-light)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--teal-dark)] truncate max-w-[140px]">
                  {user.user_branches[0]}
                </span>
              )}
            </div>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <Link href="/profile">
            <DropdownMenuItem className="gap-2 cursor-pointer">
              <User className="h-4 w-4 text-[var(--text-muted)]" />
              <span>Profile Settings</span>
            </DropdownMenuItem>
          </Link>
          <Link href="/profile#sessions">
            <DropdownMenuItem className="gap-2 cursor-pointer">
              <Laptop className="h-4 w-4 text-[var(--text-muted)]" />
              <span>Active Sessions</span>
            </DropdownMenuItem>
          </Link>
          {mounted && !standalone && (
            <DropdownMenuItem
              onClick={() => openPwaInstallPrompt()}
              className="gap-2 text-[var(--teal-dark)] focus:text-[var(--teal-dark)] cursor-pointer font-medium"
            >
              <Download className="h-4 w-4" />
              <span>Install App</span>
            </DropdownMenuItem>
          )}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={() => logout()}
          disabled={isLoading}
          className="gap-2 text-[var(--error)] focus:text-[var(--error)] cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
