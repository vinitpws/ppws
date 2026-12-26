"use client";

import React from "react";
import { ThemeProvider } from "@/components/theme-provider";
import { QueryProvider } from "./query-provider";
import { JotaiProvider } from "./jotai-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { PwaRegister } from "@/components/pwa/pwa-register";
import { Snowfall } from "@/components/christmas/Snowfall";
import { SankrantiThemeOverlay } from "@/components/theme/sankranti-theme-overlay";
import { NewYearThemeOverlay } from "@/components/theme/newyear-theme-overlay";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <JotaiProvider>
        <QueryProvider>
          <TooltipProvider delayDuration={200}>
            {children}
            <Snowfall />
            <SankrantiThemeOverlay />
            <NewYearThemeOverlay />
            <Toaster />
            <PwaRegister />
          </TooltipProvider>
        </QueryProvider>
      </JotaiProvider>
    </ThemeProvider>
  );
}
