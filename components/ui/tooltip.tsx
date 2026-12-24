"use client";

import * as React from "react";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { cn } from "@/lib/utils";

const TooltipProvider = TooltipPrimitive.Provider;
const Tooltip = TooltipPrimitive.Root;
const TooltipTrigger = TooltipPrimitive.Trigger;

export type TooltipBrandTone = "default" | "crimson" | "teal" | "blue";

const TOOLTIP_SURFACE_BY_TONE: Record<TooltipBrandTone, string> = {
  default:
    "border-white/15 bg-[#173F5F] text-white dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100",
  blue: "border-[#93C5FD]/35 bg-[#1D5488] text-white dark:border-sky-700/70 dark:bg-[#143D66] dark:text-sky-50",
  teal: "border-[#99F6E4]/30 bg-[#176B64] text-white dark:border-teal-700/70 dark:bg-[#11504B] dark:text-teal-50",
  crimson:
    "border-[#FDA4AF]/30 bg-[#A32937] text-white dark:border-rose-700/70 dark:bg-[#7F1D29] dark:text-rose-50",
};

const TOOLTIP_ARROW_BY_TONE: Record<TooltipBrandTone, string> = {
  default: "fill-[#173F5F] dark:fill-slate-900",
  blue: "fill-[#1D5488] dark:fill-[#143D66]",
  teal: "fill-[#176B64] dark:fill-[#11504B]",
  crimson: "fill-[#A32937] dark:fill-[#7F1D29]",
};

const TooltipContent = React.forwardRef<
  React.ElementRef<typeof TooltipPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Content> & {
    showArrow?: boolean;
    brandTone?: TooltipBrandTone;
  }
>(
  (
    {
      className,
      sideOffset = 6,
      showArrow = true,
      brandTone = "default",
      children,
      ...props
    },
    ref
  ) => (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        ref={ref}
        sideOffset={sideOffset}
        collisionPadding={12}
        className={cn(
          "z-[70] max-w-xs rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed shadow-xl ring-1 ring-black/10 animate-in fade-in-0 zoom-in-95 duration-150",
          TOOLTIP_SURFACE_BY_TONE[brandTone],
          className
        )}
        {...props}
      >
        {children}
        {showArrow && (
          <TooltipPrimitive.Arrow
            width={10}
            height={5}
            className={TOOLTIP_ARROW_BY_TONE[brandTone]}
          />
        )}
      </TooltipPrimitive.Content>
    </TooltipPrimitive.Portal>
  )
);
TooltipContent.displayName = TooltipPrimitive.Content.displayName;

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider };
