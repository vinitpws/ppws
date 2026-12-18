"use client";

import React from "react";
import Link from "next/link";
import { ShieldAlert, ArrowLeft, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { ROLE_LABELS, ROLE_DEFAULT_ROUTES } from "@/lib/constants/roles";

export default function UnauthorizedPage() {
  const { role, logout, isLoading } = useAuth();
  const roleName = role ? ROLE_LABELS[role] : "Your account";
  const defaultRoute = role ? ROLE_DEFAULT_ROUTES[role] : "/login";

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center p-6 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--error)]/10 text-[var(--error)] mb-6">
        <ShieldAlert className="h-8 w-8" />
      </div>

      <span className="text-xs font-bold uppercase tracking-widest text-[var(--error)] mb-2">
        403 Access Restricted
      </span>
      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
        Insufficient Privileges
      </h1>
      <p className="mt-3 max-w-md text-sm text-[var(--text-secondary)]">
        {roleName} does not have administrative permission to view this section. Please navigate to your designated workspace or switch to an authorized account.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        {role && defaultRoute !== "/unauthorized" ? (
          <Link href={defaultRoute}>
            <Button className="gap-2">
              <ArrowLeft className="h-4 w-4" />
              Go to My Workspace
            </Button>
          </Link>
        ) : null}
        <Button
          variant="outline"
          onClick={() => logout()}
          disabled={isLoading}
          className="gap-2 text-[var(--error)] border-[var(--error)]/20 hover:bg-[var(--error)]/10"
        >
          <LogOut className="h-4 w-4" />
          Sign In with Another Account
        </Button>
      </div>
    </div>
  );
}
