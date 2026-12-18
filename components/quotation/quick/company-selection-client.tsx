"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DualRingLoader } from "@/components/ui/dual-ring-loader";
import { EmptyState } from "@/components/ui/empty-state";
import { BajajCategoryModal } from "@/components/quotation/quick/bajaj/bajaj-category-modal";
import { useQuickQuotePaths } from "@/components/quotation/quick/quick-quote-paths";
import { useQuotationCompaniesQuery } from "@/queries/quotation/quick-quotation.queries";
import { cn } from "@/lib/utils";
import type { QuotationCompanyOption } from "@/types/quick-quotation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Search,
  ShieldCheck,
  X,
  Zap,
} from "lucide-react";

export function QuickQuotationCompanyClient({
  isPublicMode = false,
  onClose,
}: {
  isPublicMode?: boolean;
  onClose?: () => void;
}) {
  const router = useRouter();
  const paths = useQuickQuotePaths(isPublicMode);
  const companiesQuery = useQuotationCompaniesQuery();

  const [searchQuery, setSearchQuery] = useState("");
  const [bajajModalOpen, setBajajModalOpen] = useState(false);
  const [selectedBajajCompany, setSelectedBajajCompany] =
    useState<QuotationCompanyOption | null>(null);

  const companies = companiesQuery.data ?? [];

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

  const handleSelectCompany = (company: QuotationCompanyOption) => {
    if (!company.isBajaj && !company.isGenerali) return;
    if (typeof window !== "undefined") {
      sessionStorage.setItem(
        "quick_quote_selected_company",
        JSON.stringify(company)
      );
    }

    if (company.isBajaj) {
      setSelectedBajajCompany(company);
      setBajajModalOpen(true);
      return;
    }

    if (typeof window !== "undefined") {
      sessionStorage.removeItem("gc_quick_quotation_form_data");
    }
    router.push(paths.gcForm);
  };

  const handleBajajCategorySelect = (category: "HEALTH" | "TRAVEL") => {
    if (typeof window !== "undefined") {
      sessionStorage.setItem("bajaj_selected_category", category);
      if (category === "HEALTH") {
        sessionStorage.removeItem("bajaj_quick_quotation_form_data");
      }
    }
    setBajajModalOpen(false);
    if (category === "TRAVEL") {
      router.push(paths.bajajTravelForm);
      return;
    }
    router.push(paths.bajajForm);
  };

  return (
    <div className="p-6 w-full space-y-6">
      {/* Header Card */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-white p-5 sm:p-6 shadow-xs">
        <div className="flex items-start sm:items-center gap-3.5">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => (onClose ? onClose() : router.push(paths.quotationHome))}
            className="gap-1.5 shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            {paths.isPublic ? "Back to Login" : "Close"}
          </Button>
          <span className="hidden sm:flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#238F83] text-white">
            <Building2 className="h-5 w-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-[#173F5F]">
                Select Company for Quick Quotation
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#DDF2EC] px-2.5 py-0.5 text-[11px] font-semibold text-[#176B64]">
                <Zap className="h-3 w-3" />
                Instant Quote
              </span>
            </div>
            <p className="mt-0.5 text-xs sm:text-sm text-[#64748B]">
              Choose your insurance provider to generate a quick quote instantly
            </p>
          </div>
        </div>

        <div className="w-full md:w-80 shrink-0">
          <Input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search insurer (Generali, Bajaj...)"
            leftIcon={<Search className="h-4 w-4 text-[#94A3B8]" />}
            rightIcon={
              searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear provider search"
                  className="rounded-md p-1 text-[#64748B] hover:text-[#173F5F] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : undefined
            }
            className="h-10 rounded-xl border border-[#CBD5E1] bg-white text-sm"
          />
        </div>
      </div>

      {/* Loading State */}
      {companiesQuery.isLoading && (
        <Card className="border-[var(--border)] bg-white py-16 shadow-xs">
          <CardContent className="flex items-center justify-center">
            <DualRingLoader
              size="md"
              text="Loading Insurance Providers..."
              subtext="Preparing quick quotation engines"
            />
          </CardContent>
        </Card>
      )}

      {/* Error State */}
      {companiesQuery.isError && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-[#C83E4D]">
          <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-semibold">Unable to load insurance providers</p>
            <p className="text-xs text-rose-700 mt-0.5">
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
      )}

      {/* Empty Search State */}
      {!companiesQuery.isLoading &&
        !companiesQuery.isError &&
        filteredCompanies.length === 0 && (
          <Card className="border-[var(--border)] bg-white py-10 shadow-xs">
            <CardContent>
              <EmptyState
                title="No matching provider found"
                description={
                  searchQuery
                    ? `No insurance company matched "${searchQuery}". Try clearing the search box.`
                    : "No active insurance providers are currently configured for Quick Quotation."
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
        )}

      {/* Provider Cards Grid */}
      {!companiesQuery.isLoading &&
        !companiesQuery.isError &&
        filteredCompanies.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredCompanies.map((company) => {
              const isEnabled = company.isBajaj || company.isGenerali;
              const accentClass = !isEnabled
                ? "border-t-4 border-t-slate-300 opacity-75 bg-slate-50/70"
                : company.isBajaj
                  ? "border-t-4 border-t-[#205F99] hover:border-[#205F99] hover:shadow-md cursor-pointer"
                  : "border-t-4 border-t-[#C83E4D] hover:border-[#C83E4D] hover:shadow-md cursor-pointer";

              const badgeStyle = !isEnabled
                ? "bg-slate-100 text-slate-600 border-slate-200"
                : company.isBajaj
                  ? "bg-[#EAF3FA] text-[#205F99] border-[#BFDBFE]"
                  : "bg-[#FDF2F4] text-[#C83E4D] border-[#FECDD3]";

              const actionTextClass = !isEnabled
                ? "text-slate-400"
                : company.isBajaj
                  ? "text-[#205F99]"
                  : "text-[#C83E4D]";

              return (
                <button
                  key={company.uuid}
                  type="button"
                  disabled={!isEnabled}
                  onClick={() => handleSelectCompany(company)}
                  className={cn(
                    "relative overflow-hidden group flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-white p-5 text-left shadow-xs transition-all disabled:cursor-not-allowed",
                    accentClass
                  )}
                >
                  {/* Coming Soon Ribbon for non-Bajaj / non-GC providers */}
                  {!isEnabled && (
                    <span
                      aria-label="Coming Soon"
                      className="pointer-events-none absolute right-[-34px] top-[16px] z-10 w-[130px] rotate-45 bg-[#173F5F] py-1 text-center text-[10px] font-bold uppercase tracking-wider text-white shadow-xs"
                    >
                      Coming Soon
                    </span>
                  )}

                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex h-16 w-28 items-center justify-center overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-2">
                        {company.company_logo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={company.company_logo}
                            alt={company.insurance_company_name}
                            className={cn(
                              "h-full w-full object-contain",
                              !isEnabled && "grayscale"
                            )}
                          />
                        ) : (
                          <div className="flex items-center gap-1.5 text-xs font-bold text-[#64748B]">
                            <Building2 className="h-5 w-5" />
                            <span>{company.short_name || "INSURER"}</span>
                          </div>
                        )}
                      </div>

                      <span
                        className={cn(
                          "rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                          badgeStyle
                        )}
                      >
                        {company.isBajaj
                          ? "BAJAJ • HEALTH / TRAVEL"
                          : company.isGenerali
                            ? "GENERALI CENTRAL"
                            : "COMING SOON"}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-base font-bold text-[#173F5F] leading-snug">
                        {company.insurance_company_name}
                      </h3>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-[#64748B]">
                        <ShieldCheck
                          className={cn(
                            "h-3.5 w-3.5 shrink-0",
                            isEnabled ? "text-[#176B64]" : "text-slate-400"
                          )}
                        />
                        <span>
                          {!isEnabled
                            ? "Quick quotation support coming soon for this provider"
                            : company.isBajaj
                              ? "Instant Family Floater, Individual & Travel quotes"
                              : "Live zone-wise premium calculation & PDF summary"}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-[#E2E8F0] pt-3.5">
                    <span className={cn("text-xs font-bold", actionTextClass)}>
                      {isEnabled ? "Select Provider" : "Coming Soon"}
                    </span>
                    <span
                      className={cn(
                        "inline-flex h-7 w-7 items-center justify-center rounded-lg border transition-colors",
                        badgeStyle
                      )}
                    >
                      <ArrowRight
                        className={cn(
                          "h-3.5 w-3.5",
                          isEnabled && "transition-transform group-hover:translate-x-0.5"
                        )}
                      />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

      <BajajCategoryModal
        open={bajajModalOpen}
        onOpenChange={setBajajModalOpen}
        companyName={selectedBajajCompany?.insurance_company_name}
        companyLogo={selectedBajajCompany?.company_logo}
        onSelectCategory={handleBajajCategorySelect}
      />
    </div>
  );
}
