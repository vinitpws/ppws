"use client";

import React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Bell,
  Building2,
  Car,
  ChevronRight,
  HardHat,
  HeartPulse,
  Plane,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

interface BajajCategoryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  companyName?: string;
  companyLogo?: string;
  onSelectCategory: (category: "HEALTH" | "TRAVEL") => void;
}

interface ProductLineCard {
  id: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  iconBg: string;
  iconColor: string;
  active: boolean;
  category?: "HEALTH" | "TRAVEL";
}

const BAJAJ_PRODUCT_LINES: ProductLineCard[] = [
  {
    id: "health",
    title: "HEALTH",
    description: "Comprehensive medical and health protection plans",
    icon: HeartPulse,
    iconBg: "bg-[#DDF2EC]",
    iconColor: "text-[#16845B]",
    active: true,
    category: "HEALTH",
  },
  {
    id: "travel",
    title: "TRAVEL & OVERSEAS",
    description: "Individual and Family international & domestic travel cover",
    icon: Plane,
    iconBg: "bg-[#EAF3FA]",
    iconColor: "text-[#205F99]",
    active: true,
    category: "TRAVEL",
  },
  {
    id: "motor",
    title: "MOTOR",
    description: "Car, bike, and commercial vehicle insurance",
    icon: Car,
    iconBg: "bg-[#FEF3C7]",
    iconColor: "text-[#B76E12]",
    active: false,
  },
  {
    id: "ipa",
    title: "INDIVIDUAL PERSONAL ACCIDENT",
    description: "Accidental disability and death protection cover",
    icon: ShieldAlert,
    iconBg: "bg-[#F3E8FF]",
    iconColor: "text-[#7E22CE]",
    active: false,
  },
  {
    id: "sme",
    title: "SMALL & MEDIUM ENTERPRISE",
    description: "Custom protection packages for small & medium businesses",
    icon: Building2,
    iconBg: "bg-[#E0E7FF]",
    iconColor: "text-[#4338CA]",
    active: false,
  },
  {
    id: "wc",
    title: "WORKMEN COMPENSATION",
    description: "Employer liability and workplace compensation coverage",
    icon: HardHat,
    iconBg: "bg-[#F1F5F9]",
    iconColor: "text-[#475569]",
    active: false,
  },
];

/**
 * Clean 6-card popup modal to select Product Category for Bajaj Quick Quotation.
 */
export function BajajCategoryModal({
  open,
  onOpenChange,
  companyName,
  companyLogo: _companyLogo,
  onSelectCategory,
}: BajajCategoryModalProps) {
  void _companyLogo;
  const displayCompany = companyName?.trim()
    ? companyName
    : "Bajaj General Insurance";

  const handleCardClick = (item: ProductLineCard) => {
    if (item.active && item.category) {
      onSelectCategory(item.category);
      return;
    }
    toast.info(`${item.title} is coming soon. We will notify you once enabled.`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-1.25rem)] sm:w-full sm:max-w-[780px] 2xl:max-w-[820px] max-h-[90dvh] flex flex-col p-0 gap-0 overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-xl">
        {/* Clean Header */}
        <div className="flex items-start gap-3 px-4 pt-4 pb-3 sm:px-6 sm:pt-5 sm:pb-4 pr-12 shrink-0 border-b border-[#F1F5F9]">
          <span className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-[#EAF3FA] text-[#205F99]">
            <Sparkles className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
          </span>
          <div className="min-w-0">
            <DialogTitle className="text-base sm:text-lg font-bold text-[#173F5F] leading-snug">
              Select Product Category
            </DialogTitle>
            <DialogDescription className="mt-0.5 text-[11.5px] sm:text-xs 2xl:text-sm text-[#64748B]">
              {displayCompany} offers multiple product lines. Select a category to continue:
            </DialogDescription>
          </div>
        </div>

        {/* 3x2 Product Category Grid */}
        <div className="flex-1 overflow-y-auto px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-3.5 2xl:gap-4">
            {BAJAJ_PRODUCT_LINES.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleCardClick(item)}
                  className={cn(
                    "relative overflow-hidden group flex flex-col justify-between rounded-xl border bg-white p-3.5 sm:p-4 text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#205F99]",
                    item.active
                      ? "border-[#E2E8F0] hover:border-[#205F99] hover:shadow-md"
                      : "border-[#E2E8F0] bg-[#F8FAFC]/80 hover:border-amber-300"
                  )}
                >
                  <div className={cn(!item.active && "opacity-80")}>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          "inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl",
                          item.iconBg,
                          item.iconColor
                        )}
                      >
                        <Icon className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
                      </span>

                      <span
                        className={cn(
                          "rounded-full border px-2.5 py-0.5 text-[10.5px] sm:text-[11px] font-semibold",
                          item.active
                            ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#16845B]"
                            : "border-amber-200 bg-amber-50 text-amber-700"
                        )}
                      >
                        {item.active ? "Active" : "Coming Soon"}
                      </span>
                    </div>

                    <h4
                      className={cn(
                        "mt-2.5 sm:mt-3.5 text-xs sm:text-[13px] font-bold uppercase tracking-wide transition-colors",
                        item.active
                          ? "text-[#173F5F] group-hover:text-[#205F99]"
                          : "text-[#173F5F]"
                      )}
                    >
                      {item.title}
                    </h4>
                    <p className="mt-1 text-[11.5px] sm:text-xs text-[#64748B] leading-relaxed sm:min-h-[34px]">
                      {item.description}
                    </p>
                  </div>

                  <div className="mt-3 sm:mt-4 flex items-center justify-between border-t border-[#F1F5F9] pt-2.5 sm:pt-3">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 text-xs font-semibold",
                        item.active ? "text-[#205F99]" : "text-amber-700"
                      )}
                    >
                      {!item.active && <Bell className="h-3.5 w-3.5" />}
                      {item.active ? "Create Quotation" : "Notify Me"}
                    </span>
                    <span
                      className={cn(
                        "inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors",
                        item.active
                          ? "bg-[#EAF3FA] text-[#205F99] group-hover:bg-[#205F99] group-hover:text-white"
                          : "bg-amber-50 text-amber-600 group-hover:bg-amber-100"
                      )}
                    >
                      {item.active ? (
                        <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                      ) : (
                        <Bell className="h-3.5 w-3.5" />
                      )}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Clean Footer */}
        <div className="shrink-0 flex items-center justify-end border-t border-[#F1F5F9] px-4 py-3 sm:px-6 sm:py-3.5">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="bg-[#F1F5F9] text-[#173F5F] hover:bg-[#E2E8F0] px-4"
          >
            Cancel
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
