import React from "react";
import {
  Globe,
  Building2,
  Map as MapIcon,
  Hash,
  Navigation,
  Layers,
  Store,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { LocationTab } from "./location.types";

interface KpiSummaryCardsProps {
  activeTab: LocationTab;
  onTabChange: (tab: LocationTab) => void;
  counts: {
    totalCountries: number;
    totalStates: number;
    totalCities: number;
    totalPincodes: number;
    totalAreas: number;
    totalSa: number;
    resolverCount?: string;
  };
}

export function KpiSummaryCards({
  activeTab,
  onTabChange,
  counts,
}: KpiSummaryCardsProps) {
  const kpis = [
    {
      title: "Countries",
      count: counts.totalCountries,
      icon: Globe,
      tab: "countries" as const,
      color:
        "text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/20",
    },
    {
      title: "States",
      count: counts.totalStates,
      icon: Building2,
      tab: "states" as const,
      color:
        "text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 border-indigo-500/20",
    },
    {
      title: "Cities",
      count: counts.totalCities,
      icon: MapIcon,
      tab: "cities" as const,
      color:
        "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
    },
    {
      title: "Pincodes",
      count: counts.totalPincodes,
      icon: Hash,
      tab: "pincodes" as const,
      color:
        "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20",
    },
    {
      title: "Areas",
      count: counts.totalAreas,
      icon: Navigation,
      tab: "areas" as const,
      color:
        "text-violet-600 dark:text-violet-400 bg-violet-500/10 border-violet-500/20",
    },
    {
      title: "Service Areas",
      count: counts.totalSa,
      icon: Layers,
      tab: "service-areas" as const,
      color:
        "text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/20",
    },
    {
      title: "Store Resolver",
      count: counts.resolverCount || "Ready",
      icon: Store,
      tab: "store-resolution" as const,
      color:
        "text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 border-cyan-500/20",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4 lg:grid-cols-7">
      {kpis.map((kpi) => (
        <Card
          key={kpi.title}
          onClick={() => onTabChange(kpi.tab)}
          className={cn(
            "cursor-pointer rounded-xl border bg-[var(--surface)] shadow-xs transition-all duration-200 hover:border-[var(--primary)]/60 hover:shadow-sm",
            activeTab === kpi.tab
              ? "border-[var(--primary)] ring-1 ring-[var(--primary)]/20"
              : "border-[var(--border)]"
          )}
        >
          <CardHeader className="flex flex-row items-center justify-between p-4 pb-1">
            <CardTitle className="text-[10px] font-semibold tracking-wider text-[var(--text-secondary)] uppercase">
              {kpi.title}
            </CardTitle>
            <div className={cn("rounded-lg border p-1.5", kpi.color)}>
              <kpi.icon className="h-3.5 w-3.5" />
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
              {kpi.count}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
