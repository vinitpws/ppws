"use client";

import React, { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { usePathname } from "next/navigation";
import { SnowflakeCanvas } from "@/components/christmas/SnowflakeCanvas";

/**
 * Renders the Winter / Christmas crystalline HTML5 Canvas snowfall across the
 * full website (outside authentication routes) with a clean light theme.
 */
export function Snowfall() {
  const { theme, resolvedTheme } = useTheme();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isAuthPage = Boolean(
    pathname?.startsWith("/login") ||
      pathname?.startsWith("/forgot-password") ||
      pathname?.startsWith("/reset-password") ||
      pathname?.startsWith("/auth")
  );

  const activeTheme = mounted ? theme || resolvedTheme || "light" : "light";

  if (!mounted || activeTheme !== "christmas" || isAuthPage) {
    return null;
  }

  return <SnowflakeCanvas />;
}
