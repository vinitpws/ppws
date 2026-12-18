"use client";

import React from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ArrowRight, HeartPulse, Plane } from "lucide-react";

interface BajajCategoryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  companyName?: string;
  onSelectCategory: (category: "HEALTH" | "TRAVEL") => void;
}

/**
 * Clean flat-solid popup modal to select Health or Travel insurance for Bajaj Quick Quotation.
 */
export function BajajCategoryModal({
  open,
  onOpenChange,
  companyName = "BAJAJ ALLIANZ GENERAL INSURANCE",
  onSelectCategory,
}: BajajCategoryModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg rounded-2xl border border-[var(--border)] bg-white p-6 shadow-xl">
        <DialogHeader className="space-y-1.5 text-left">
          <span className="inline-flex w-fit items-center rounded-full border border-[#BFDBFE] bg-[#EAF3FA] px-2.5 py-0.5 text-[11px] font-semibold text-[#205F99]">
            {companyName}
          </span>
          <DialogTitle className="text-lg font-bold text-[#173F5F]">
            Select Insurance Category
          </DialogTitle>
          <DialogDescription className="text-xs text-[#64748B]">
            Choose the line of business to launch the Bajaj Quick Quotation builder.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => onSelectCategory("HEALTH")}
            className="group flex flex-col justify-between rounded-xl border-2 border-[#BFDBFE] bg-[#EAF3FA]/60 p-5 text-left transition-colors hover:border-[#205F99] hover:bg-[#EAF3FA] cursor-pointer"
          >
            <div className="space-y-3">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#205F99] text-white">
                <HeartPulse className="h-5 w-5" />
              </span>
              <div>
                <h4 className="text-sm font-bold text-[#173F5F]">HEALTH</h4>
                <p className="mt-1 text-xs text-[#475569]">
                  Individual &amp; Family Floater health cover with instant rider calculation.
                </p>
              </div>
            </div>
            <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#205F99]">
              <span>Continue to Health</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSelectCategory("TRAVEL")}
            className="group flex flex-col justify-between rounded-xl border-2 border-[#CBD5E1] bg-slate-50/80 p-5 text-left transition-colors hover:border-[#238F83] hover:bg-[#E8F5F2] cursor-pointer"
          >
            <div className="space-y-3">
              <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#176B64] text-white">
                <Plane className="h-5 w-5" />
              </span>
              <div>
                <h4 className="text-sm font-bold text-[#173F5F]">TRAVEL</h4>
                <p className="mt-1 text-xs text-[#475569]">
                  International &amp; domestic travel protection plans for trips and families.
                </p>
              </div>
            </div>
            <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#176B64]">
              <span>Continue to Travel</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </div>
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
