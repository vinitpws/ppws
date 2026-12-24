"use client";

import React, { useEffect, useState } from "react";
import { Info } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";

interface FieldInfoTooltipProps {
  title?: string;
  content: React.ReactNode;
  ariaLabel?: string;
  brandTone?: "crimson" | "teal" | "blue";
  className?: string;
}

/**
 * Responsive field validation tooltip:
 * - Desktop (`>= md`): polished floating Tooltip with header and arrow.
 * - Mobile (`< md`): bottom-up slide-over Drawer (`side="bottom"`).
 */
export function FieldInfoTooltip({
  title,
  content,
  ariaLabel,
  brandTone = "crimson",
  className,
}: FieldInfoTooltipProps) {
  const [mounted, setMounted] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const isDesktop = useMediaQuery("(min-width: 768px)");

  useEffect(() => {
    setMounted(true);
  }, []);

  const isMobile = mounted && !isDesktop;

  const hoverToneClass =
    brandTone === "teal"
      ? "hover:bg-[var(--section-teal)] hover:text-[var(--teal-dark)] focus-visible:ring-[var(--teal)]/40"
      : brandTone === "blue"
        ? "hover:bg-[var(--section-blue)] hover:text-[var(--primary)] focus-visible:ring-[var(--primary)]/40"
        : "hover:bg-[#FDF2F4] hover:text-[#C83E4D] dark:hover:bg-rose-950/50 dark:hover:text-rose-300 focus-visible:ring-[#C83E4D]/40";

  const badgeToneClass =
    brandTone === "teal"
      ? "bg-[var(--section-teal)] text-[var(--teal-dark)] border-[var(--teal)]/25"
      : brandTone === "blue"
        ? "bg-[var(--section-blue)] text-[var(--primary)] border-[var(--primary)]/25"
        : "bg-[#FDF2F4] text-[#C83E4D] border-[#FECDD3] dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60";

  const buttonNode = (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        if (isMobile) {
          setDrawerOpen(true);
        }
      }}
      aria-label={ariaLabel || (title ? `${title} validation info` : "Field validation info")}
      className={cn(
        "inline-flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full text-[var(--text-muted)] transition-colors focus:outline-none focus-visible:ring-2 cursor-pointer",
        hoverToneClass,
        className
      )}
    >
      <Info className="h-3.5 w-3.5" />
    </button>
  );

  if (isMobile) {
    return (
      <>
        {buttonNode}
        <Drawer open={drawerOpen} onOpenChange={setDrawerOpen}>
          <DrawerContent side="bottom" className="pb-1">
            {/* Drag / Pull Handle */}
            <div className="mx-auto mt-2.5 h-1.5 w-11 shrink-0 rounded-full bg-[var(--input-border)]" />

            <DrawerHeader className="px-5 pt-3 pb-3.5">
              <div className="flex items-center gap-2.5 pr-8">
                <span
                  className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border",
                    badgeToneClass
                  )}
                >
                  <Info className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <DrawerTitle className="text-sm font-bold text-[var(--text-primary)] pr-0">
                    {title || "Validation Rule"}
                  </DrawerTitle>
                  <DrawerDescription className="text-[11px] mt-0.5">
                    Field requirement &amp; eligibility guidance
                  </DrawerDescription>
                </div>
              </div>
            </DrawerHeader>

            <DrawerBody className="px-5 py-4 space-y-3">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-3.5 text-xs leading-relaxed text-[var(--text-primary)]">
                {content}
              </div>
            </DrawerBody>

            <DrawerFooter className="px-5 py-3">
              <DrawerClose asChild>
                <Button
                  type="button"
                  variant={
                    brandTone === "crimson"
                      ? "crimson"
                      : brandTone === "blue"
                        ? "blue"
                        : "teal"
                  }
                  size="sm"
                  className="w-full h-10 rounded-xl font-semibold"
                >
                  Got it
                </Button>
              </DrawerClose>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
      </>
    );
  }

  const desktopIconColor =
    brandTone === "blue"
      ? "text-[#93C5FD]"
      : brandTone === "teal"
        ? "text-[#99F6E4]"
        : "text-[#FECDD3]";

  return (
    <Tooltip>
      <TooltipTrigger asChild>{buttonNode}</TooltipTrigger>
      <TooltipContent
        side="top"
        brandTone={brandTone}
        className="max-w-xs space-y-1"
      >
        {title && (
          <div className="flex items-center gap-1.5 border-b border-white/20 pb-1 text-[11px] font-bold tracking-wide text-white">
            <Info className={cn("h-3 w-3 shrink-0", desktopIconColor)} />
            <span>{title}</span>
          </div>
        )}
        <p className="text-[11.5px] leading-relaxed font-normal text-white/95">
          {content}
        </p>
      </TooltipContent>
    </Tooltip>
  );
}
