"use client";

import React from "react";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import {
  ArrowRight,
  Clock,
  Layers,
  ShieldCheck,
  UsersRound,
} from "lucide-react";

interface LeaderPlaceholderPageProps {
  title: string;
  description: string;
  breadcrumbLabel: string;
  plannedFeatures: string[];
}

export function LeaderPlaceholderPage({
  title,
  description,
  breadcrumbLabel,
  plannedFeatures,
}: LeaderPlaceholderPageProps) {
  return (
    <div className="flex flex-col min-h-full">
      <PageHeader
        title={title}
        description={description}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Leader", href: "/admin/leader" },
          { label: breadcrumbLabel },
        ]}
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/80 bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-300">
            <Clock className="h-3 w-3" />
            Coming Soon
          </span>
        }
      />

      <div className="p-3.5 sm:p-5 2xl:p-6 w-full space-y-5">
        <Card className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xs overflow-hidden">
          <div className="border-b border-[var(--border-light)] bg-gradient-to-r from-[var(--section-teal)]/75 to-transparent px-4 sm:px-5 py-4 flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--teal-dark)] text-white shadow-2xs">
              <Clock className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                  {title}
                </h2>
                <TagBadge tone="warning" dot>
                  Coming Soon
                </TagBadge>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                This module is scaffolded and scheduled for an upcoming release.
              </p>
            </div>
          </div>

          <CardContent className="p-5 sm:p-6 space-y-5">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Planned Capabilities
              </p>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {plannedFeatures.map((feat) => (
                  <li
                    key={feat}
                    className="flex items-center gap-2 rounded-xl border border-[var(--border-light)] bg-[var(--background)] px-3.5 py-2.5 text-xs font-medium text-[var(--text-primary)]"
                  >
                    <span className="h-2 w-2 rounded-full bg-[var(--teal)] shrink-0" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border-t border-[var(--border-light)] pt-4 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5">
              <Link href="/admin/leader" className="w-full sm:w-auto">
                <Button variant="teal" size="sm" className="w-full sm:w-auto justify-center gap-1.5">
                  <UsersRound className="h-3.5 w-3.5" />
                  Go to Leaders
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
              <Link href="/admin/risk-manager" className="w-full sm:w-auto">
                <Button variant="secondary" size="sm" className="w-full sm:w-auto justify-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Risk Managers
                </Button>
              </Link>
              <Link href="/admin/sale_manager" className="w-full sm:w-auto">
                <Button variant="outline" size="sm" className="w-full sm:w-auto justify-center gap-1.5">
                  <Layers className="h-3.5 w-3.5" />
                  Sales Managers
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
