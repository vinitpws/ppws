import React from "react";
import { Sidebar } from "@/components/layout/sidebar";
import { MobileSidebar } from "@/components/layout/mobile-sidebar";
import { Header } from "@/components/layout/header";
import { PwaInstallBanner } from "@/components/pwa/pwa-install-banner";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[var(--background)]">
      {/* Skip Navigation Link for Accessibility & SEO */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[var(--primary)] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* Desktop Left Collapsible Sidebar */}
      <Sidebar />

      {/* Mobile Slide-out Drawer */}
      <MobileSidebar />

      {/* Right Content Area */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Sticky Teal Header */}
        <Header />

        {/* Primary Page Landmark */}
        <main
          id="main-content"
          aria-label="Workspace content"
          className="flex-1 overflow-y-auto"
        >
          {children}
        </main>

        {/* Semantic Footer */}
        <footer className="border-t border-[var(--border)] bg-[var(--surface)] px-6 py-3 text-xs text-[var(--text-secondary)] flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            &copy; {new Date().getFullYear()} Prime Wealth Solutions Pvt. Ltd. All
            rights reserved.
          </span>
          <span className="text-[11px] text-[var(--text-muted)]">
            Insurance &amp; Financial Services Portal
          </span>
        </footer>

        {/* PWA Mobile Install Banner */}
        <PwaInstallBanner />
      </div>
    </div>
  );
}
