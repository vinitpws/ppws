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
import { BajajCompetitionSection } from "@/components/dashboard/competition-card";
import { DataTablePagination } from "@/components/ui/data-table/data-table-pagination";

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
    advisor: "Rohan Shah",
    advisorRole: "Leader",
    premium: 28400,
    status: "Active",
    statusTone: "success",
  },
  {
    policyNo: "PWC-TR-2026-0842",
    customer: "Priya Deshmukh",
    product: "Wealth Protector Term Plan",
    advisor: "Neha Kulkarni",
    advisorRole: "Sales Mgr",
    premium: 42000,
    status: "Renewal Due",
    statusTone: "warning",
  },
  {
    policyNo: "PWC-MT-2026-0843",
    customer: "Vikram Patel",
    product: "Comprehensive Motor Secure",
    advisor: "Karan Joshi",
    advisorRole: "Agent",
    premium: 16850,
    status: "Active",
    statusTone: "success",
  },
  {
    policyNo: "PWC-UL-2026-0844",
    customer: "Sneha Nair",
    product: "Prime Future Wealth ULIP",
    advisor: "Ananya Verma",
    advisorRole: "Risk Mgr",
    premium: 75000,
    status: "Underwriting",
    statusTone: "info",
  },
  {
    policyNo: "PWC-HL-2026-0845",
    customer: "Rajesh Sharma",
    product: "Senior Care Medical Guard",
    advisor: "Rohan Shah",
    advisorRole: "Leader",
    premium: 34900,
    status: "Active",
    statusTone: "success",
  },
  {
    policyNo: "PWC-HL-2026-0846",
    customer: "Meera Iyer",
    product: "My Health Care Floater",
    advisor: "Neha Kulkarni",
    advisorRole: "Sales Mgr",
    premium: 31200,
    status: "Active",
    statusTone: "success",
  },
  {
    policyNo: "PWC-TR-2026-0847",
    customer: "Siddharth Rao",
    product: "FG Health Absolute Plan",
    advisor: "Karan Joshi",
    advisorRole: "Agent",
    premium: 24500,
    status: "Renewal Due",
    statusTone: "warning",
  },
  {
    policyNo: "PWC-HL-2026-0848",
    customer: "Kavita Bansal",
    product: "Prime Super Top-Up",
    advisor: "Ananya Verma",
    advisorRole: "Risk Mgr",
    premium: 14750,
    status: "Active",
    statusTone: "success",
  },
  {
    policyNo: "PWC-UL-2026-0849",
    customer: "Arjun Malhotra",
    product: "Guaranteed Wealth Builder",
    advisor: "Rohan Shah",
    advisorRole: "Leader",
    premium: 62000,
    status: "Underwriting",
    statusTone: "info",
  },
  {
    policyNo: "PWC-MT-2026-0850",
    customer: "Divya Kapoor",
    product: "Zero-Dep Auto Protect",
    advisor: "Karan Joshi",
    advisorRole: "Agent",
    premium: 19300,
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
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(5);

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
        row.advisorRole.toLowerCase().includes(q) ||
        row.status.toLowerCase().includes(q)
      );
    });
  }, [dashboardSearch, statusFilter]);

  const pageCount = Math.max(1, Math.ceil(filteredPolicies.length / pageSize));
  const safePageIndex = Math.min(pageIndex, pageCount - 1);

  const paginatedPolicies = useMemo(() => {
    const start = safePageIndex * pageSize;
    return filteredPolicies.slice(start, start + pageSize);
  }, [filteredPolicies, safePageIndex, pageSize]);

  return (
    <div className="flex flex-col min-h-full">
      <PageHeader
        title="Executive Dashboard"
        description="Unified insurance operations, policy portfolio, premium inflows, and advisor performance."
        breadcrumbs={[{ label: "Dashboard" }]}
        actions={
          <div className="flex flex-nowrap items-center justify-end gap-1.5 sm:gap-2 w-full sm:w-auto overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <Button
              variant="secondary"
              size="sm"
              className="h-8 px-2.5 text-[11.5px] sm:h-9 sm:px-3 sm:text-xs gap-1 sm:gap-1.5 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
              <span className="sm:hidden">Export</span>
              <span className="hidden sm:inline">Export Summary</span>
            </Button>
            <Link
              href="/admin/quotations/quick-quotations/create"
              className="shrink-0"
            >
              <Button
                variant="teal"
                size="sm"
                className="h-8 px-2.5 text-[11.5px] sm:h-9 sm:px-3 sm:text-xs gap-1 sm:gap-1.5 whitespace-nowrap shrink-0"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                <span>Quick Quote</span>
              </Button>
            </Link>
            <Link href="/admin/new-policy/create" className="shrink-0">
              <Button
                size="sm"
                className="h-8 px-2.5 text-[11.5px] sm:h-9 sm:px-3 sm:text-xs gap-1 sm:gap-1.5 whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" />
                <span>New Policy</span>
              </Button>
            </Link>
          </div>
        }
      />

      <div className="p-3.5 sm:p-5 2xl:p-6 space-y-4 sm:space-y-5 2xl:space-y-6">
        {/* Dashboard Search & Quick Filter Bar */}
        <Card className="border border-[var(--border)] bg-[var(--surface)]">
          <CardContent className="p-3 sm:p-4 space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-3">
              <div className="relative flex-1 w-full lg:max-w-md xl:max-w-xl">
                <Input
                  type="text"
                  value={dashboardSearch}
                  onChange={(e) => {
                    setDashboardSearch(e.target.value);
                    setPageIndex(0);
                  }}
                  placeholder="Search policies, customers, advisors, or modules..."
                  leftIcon={<Search className="h-4 w-4 text-[var(--text-muted)]" />}
                  rightIcon={
                    dashboardSearch ? (
                      <button
                        type="button"
                        onClick={() => {
                          setDashboardSearch("");
                          setPageIndex(0);
                        }}
                        aria-label="Clear dashboard search"
                        className="rounded p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    ) : null
                  }
                  className="h-9 sm:h-10 bg-[var(--background)] focus:bg-[var(--surface)]"
                />
              </div>

              <div
                role="tablist"
                aria-label="Policy status filter"
                className="w-full lg:w-auto flex flex-nowrap items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--background)] p-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {STATUS_FILTERS.map((status) => {
                  const active = statusFilter === status;
                  return (
                    <button
                      key={status}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        setStatusFilter(status);
                        setPageIndex(0);
                      }}
                      className={cn(
                        "flex-1 lg:flex-none min-w-fit whitespace-nowrap min-h-[34px] rounded-lg px-2.5 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-semibold text-center transition-colors cursor-pointer",
                        active
                          ? "bg-[var(--teal-dark)] text-white shadow-2xs"
                          : "text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]"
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

        {/* KPI Cards Grid (2x2 on mobile, 4-col on desktop/13" MacBook) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5 2xl:gap-4">
          {KPI_CARDS.map((item) => {
            const Icon = item.icon;
            const isTeal = item.tone === "teal";
            return (
              <Card
                key={item.title}
                data-kpi-card=""
                className="group border border-[var(--border)] bg-[var(--surface)] hover:shadow-md hover:border-[var(--primary)]/35 transition-all duration-200 rounded-xl"
              >
                <CardHeader className="flex flex-row items-start justify-between gap-2 pb-1.5 sm:pb-2 p-3.5 sm:p-4 2xl:p-5">
                  <CardTitle className="text-[10.5px] sm:text-[11px] 2xl:text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] leading-snug">
                    {item.title}
                  </CardTitle>
                  <div
                    data-kpi-icon=""
                    className={cn(
                      "flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-lg transition-transform duration-200 group-hover:scale-105",
                      isTeal
                        ? "bg-[var(--section-teal)] text-[var(--teal-dark)]"
                        : "bg-[var(--section-blue)] text-[var(--primary)]"
                    )}
                  >
                    <Icon className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
                  </div>
                </CardHeader>
                <CardContent className="p-3.5 sm:p-4 2xl:p-5 pt-0">
                  <div className="text-base sm:text-xl 2xl:text-2xl font-bold tracking-tight text-[var(--text-primary)] tabular-nums truncate">
                    {item.value}
                  </div>
                  <div className="mt-1.5 sm:mt-2.5 flex items-center gap-1 text-[10.5px] sm:text-xs font-medium text-[var(--success)] leading-tight">
                    <TrendingUp className="h-3 w-3 sm:h-3.5 sm:w-3.5 shrink-0" />
                    <span className="truncate">{item.change}</span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Bajaj Competition Leaderboard (MISSION HONGKONG) */}
        <BajajCompetitionSection />

        {/* Soft Pastel Info Blocks */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
          <div className="rounded-xl border border-[var(--border)] bg-[var(--section-blue)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="h-4.5 w-4.5 shrink-0 text-[var(--primary)]" />
                <h2 className="text-sm font-bold text-[var(--text-primary)]">
                  Quotation &amp; Renewal Pipeline
                </h2>
              </div>
              <p className="text-xs text-[var(--text-body)] leading-relaxed">
                184 quotes awaiting customer confirmation and 42 policies due for
                renewal in the next 15 days.
              </p>
            </div>
            <Link href="/admin/policy/renew" className="w-full sm:w-auto shrink-0">
              <Button size="sm" className="w-full sm:w-auto gap-1.5 justify-center">
                Review Renewals
                <ArrowUpRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--section-teal)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2">
                <Users className="h-4.5 w-4.5 shrink-0 text-[var(--teal-dark)]" />
                <h2 className="text-sm font-bold text-[var(--text-primary)]">
                  Advisor &amp; Commission Cycle
                </h2>
              </div>
              <p className="text-xs text-[var(--text-body)] leading-relaxed">
                Monthly payout cycle is reconciled across all branches, agencies,
                and leader hierarchies.
              </p>
            </div>
            <Link href="/commission/payouts" className="w-full sm:w-auto shrink-0">
              <Button
                variant="teal"
                size="sm"
                className="w-full sm:w-auto gap-1.5 justify-center"
              >
                View Payouts
                <ArrowUpRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>

        {/* Recent Policy & Underwriting Activity (Mobile Cards + Desktop/MacBook Table + Pagination) */}
        <Card className="border border-[var(--border)] bg-[var(--surface)] overflow-hidden rounded-xl shadow-xs">
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border)] px-4 py-4 sm:px-6 sm:py-4.5">
            <div className="space-y-1">
              <CardTitle className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                Recent Policy Activity
              </CardTitle>
              <CardDescription className="text-xs text-[var(--text-secondary)]">
                Latest policy issuances, renewals, and underwriting updates across Prime Wealth Care.
              </CardDescription>
            </div>
            <Link href="/admin/policy" className="w-full sm:w-auto shrink-0">
              <Button
                variant="secondary"
                size="sm"
                className="w-full sm:w-auto gap-1.5 justify-center px-3.5"
              >
                All Policies
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {/* Mobile-First Card List */}
            <div className="block md:hidden divide-y divide-[var(--border-light)]">
              {paginatedPolicies.length === 0 ? (
                <div className="px-4 py-10 text-center">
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
                      setPageIndex(0);
                    }}
                    className="mt-3"
                  >
                    Reset Filters
                  </Button>
                </div>
              ) : (
                paginatedPolicies.map((row) => (
                  <div key={row.policyNo} className="p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-[var(--primary)] truncate">
                        {row.policyNo}
                      </span>
                      <span
                        className={cn(
                          "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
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
                    </div>

                    <div className="flex items-baseline justify-between gap-3">
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                          {row.customer}
                        </p>
                        <p className="text-xs text-[var(--text-body)] truncate">
                          {row.product}
                        </p>
                      </div>
                      <span className="shrink-0 text-sm font-bold text-[var(--text-primary)] tabular-nums">
                        {formatCurrency(row.premium)}
                      </span>
                    </div>

                    <p className="text-[11px] text-[var(--text-secondary)] truncate">
                      Advisor: {row.advisor} ({row.advisorRole})
                    </p>
                  </div>
                ))
              )}
            </div>

            {/* 13" MacBook & Desktop Table */}
            <div className="hidden md:block [&_th]:h-12 [&_th]:px-4 [&_td]:px-4 [&_td]:py-3.5 first:[&_th]:pl-6 first:[&_td]:pl-6 last:[&_th]:pr-6 last:[&_td]:pr-6">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-16 text-left">Sr. No.</TableHead>
                    <TableHead className="text-left">Policy Number</TableHead>
                    <TableHead className="text-left">Customer</TableHead>
                    <TableHead className="text-left">Plan / Product</TableHead>
                    <TableHead className="text-left">Advisor</TableHead>
                    <TableHead className="text-right">Annual Premium</TableHead>
                    <TableHead className="text-left">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedPolicies.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="py-12 text-center">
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
                            setPageIndex(0);
                          }}
                          className="mt-3"
                        >
                          Reset Filters
                        </Button>
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedPolicies.map((row, idx) => (
                      <TableRow key={row.policyNo}>
                        <TableCell className="text-xs font-medium text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
                          {safePageIndex * pageSize + idx + 1}
                        </TableCell>
                        <TableCell className="font-mono text-xs font-semibold text-[var(--primary)] whitespace-nowrap">
                          {row.policyNo}
                        </TableCell>
                        <TableCell className="font-semibold text-[var(--text-primary)] whitespace-nowrap">
                          {row.customer}
                        </TableCell>
                        <TableCell className="text-[13px] text-[var(--text-body)] whitespace-nowrap">
                          {row.product}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <div className="flex flex-col leading-tight">
                            <span className="text-[13px] font-medium text-[var(--text-primary)]">
                              {row.advisor}
                            </span>
                            <span className="text-[11px] text-[var(--text-secondary)]">
                              {row.advisorRole}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-semibold text-[var(--text-primary)] tabular-nums whitespace-nowrap">
                          {formatCurrency(row.premium)}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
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
            </div>

            <DataTablePagination
              pageIndex={safePageIndex}
              pageSize={pageSize}
              pageCount={pageCount}
              totalItems={filteredPolicies.length}
              canPreviousPage={safePageIndex > 0}
              canNextPage={safePageIndex + 1 < pageCount}
              onPageChange={(newPage) => setPageIndex(newPage)}
              onPageSizeChange={(newSize) => {
                setPageSize(newSize);
                setPageIndex(0);
              }}
              pageSizeOptions={[5, 10, 20, 50]}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
