"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ShieldCheck,
  Wallet,
  ClipboardCheck,
  BadgePercent,
  FileSpreadsheet,
  Users,
  TrendingUp,
  ArrowUpRight,
  Plus,
  Download,
  Search,
  X,
} from "lucide-react";
import { formatCurrency, formatNumber } from "@/lib/formatters";
import { searchSidebarModules } from "@/lib/constants/navigation";
import { useAuth } from "@/hooks/use-auth";
import { SystemRole } from "@/lib/constants/roles";
import { cn } from "@/lib/utils";

const KPI_CARDS = [
  {
    title: "Active Policies",
    value: formatNumber(12480),
    change: "+11.4% vs last month",
    icon: ShieldCheck,
    tone: "teal",
  },
  {
    title: "Premium Collected (MTD)",
    value: formatCurrency(4825000),
    change: "+16.8% target achieved",
    icon: Wallet,
    tone: "blue",
  },
  {
    title: "Pending Claims",
    value: "34 Cases",
    change: "96.2% settlement ratio",
    icon: ClipboardCheck,
    tone: "teal",
  },
  {
    title: "Commission Payouts",
    value: formatCurrency(1865000),
    change: "+7.5% advisor payouts",
    icon: BadgePercent,
    tone: "blue",
  },
];

const RECENT_POLICIES = [
  {
    policyNo: "PWC-HL-2026-0841",
    customer: "Aarav Mehta",
    product: "Prime Health Shield Family",
    advisor: "Rohan Shah (Leader)",
    premium: 28400,
    status: "Active",
    statusTone: "success",
  },
  {
    policyNo: "PWC-TR-2026-0842",
    customer: "Priya Deshmukh",
    product: "Wealth Protector Term Plan",
    advisor: "Neha Kulkarni (Sales Mgr)",
    premium: 42000,
    status: "Renewal Due",
    statusTone: "warning",
  },
  {
    policyNo: "PWC-MT-2026-0843",
    customer: "Vikram Patel",
    product: "Comprehensive Motor Secure",
    advisor: "Karan Joshi (Agent)",
    premium: 16850,
    status: "Active",
    statusTone: "success",
  },
  {
    policyNo: "PWC-UL-2026-0844",
    customer: "Sneha Nair",
    product: "Prime Future Wealth ULIP",
    advisor: "Ananya Verma (Risk Mgr)",
    premium: 75000,
    status: "Underwriting",
    statusTone: "info",
  },
  {
    policyNo: "PWC-HL-2026-0845",
    customer: "Rajesh Sharma",
    product: "Senior Care Medical Guard",
    advisor: "Rohan Shah (Leader)",
    premium: 34900,
    status: "Active",
    statusTone: "success",
  },
];

const STATUS_FILTERS = ["All", "Active", "Renewal Due", "Underwriting"] as const;

