"use client";

import React from "react";
import Link from "next/link";
import { useAuth } from "@/hooks/use-auth";
import { usePwaInstall } from "@/hooks/use-pwa-install";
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
  User,
  LogOut,
  Download,
  CheckCircle2,
  ChevronDown,
} from "lucide-react";

export function UserProfileDropdown() {
  const { user, role, logout, isLoading } = useAuth();
  const { isInstalled, installApp } = usePwaInstall();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const displayName =
    mounted && user
      ? user.display_name ||
        `${user.first_name || ""} ${user.last_name || ""}`.trim() ||
        user.email ||
        "Enterprise User"
      : "Enterprise User";

  const email =
    mounted && user?.email ? user.email : "advisor@primewealthcare.com";
  const roleLabel = mounted && role ? ROLE_LABELS[role] || "Staff" : "Staff";
  const initials = mounted && displayName ? getInitials(displayName) : "PW";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex h-9 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-1.5 md:px-2.5 text-left text-[var(--text-primary)] shadow-2xs hover:border-[var(--teal)]/45 hover:bg-[var(--surface-secondary)] transition-colors cursor-pointer select-none"
        >
          <Avatar className="h-6.5 w-6.5 border border-[var(--border)]">
            {user?.avatar_url && <AvatarImage src={user.avatar_url} />}
            <AvatarFallback
              className="bg-[var(--section-blue)] text-[var(--primary)] text-[10px] font-bold"
              suppressHydrationWarning
            >
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="hidden md:flex flex-col justify-center gap-0.5">
            <span
              className="text-xs font-semibold text-[var(--text-primary)] leading-none max-w-[125px] truncate"
              suppressHydrationWarning
            >
              {displayName}
            </span>
            <span
              className="text-[10px] text-[var(--text-secondary)] leading-none"
              suppressHydrationWarning
            >
              {roleLabel}
            </span>
          </div>
          <ChevronDown className="h-3.5 w-3.5 text-[var(--text-secondary)] hidden md:block shrink-0" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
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
            <div className="pt-1.5">
              <Badge
                variant="default"
                className="text-[10px]"
                suppressHydrationWarning
              >
                {roleLabel}
              </Badge>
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
          <DropdownMenuItem
            onClick={() => void installApp()}
            className="gap-2 cursor-pointer"
          >
            {isInstalled ? (
              <CheckCircle2 className="h-4 w-4 text-[var(--success)]" />
            ) : (
              <Download className="h-4 w-4 text-[var(--primary)]" />
            )}
            <span className="flex-1">
              {isInstalled ? "App Installed (PWA)" : "Install App (PWA)"}
            </span>
          </DropdownMenuItem>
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
