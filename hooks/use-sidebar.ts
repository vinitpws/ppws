"use client";

import { useAtom } from "jotai";
import { sidebarCollapsedAtom, mobileSidebarOpenAtom } from "@/stores/ui-atom";

export function useSidebar() {
  const [isCollapsed, setIsCollapsed] = useAtom(sidebarCollapsedAtom);
  const [isMobileOpen, setIsMobileOpen] = useAtom(mobileSidebarOpenAtom);

  return {
    isCollapsed,
    toggleCollapse: () => setIsCollapsed((prev) => !prev),
    isMobileOpen,
    openMobile: () => setIsMobileOpen(true),
    closeMobile: () => setIsMobileOpen(false),
    toggleMobile: () => setIsMobileOpen((prev) => !prev),
  };
}
