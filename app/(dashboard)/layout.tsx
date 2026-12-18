import React from "react";
import { Sidebar } from "@/components/layout/sidebar";
import { MobileSidebar } from "@/components/layout/mobile-sidebar";
import { Header } from "@/components/layout/header";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen w-full bg-[var(--background)]">
      {/* Desktop Left Collapsible Sidebar */}
      <Sidebar />

      {/* Mobile Slide-out Drawer */}
      <MobileSidebar />

      {/* Right Content Area */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Sticky Header with Search, Theme Switcher, Notifications & Profile */}
        <Header />

        {/* Dynamic Page Content */}
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
