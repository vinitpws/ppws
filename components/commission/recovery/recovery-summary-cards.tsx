"use client";

import React, { useMemo } from "react";
import { SummaryMetricCard } from "@/components/ui/data-table/table-primitives";
import { formatInrCurrency } from "@/lib/utils/commission-status";
import type { RecoveryItem, RecoveryType } from "@/types/commission";
import {
  BadgePercent,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Layers,
  Wallet,
} from "lucide-react";

export function RecoverySummaryCards({
  items,
  recoveryType,
  totalCount,
}: {
  items: RecoveryItem[];
  recoveryType: RecoveryType;
  totalCount: number;
}) {
  const stats = useMemo(() => {
    if (recoveryType === "loan") {
      const principal = items.reduce((s, r) => s + (r.loan_amount || 0), 0);
      const paid = items.reduce((s, r) => s + (r.paid_amount || 0), 0);
      const remaining = items.reduce(
        (s, r) => s + (r.remaining_amount || 0),
        0
      );
      const monthlyEmi = items
        .filter((r) => r.loan_status === "ACTIVE")
        .reduce((s, r) => s + (r.emi_amount || 0), 0);
      const activeLoans = items.filter((r) => r.loan_status === "ACTIVE").length;
      const paidLoans = items.filter((r) => r.loan_status === "PAID").length;
      return {
        principal,
        paid,
        remaining,
        monthlyEmi,
        activeLoans,
        paidLoans,
      };
    }

    if (recoveryType === "tds") {
      const totalSlabs = items.reduce(
        (s, r) => s + (r.tds_slabs.length || 0),
        0
      );
      const avgRate =
        items.length > 0
          ? items.reduce((s, r) => s + (r.tds_percentage || 0), 0) /
            items.length
          : 0;
      const ongoingCount = items.filter((r) =>
        r.tds_slabs.some((slab) => !slab.end_date)
      ).length;
      return { totalSlabs, avgRate, ongoingCount };
    }

    const totalAdvance = items.reduce((s, r) => s + (r.loan_amount || 0), 0);
    const activeAdvance = items.filter((r) => r.status === "ACTIVE").length;
    return { totalAdvance, activeAdvance };
  }, [items, recoveryType]);

  if (recoveryType === "loan") {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <SummaryMetricCard
          label="Total Principal"
          value={formatInrCurrency(stats.principal)}
          icon={Wallet}
          tone="teal"
        />
        <SummaryMetricCard
          label="Total Paid"
          value={formatInrCurrency(stats.paid)}
          icon={CheckCircle2}
          tone="success"
        />
        <SummaryMetricCard
          label="Remaining Balance"
          value={formatInrCurrency(stats.remaining)}
          icon={CreditCard}
          tone="error"
        />
        <SummaryMetricCard
          label="Monthly Active EMI"
          value={formatInrCurrency(stats.monthlyEmi)}
          icon={CalendarClock}
          tone="teal"
        />
      </div>
    );
  }

  if (recoveryType === "tds") {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <SummaryMetricCard
          label="TDS Profiles"
          value={totalCount}
          icon={Layers}
          tone="teal"
        />
        <SummaryMetricCard
          label="Total Slabs"
          value={stats.totalSlabs ?? 0}
          icon={CalendarClock}
          tone="teal"
        />
        <SummaryMetricCard
          label="Avg. TDS Rate"
          value={`${(stats.avgRate ?? 0).toFixed(2)}%`}
          icon={BadgePercent}
          tone="teal"
        />
        <SummaryMetricCard
          label="Ongoing Slabs"
          value={stats.ongoingCount ?? 0}
          icon={CheckCircle2}
          tone="success"
        />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
      <SummaryMetricCard
        label="Total Advance Amount"
        value={formatInrCurrency(stats.totalAdvance ?? 0)}
        icon={Wallet}
        tone="teal"
      />
      <SummaryMetricCard
        label="Advance Records"
        value={totalCount}
        icon={Layers}
        tone="teal"
      />
      <SummaryMetricCard
        label="Active Advances"
        value={stats.activeAdvance ?? 0}
        icon={CheckCircle2}
        tone="success"
      />
    </div>
  );
}
