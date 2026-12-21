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
    <div
      data-dashboard-shell=""
      className="fixed inset-0 flex h-dvh w-full overflow-hidden bg-[var(--background)]"
    >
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
      <div className="flex flex-1 flex-col min-w-0 min-h-0 h-full overflow-hidden">
        {/* Top Fixed Header */}
        <Header />

        {/* Primary Page Landmark */}
        <main
          id="main-content"
          aria-label="Workspace content"
          className="flex flex-1 flex-col min-h-0 overflow-y-auto overscroll-contain"
        >
          <div className="flex-1 min-w-0">{children}</div>

          {/* Semantic Footer inside scroll container so mobile & 13" laptops keep full viewport height */}
          <footer className="mt-auto shrink-0 border-t border-[var(--border)] bg-[var(--surface)] px-3.5 sm:px-5 2xl:px-6 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] flex flex-col sm:flex-row items-center justify-between gap-0.5 sm:gap-3">
            <p className="text-center sm:text-left text-[11px] sm:text-xs text-[var(--text-secondary)] leading-tight">
              &copy; {new Date().getFullYear()}{" "}
              <span className="font-semibold text-[var(--text-primary)]">
                Prime Wealth Solutions Pvt. Ltd.
              </span>
              <span className="hidden sm:inline text-[var(--text-muted)]">
                {" "}All rights reserved.
              </span>
            </p>
            <p className="inline-flex items-center gap-1.5 text-[10.5px] sm:text-[11px] text-[var(--text-muted)] leading-tight">
              <span className="h-1.5 w-1.5 rounded-full bg-[#176B64]" />
              <span>Insurance &amp; Financial Services Portal</span>
            </p>
          </footer>
        </main>

        {/* PWA Mobile Install Banner */}
        <PwaInstallBanner />
      </div>
    </div>
  );
}
