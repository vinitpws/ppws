"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { SystemRoleType } from "@/lib/constants/roles";
import { Skeleton } from "@/components/ui/skeleton";

interface ProtectedRouteProps {
  allowedRoles: SystemRoleType[];
  redirectTo?: string;
  children: React.ReactNode;
}

/**
 * Client-side route guard checking the logged-in user's roles array against `allowedRoles`.
 * Redirects unauthorized users cleanly to `redirectTo` (default `/dashboard`).
 */
export function ProtectedRoute({
  allowedRoles,
  redirectTo = "/dashboard",
  children,
}: ProtectedRouteProps) {
  const router = useRouter();
  const { user, role, isLoading } = useAuth();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const userRoles: SystemRoleType[] =
    user?.roles && user.roles.length > 0
      ? user.roles
      : role
        ? [role]
        : [];

  const isAuthorized =
    allowedRoles.length === 0 ||
    userRoles.some((r) => allowedRoles.includes(r));

  useEffect(() => {
    if (!mounted || isLoading) return;
    if (!isAuthorized) {
      router.replace(redirectTo);
    }
  }, [mounted, isLoading, isAuthorized, redirectTo, router]);

  if (!mounted || isLoading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-10 w-64 rounded-lg" />
        <Skeleton className="h-40 w-full rounded-xl" />
      </div>
    );
  }

  if (!isAuthorized) {
    return null;
  }

  return <>{children}</>;
}