export function DashboardWorkspace() {
  const { user, role } = useAuth();
  const currentRoles = useMemo(
    () =>
      user?.roles && user.roles.length > 0
        ? user.roles
        : [role || SystemRole.ADMIN],
    [user?.roles, role]
  );

  const [dashboardSearch, setDashboardSearch] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<(typeof STATUS_FILTERS)[number]>("All");

  const matchingModules = useMemo(() => {
    if (!dashboardSearch.trim()) return [];
    return searchSidebarModules(dashboardSearch, currentRoles).slice(0, 6);
  }, [dashboardSearch, currentRoles]);

  const filteredPolicies = useMemo(() => {
    const q = dashboardSearch.trim().toLowerCase();
    return RECENT_POLICIES.filter((row) => {
      const matchesStatus =
        statusFilter === "All" || row.status === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        row.policyNo.toLowerCase().includes(q) ||
        row.customer.toLowerCase().includes(q) ||
        row.product.toLowerCase().includes(q) ||
        row.advisor.toLowerCase().includes(q) ||
        row.status.toLowerCase().includes(q)
      );
    });
  }, [dashboardSearch, statusFilter]);

  return (
    <div className="flex flex-col min-h-full">
      <PageHeader
        title="Executive Dashboard"
        description="Unified insurance operations, policy portfolio, premium inflows, and advisor performance."
        breadcrumbs={[{ label: "Dashboard" }]}
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <Button variant="secondary" size="sm" className="gap-1.5">
              <Download className="h-4 w-4" />
              Export Summary
            </Button>
            <Link href="/admin/quotations/quick-quotations/create">
              <Button variant="teal" size="sm" className="gap-1.5">
                <FileSpreadsheet className="h-4 w-4" />
                Quick Quote
              </Button>
            </Link>
            <Link href="/admin/new-policy/create">
              <Button size="sm" className="gap-1.5">
                <Plus className="h-4 w-4" />
                New Policy
              </Button>
            </Link>
          </div>
        }
      />

      <div className="p-6 space-y-6">
        {/* Dashboard Search & Quick Filter Bar */}
        <Card className="border border-[var(--border)] bg-[var(--surface)]">
          <CardContent className="p-4 space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-xl">
                <Input
                  type="text"
                  value={dashboardSearch}
                  onChange={(e) => setDashboardSearch(e.target.value)}
                  placeholder="Search dashboard policies, customers, advisors, or modules (e.g. QQ, Claim, Branch)..."
                  leftIcon={<Search className="h-4 w-4 text-[var(--text-muted)]" />}
                  rightIcon={
                    dashboardSearch ? (
                      <button
                        type="button"
                        onClick={() => setDashboardSearch("")}
                        aria-label="Clear dashboard search"
                        className="rounded p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    ) : null
                  }
                  className="h-10 bg-[var(--background)] focus:bg-[var(--surface)]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {STATUS_FILTERS.map((status) => {
                  const active = statusFilter === status;
                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setStatusFilter(status)}
                      className={cn(
                        "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                        active
                          ? "bg-[var(--teal-dark)] text-white shadow-2xs"
                          : "bg-[var(--secondary)] text-[var(--secondary-text)] hover:bg-[var(--secondary-hover)]"
                      )}
                    >
                      {status}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Module Matches when typing in Dashboard search */}
            {matchingModules.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border-light)]">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)] mr-1">
                  Quick Modules:
                </span>
                {matchingModules.map((mod) => {
                  const Icon = mod.icon;
                  return (
                    <Link
                      key={mod.href}
                      href={mod.href}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--section-teal)] px-2.5 py-1 text-xs font-semibold text-[var(--teal-dark)] hover:bg-[var(--teal-light)] transition-colors"
                    >
                      <Icon className="h-3.5 w-3.5" />
                      <span>{mod.title}</span>
                      <ArrowUpRight className="h-3 w-3 opacity-75" />
                    </Link>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* KPI Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {KPI_CARDS.map((item) => {
            const Icon = item.icon;
            const isTeal = item.tone === "teal";
            return (
              <Card
                key={item.title}
                className="group border border-[var(--border)] bg-[var(--surface)] hover:shadow-md hover:border-[var(--primary)]/35 transition-all duration-200 rounded-xl"
              >
                <CardHeader className="flex flex-row items-center justify-between pb-2 p-5">
                  <CardTitle className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    {item.title}
                  </CardTitle>
                  <div
                    className={cn(
                      "flex h-9 w-9 items-center justify-center rounded-lg transition-transform duration-200 group-hover:scale-105",
                      isTeal
                        ? "bg-[var(--section-teal)] text-[var(--teal-dark)]"
                        : "bg-[var(--section-blue)] text-[var(--primary)]"
                    )}
                  >
                    <Icon className="h-4.5 w-4.5" />
                  </div>
                </CardHeader>
                <CardContent className="p-5 pt-0">
                  <div className="text-2xl font-bold tracking-tight text-[var(--text-primary)]">
                    {item.value}
                  </div>
                  <div className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-[var(--success)]">
                    <TrendingUp className="h-3.5 w-3.5" />
                    <span>{item.change}</span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Soft Pastel Info Blocks */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--section-blue)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="h-4.5 w-4.5 text-[var(--primary)]" />
                <h2 className="text-sm font-bold text-[var(--text-primary)]">
                  Quotation &amp; Renewal Pipeline
                </h2>
              </div>
              <p className="text-xs text-[var(--text-body)] leading-relaxed">
                184 quotes awaiting customer confirmation and 42 policies due for
                renewal in the next 15 days.
              </p>
            </div>
            <Link href="/admin/policy/renew" className="shrink-0">
              <Button size="sm" className="gap-1.5">
                Review Renewals
                <ArrowUpRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--section-teal)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Users className="h-4.5 w-4.5 text-[var(--teal-dark)]" />
                <h2 className="text-sm font-bold text-[var(--text-primary)]">
                  Advisor &amp; Commission Cycle
                </h2>
              </div>
              <p className="text-xs text-[var(--text-body)] leading-relaxed">
                Monthly payout cycle is reconciled across all branches, agencies,
                and leader hierarchies.
              </p>
            </div>
            <Link href="/commission/payouts" className="shrink-0">
              <Button variant="teal" size="sm" className="gap-1.5">
                View Payouts
                <ArrowUpRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>

        {/* Recent Policy & Underwriting Activity Table */}
        <Card className="border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
            <div>
              <CardTitle className="text-base font-bold text-[var(--text-primary)]">
                Recent Policy Activity
              </CardTitle>
              <CardDescription>
                Showing {filteredPolicies.length} of {RECENT_POLICIES.length}{" "}
                recent policies across Prime Wealth Care.
              </CardDescription>
            </div>
            <Link href="/admin/policy">
              <Button variant="secondary" size="sm" className="gap-1.5">
                All Policies
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Policy Number</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Plan / Product</TableHead>
                  <TableHead>Advisor</TableHead>
                  <TableHead>Annual Premium</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPolicies.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="py-10 text-center">
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        No matching policies found
                      </p>
                      <p className="text-xs text-[var(--text-secondary)] mt-1">
                        Try adjusting your search query or status filter.
                      </p>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setDashboardSearch("");
                          setStatusFilter("All");
                        }}
                        className="mt-3"
                      >
                        Reset Filters
                      </Button>
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredPolicies.map((row) => (
                    <TableRow key={row.policyNo}>
                      <TableCell className="font-mono text-xs font-semibold text-[var(--primary)]">
                        {row.policyNo}
                      </TableCell>
                      <TableCell className="font-medium text-[var(--text-primary)]">
                        {row.customer}
                      </TableCell>
                      <TableCell>{row.product}</TableCell>
                      <TableCell className="text-xs text-[var(--text-secondary)]">
                        {row.advisor}
                      </TableCell>
                      <TableCell className="font-semibold text-[var(--text-primary)]">
                        {formatCurrency(row.premium)}
                      </TableCell>
                      <TableCell>
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold",
                            row.statusTone === "success" &&
                              "bg-[var(--section-teal)] text-[var(--success)]",
                            row.statusTone === "warning" &&
                              "bg-amber-500/10 text-[var(--warning)]",
                            row.statusTone === "info" &&
                              "bg-[var(--section-blue)] text-[var(--info)]"
                          )}
                        >
                          <span
                            className={cn(
                              "h-1.5 w-1.5 rounded-full",
                              row.statusTone === "success" &&
                                "bg-[var(--success)]",
                              row.statusTone === "warning" &&
                                "bg-[var(--warning)]",
                              row.statusTone === "info" && "bg-[var(--info)]"
                            )}
                          />
                          {row.status}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
