"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, ChevronRight, ShieldCheck } from "lucide-react";

interface BajajFormHeaderProps {
  title: string;
  subtitle: string;
  isEditMode?: boolean;
  onBack: () => void;
  companyHref?: string;
  homeHref?: string;
}

export function BajajFormHeader({
  title,
  subtitle,
  isEditMode = false,
  onBack,
  companyHref = "/admin/quotations/full-quotations/create",
  homeHref = "/admin/quotations",
}: BajajFormHeaderProps) {
  return (
    <section className="rounded-t-2xl rounded-b-xl bg-gradient-to-r from-[#0b7ac0] to-[#095a92] px-4 py-3.5 sm:px-5 sm:py-4 2xl:px-6 2xl:py-5 text-white shadow-md">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
        <div className="flex items-start sm:items-center gap-3 sm:gap-3.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to providers"
            className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-white/20 text-white backdrop-blur-xs transition-colors hover:bg-white/30 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base sm:text-lg 2xl:text-xl font-bold tracking-tight">
                {title}
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                <ShieldCheck className="h-3 w-3" />
                BAJAJ HEALTH
              </span>
              {isEditMode && (
                <span className="rounded-full bg-[#FACC15] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#173F5F]">
                  EDIT MODE
                </span>
              )}
            </div>
            <p className="text-xs sm:text-[13px] text-white/85">{subtitle}</p>
          </div>
        </div>

        {/* Breadcrumb Pill */}
        <nav
          aria-label="Breadcrumb"
          className="inline-flex items-center gap-1.5 self-start lg:self-auto rounded-full bg-white/15 px-3.5 py-1.5 text-[11px] font-medium text-white/90 backdrop-blur-xs"
        >
          <Link href={homeHref} className="hover:text-white transition-colors">
            Home
          </Link>
          <ChevronRight className="h-3 w-3 text-white/60" />
          <Link
            href={companyHref}
            className="hover:text-white transition-colors"
          >
            Quote
          </Link>
          <ChevronRight className="h-3 w-3 text-white/60" />
          <span className="font-bold text-white">Bajaj</span>
        </nav>
      </div>
    </section>
  );
}
