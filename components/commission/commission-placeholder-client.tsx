"use client";

import React from "react";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowRight, BarChart3, Clock, Wallet } from "lucide-react";

export function CommissionPlaceholderClient({
  variant,
}: {
  variant: "reports" | "payouts";
}) {
  const isReports = variant === "reports";

  return (
    <div className="flex flex-col min-h-full">
      <PageHeader
        title={isReports ? "Commission Reports" : "Commission Payouts"}
        description={
          isReports
            ? "Brokerage earnings, TDS deductions, and monthly reconciliation statements."
            : "Approve and disburse advisor commission batches and settlement transfers."
        }
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Commission" },
          { label: isReports ? "Commission Reports" : "Payouts" },
        ]}
      />

      <div className="p-4 sm:p-6">
        <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-xs">
          <CardContent className="flex flex-col items-center justify-center py-14 px-6 text-center max-w-xl mx-auto">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--section-blue)] text-[var(--primary)] mb-4">
              {isReports ? (
                <BarChart3 className="h-7 w-7" />
              ) : (
                <Wallet className="h-7 w-7" />
              )}
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:border-amber-800/50 dark:bg-amber-950/30 dark:text-amber-300 mb-3">
              <Clock className="h-3.5 w-3.5" />
              Coming Soon
            </span>

            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              {isReports
                ? "Commission Analytics & Statements"
                : "Commission Settlement Batches"}
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
              {isReports
                ? "Detailed brokerage statements, policy-level receivable vs payable reconciliation, and TDS certificates will be available here shortly."
                : "Automated monthly advisor commission batch approvals, recovery netting, and NEFT payout tracking are scheduled for the next release."}
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link href="/admin/master/commission">
                <Button variant="teal" size="sm" className="gap-1.5 font-semibold">
                  Open Commission Master
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
              <Link href="/commission/recovery">
                <Button variant="secondary" size="sm" className="gap-1.5">
                  Go to Recovery
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
