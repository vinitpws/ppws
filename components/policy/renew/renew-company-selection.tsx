"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DualRingLoader } from "@/components/ui/dual-ring-loader";
import { EmptyState } from "@/components/ui/empty-state";
import { ComingSoonRibbon } from "@/components/ui/coming-soon-ribbon";
import { useQuotationCompaniesQuery } from "@/queries/quotation/quick-quotation.queries";
import { cn } from "@/lib/utils";
import type { QuotationCompanyOption } from "@/types/quick-quotation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Clock,
  FileCheck2,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";

/**
 * Policy Renewal insurer selection page at /admin/policy/renew.
 * Matches QuickQuotationCompanyClient card grid with active/coming-soon styling.
 */
export function RenewCompanySelection() {
  const router = useRouter();
  const companiesQuery = useQuotationCompaniesQuery();
  const [searchQuery, setSearchQuery] = useState("");

  const companies = useMemo<QuotationCompanyOption[]>(() => {
    const raw = companiesQuery.data ?? [];
    if (raw.length > 0) return raw;
    return [
      {
        uuid: "generali-central-default",
        insurance_company_name: "Generali Central Insurance Company",
        short_name: "GC",
        insurance_type: "HEALTH",
        isBajaj: false,
        isGenerali: true,
      },
    ];
  }, [companiesQuery.data]);

  const filteredCompanies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return companies;
    return companies.filter(
      (c) =>
        c.insurance_company_name.toLowerCase().includes(q) ||
        c.short_name.toLowerCase().includes(q) ||
        (c.insurance_type || "").toLowerCase().includes(q)
    );
  }, [companies, searchQuery]);

  const activeCount = useMemo(
    () => companies.filter((c) => c.isGenerali).length,
    [companies]
  );

  const openGcRenew = (manual = false) => {
    router.push(
      manual
        ? "/admin/policy/renew/gc?step=1&manual=true"
        : "/admin/policy/renew/gc?step=1"
    );
  };

  return (
    <div className="flex flex-col min-h-full">
      <PageHeader
        title="Renew Insurance Policy"
        description="Choose an insurance provider below to renew an existing policy digitally or log a manual renewal."
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Policy", href: "/admin/policy" },
          { label: "Renew Policy" },
        ]}
        backButton={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => router.push("/admin/policy")}
          >
            <ArrowLeft className="h-4 w-4" />
            Policy Dashboard
          </Button>
        }
        actions={
          !companiesQuery.isLoading && companies.length > 0 ? (
            <div className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-[11px] font-semibold text-[var(--text-secondary)] shadow-2xs">
              <span className="h-2 w-2 rounded-full bg-[#16845B]" />
              <span>
                {activeCount} Live {activeCount === 1 ? "Insurer" : "Insurers"}
              </span>
            </div>
          ) : undefined
        }
      />

      <div className="p-4 sm:p-5 lg:p-6 2xl:p-8 space-y-4 sm:space-y-5">
        {/* Toolbar Card: Title + Search */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 shadow-2xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FDF2F4] text-[#C83E4D] border border-[#FECDD3] dark:bg-rose-950/40 dark:border-rose-900/50 dark:text-rose-300">
                <RefreshCw className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                    Select Insurance Company
                  </h2>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FDF2F4] dark:bg-rose-950/50 border border-[#FECDD3] dark:border-rose-800 px-2.5 py-0.5 text-[10.5px] font-semibold text-[#C83E4D] dark:text-rose-300">
                    Policy Renewal
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  Pick an insurer card to launch renewal search, CKYC, and payment or manual policy entry.
                </p>
              </div>
            </div>

            <div className="w-full md:w-72 lg:w-80 shrink-0">
              <Input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search insurer (Generali, Bajaj...)"
                leftIcon={
                  <Search className="h-4 w-4 text-[var(--text-muted)]" />
                }
                rightIcon={
                  searchQuery ? (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      aria-label="Clear search"
                      className="rounded-md p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  ) : undefined
                }
                className="h-10 rounded-xl border border-[var(--input-border)] bg-[var(--surface-muted)]/60 focus-visible:bg-[var(--surface)] text-sm"
              />
            </div>
          </div>
        </div>

        {/* Loading State */}
        {companiesQuery.isLoading ? (
          <Card className="border-[var(--border)] bg-[var(--surface)] py-16 shadow-xs">
            <CardContent className="flex items-center justify-center">
              <DualRingLoader
                size="md"
                text="Loading Insurance Providers..."
                subtext="Preparing policy renewal workflows"
              />
            </CardContent>
          </Card>
        ) : companiesQuery.isError && companies.length === 0 ? (
          <div className="flex items-start gap-3 rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50 dark:bg-rose-950/30 p-4 text-sm text-[#C83E4D]">
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-semibold">Unable to load insurance providers</p>
              <p className="text-xs text-rose-700 dark:text-rose-300 mt-0.5">
                {(companiesQuery.error as Error)?.message ||
                  "Please check your connection and retry."}
              </p>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => void companiesQuery.refetch()}
            >
              Retry
            </Button>
          </div>
        ) : filteredCompanies.length === 0 ? (
          <Card className="border-[var(--border)] bg-[var(--surface)] py-10 shadow-xs">
            <CardContent>
              <EmptyState
                icon={<Building2 className="h-6 w-6" />}
                title="No matching provider found"
                description={
                  searchQuery
                    ? `No insurance company matched "${searchQuery}". Try clearing the search box.`
                    : "No active insurance providers are currently available."
                }
                action={
                  searchQuery ? (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setSearchQuery("")}
                    >
                      Clear Search
                    </Button>
                  ) : undefined
                }
              />
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {filteredCompanies.map((company) => {
              const isGc = company.isGenerali;

              const cardStyle = !isGc
                ? "border-[var(--border)] bg-[var(--surface-muted)]/60"
                : "hover:border-[#C83E4D]/60 hover:-translate-y-0.5 hover:shadow-md bg-[var(--surface)]";

              const badgeStyle = !isGc
                ? "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/60"
                : "bg-[#FDF2F4] dark:bg-rose-950/50 text-[#C83E4D] dark:text-rose-300 border-[#FECDD3] dark:border-rose-800";

              return (
                <div
                  key={company.uuid}
                  className={cn(
                    "relative overflow-hidden group flex flex-col justify-between rounded-2xl border border-[var(--border)] p-5 sm:p-6 text-left shadow-xs transition-all",
                    cardStyle
                  )}
                >
                  {!isGc && <ComingSoonRibbon />}

                  <div className={cn("space-y-3.5 sm:space-y-4", !isGc && "opacity-75")}>
                    <div className={cn("flex items-center justify-between gap-3", !isGc && "pr-10")}>
                      <div className="flex h-14 w-24 sm:h-16 sm:w-28 items-center justify-center overflow-hidden rounded-xl border border-[var(--border)] bg-white dark:bg-slate-900 p-2 shadow-2xs">
                        {company.company_logo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={company.company_logo}
                            alt={company.insurance_company_name}
                            className={cn(
                              "h-full w-full object-contain",
                              !isGc && "grayscale"
                            )}
                          />
                        ) : (
                          <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-secondary)]">
                            <Building2 className="h-5 w-5" />
                            <span>{company.short_name || "INSURER"}</span>
                          </div>
                        )}
                      </div>

                      {isGc && (
                        <span
                          className={cn(
                            "rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                            badgeStyle
                          )}
                        >
                          GENERALI CENTRAL
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)] leading-snug">
                        {company.insurance_company_name}
                      </h3>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                        <ShieldCheck
                          className={cn(
                            "h-3.5 w-3.5 shrink-0",
                            isGc ? "text-[#16845B]" : "text-slate-400"
                          )}
                        />
                        <span>
                          {isGc
                            ? "Digital renewal workflow & manual existing policy entry"
                            : "Renewal workflow coming soon for this provider"}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 sm:mt-5 border-t border-[var(--border)] pt-3.5">
                    {isGc ? (
                      <div className="grid grid-cols-2 gap-2.5">
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => openGcRenew(false)}
                          className="h-9 bg-[#C83E4D] hover:bg-[#A32937] text-white font-semibold shadow-2xs"
                        >
                          <span>Standard</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => openGcRenew(true)}
                          className="h-9 border-[#C83E4D]/35 bg-[#FDF2F4]/60 text-[#C83E4D] hover:bg-[#FDF2F4] hover:border-[#C83E4D] font-semibold dark:border-rose-800/60 dark:bg-rose-950/30 dark:text-rose-300"
                        >
                          <FileCheck2 className="h-3.5 w-3.5" />
                          <span>Manual Entry</span>
                        </Button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between text-xs font-bold text-amber-700 dark:text-amber-300">
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5" />
                          Releasing Soon
                        </span>
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300">
                          <Clock className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
