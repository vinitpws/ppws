"use client";

import React from "react";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import { ArrowRight, Construction, Layers, ShieldCheck, UsersRound } from "lucide-react";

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
        badge={<TagBadge tone="warning">Planned Module</TagBadge>}
      />

      <div className="p-4 sm:p-6 max-w-4xl mx-auto w-full space-y-5">
        <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-xs overflow-hidden">
          <div className="border-b border-[var(--border-light)] bg-[var(--section-teal)]/60 px-5 py-4 flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--teal-dark)] text-white shadow-2xs">
              <Construction className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                {title} — Coming Soon
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                This module is scaffolded and ready for upcoming workflow integration.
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

            <div className="border-t border-[var(--border-light)] pt-4 flex flex-wrap items-center gap-2.5">
              <Link href="/admin/leader">
                <Button variant="teal" size="sm" className="gap-1.5">
                  <UsersRound className="h-3.5 w-3.5" />
                  Go to Leaders
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
              <Link href="/admin/risk-manager">
                <Button variant="secondary" size="sm" className="gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Risk Managers
                </Button>
              </Link>
              <Link href="/admin/sale_manager">
                <Button variant="outline" size="sm" className="gap-1.5">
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
