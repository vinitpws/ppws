import React from "react";
import Link from "next/link";
import { LogIn, Zap } from "lucide-react";
import { AutoFillHeaderButton } from "@/components/layout/auto-fill-button";

export default function PublicQuickQuoteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col bg-[#F4F8FB]">
      {/* Clean Solid Top Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#E2E8F0] bg-white px-4 sm:px-8 py-3 shadow-2xs">
        <Link href="/quick-quotations/create" className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/Final-logo.svg"
            alt="Prime Wealth Care"
            className="h-10 w-auto object-contain"
          />
          <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-[#DDF2EC] px-2.5 py-0.5 text-[11px] font-semibold text-[#176B64]">
            <Zap className="h-3 w-3" />
            Quick Quotation Engine
          </span>
        </Link>

        <div className="flex items-center gap-2.5">
          <AutoFillHeaderButton />
          <Link
            href="/login"
            className="inline-flex items-center gap-2 rounded-lg bg-[#176B64] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#10534E]"
          >
            <LogIn className="h-3.5 w-3.5" />
            Advisor Sign In
          </Link>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-[#E2E8F0] bg-white px-6 py-3 text-center text-xs text-[#64748B]">
        &copy; {new Date().getFullYear()} Prime Wealth Care • Instant Insurance Quotation Utility
      </footer>
    </div>
  );
}
