"use client";

import { useCallback } from "react";
import { useAtom } from "jotai";
import { sidebarCollapsedAtom, mobileSidebarOpenAtom } from "@/stores/ui-atom";

export function useSidebar() {
  const [isCollapsed, setIsCollapsed] = useAtom(sidebarCollapsedAtom);
  const [isMobileOpen, setIsMobileOpen] = useAtom(mobileSidebarOpenAtom);

  const toggleCollapse = useCallback(
    () => setIsCollapsed((prev) => !prev),
    [setIsCollapsed]
  );
  const openMobile = useCallback(
    () => setIsMobileOpen(true),
    [setIsMobileOpen]
  );
  const closeMobile = useCallback(
    () => setIsMobileOpen(false),
    [setIsMobileOpen]
  );
  const toggleMobile = useCallback(
    () => setIsMobileOpen((prev) => !prev),
    [setIsMobileOpen]
  );

  return {
    isCollapsed,
    toggleCollapse,
    isMobileOpen,
    openMobile,
    closeMobile,
    toggleMobile,
  };
}
