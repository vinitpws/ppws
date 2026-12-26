"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormLoadingOverlay } from "@/components/ui/form-primitives";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  formatDisplayDate,
  formatInrCurrency,
  todayYmd,
} from "@/lib/utils/commission-status";
import { getRequiredSplitYearCount } from "@/components/commission/master/commission-validation";
import {
  useCommissionByIdQuery,
  useDeleteCommissionMutation,
} from "@/queries/commission/commission.queries";
import {
  ArrowLeft,
  Calendar,
  GitBranch,
  Layers,
  Pencil,
  Percent,
  Trash2,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";

export function CommissionDetailClient({
  commissionId,
}: {
  commissionId: string;
}) {
  const router = useRouter();
  const detailQuery = useCommissionByIdQuery(commissionId);
  const deleteMutation = useDeleteCommissionMutation();
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const rule = detailQuery.data;
  const today = todayYmd();

  const handleConfirmDelete = async () => {
    if (!rule) return;
    try {
      await deleteMutation.mutateAsync(rule.uuid);
      toast.success("Commission rule deleted successfully.");
      setConfirmDeleteOpen(false);
      router.push("/admin/master/commission");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete commission rule."
      );
    }
  };

  if (detailQuery.isError) {
    return (
      <div className="p-6">
        <Card className="border border-[var(--border)] bg-[var(--surface)]">
          <CardContent className="py-12 text-center space-y-3">
            <p className="text-sm font-semibold text-[var(--error)]">
              {(detailQuery.error as Error)?.message ||
                "Unable to load commission rule details."}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => router.push("/admin/master/commission")}
            >
              Back to Commission Master
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const splitYearCount = getRequiredSplitYearCount(rule?.company_name);
  const yearEntries = rule
    ? [
        { label: "1st Year", value: rule.year_split.first_year },
        { label: "2nd Year", value: rule.year_split.second_year },
        { label: "3rd Year", value: rule.year_split.third_year },
        ...(splitYearCount === 5
          ? [
              { label: "4th Year", value: rule.year_split.fourth_year },
              { label: "5th Year", value: rule.year_split.fifth_year },
            ]
          : []),
      ]
    : [];

  return (
    <div className="relative flex flex-col min-h-full">
      <FormLoadingOverlay
        visible={detailQuery.isLoading}
        message="Loading commission details..."
      />

      <PageHeader
        title="Commission Rule Details"
        description={
          rule
            ? `${rule.company_name} • ${rule.product_name} (${rule.commission_type})`
            : "Inspect commission percentages, date slabs, year-wise splits, and age overrides."
        }
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Commission Master", href: "/admin/master/commission" },
          { label: "Details" },
        ]}
        backButton={
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => router.push("/admin/master/commission")}
            className="gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
        }
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
            {rule && (
              <>
                <Button
                  type="button"
                  variant="teal"
                  size="sm"
                  onClick={() =>
                    router.push(`/admin/master/commission/${rule.uuid}/edit`)
                  }
                  className="gap-1.5 font-semibold"
                >
                  <Pencil className="h-4 w-4" />
                  Edit Rule
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => setConfirmDeleteOpen(true)}
                  className="gap-1.5"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete
                </Button>
              </>
            )}
          </div>
        }
      />

      {rule && (
        <div className="p-3.5 sm:p-5 2xl:p-6 space-y-5">
          {/* Primary Overview */}
          <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-2xs">
            <CardHeader className="border-b border-[var(--border-light)] px-5 py-3.5 flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-[var(--text-primary)]">
                <Layers className="h-4 w-4 text-[var(--teal-dark)]" />
                Rule Overview
              </CardTitle>
              <TagBadge
                tone={rule.status === "ACTIVE" ? "success" : "error"}
                dot
              >
                {rule.status}
              </TagBadge>
            </CardHeader>
            <CardContent className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Insurance Company
                </p>
                <p className="mt-1 text-sm font-bold text-[var(--text-primary)]">
                  {rule.company_name || "—"}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Product Category
                </p>
                <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                  {rule.product_category_name || "—"}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Product
                </p>
                <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                  {rule.product_name || "—"}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Commission Type
                </p>
                <div className="mt-1">
                  <TagBadge tone="blue">{rule.commission_type}</TagBadge>
                </div>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Policy Type
                </p>
                <div className="mt-1">
                  <TagBadge tone="teal">{rule.policy_type}</TagBadge>
                </div>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Percentage Mode
                </p>
                <div className="mt-1">
                  <TagBadge
                    tone={rule.percentage_type === "fix" ? "success" : "warning"}
                  >
                    {rule.percentage_type === "fix"
                      ? "Fix Percentage"
                      : "Range-Wise Percentage"}
                  </TagBadge>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Fix or Range Schedule */}
          <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-2xs">
            <CardHeader className="border-b border-[var(--border-light)] px-5 py-3.5">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-[var(--text-primary)]">
                <Percent className="h-4 w-4 text-[var(--primary)]" />
                {rule.percentage_type === "fix"
                  ? "Fix Percentage Rate Schedule"
                  : "Range-Wise Commission Slabs"}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {rule.percentage_type === "fix" ? (
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>Sr. No.</TableHead>
                      <TableHead>Percentage</TableHead>
                      <TableHead>Start Date</TableHead>
                      <TableHead>End Date</TableHead>
                      <TableHead>Slab Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rule.fix_percentage_range.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={5}
                          className="py-8 text-center text-xs text-[var(--text-secondary)]"
                        >
                          No fix percentage slabs recorded.
                        </TableCell>
                      </TableRow>
                    ) : (
                      rule.fix_percentage_range.map((slab, idx) => {
                        const ongoing = !slab.end_date || slab.end_date >= today;
                        return (
                          <TableRow key={slab.local_id}>
                            <TableCell className="text-xs font-medium text-[var(--text-secondary)] tabular-nums">
                              {idx + 1}
                            </TableCell>
                            <TableCell className="font-bold text-[var(--text-primary)] tabular-nums">
                              {slab.percentage}%
                            </TableCell>
                            <TableCell className="text-xs">
                              <span className="inline-flex items-center gap-1.5">
                                <Calendar className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                                {formatDisplayDate(slab.start_date)}
                              </span>
                            </TableCell>
                            <TableCell className="text-xs">
                              {slab.end_date
                                ? formatDisplayDate(slab.end_date)
                                : "Ongoing"}
                            </TableCell>
                            <TableCell>
                              <TagBadge
                                tone={ongoing ? "success" : "neutral"}
                                dot
                              >
                                {ongoing ? "ACTIVE" : "EXPIRED"}
                              </TagBadge>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>Sr. No.</TableHead>
                      <TableHead>Basis</TableHead>
                      <TableHead>From (₹)</TableHead>
                      <TableHead>To (₹)</TableHead>
                      <TableHead>Rate (%)</TableHead>
                      <TableHead>Start Date</TableHead>
                      <TableHead>End Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rule.range_wise_percentage.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={7}
                          className="py-8 text-center text-xs text-[var(--text-secondary)]"
                        >
                          No range tiers recorded.
                        </TableCell>
                      </TableRow>
                    ) : (
                      rule.range_wise_percentage.map((slab, idx) => (
                        <TableRow key={slab.local_id}>
                          <TableCell className="text-xs font-medium text-[var(--text-secondary)] tabular-nums">
                            {idx + 1}
                          </TableCell>
                          <TableCell>
                            <TagBadge tone="blue">{slab.range_type}</TagBadge>
                          </TableCell>
                          <TableCell className="tabular-nums">
                            {formatInrCurrency(slab.range_from)}
                          </TableCell>
                          <TableCell className="tabular-nums">
                            {formatInrCurrency(slab.range_to)}
                          </TableCell>
                          <TableCell className="font-bold text-[var(--teal-dark)] tabular-nums">
                            {slab.range_percentage}%
                          </TableCell>
                          <TableCell className="text-xs">
                            {formatDisplayDate(slab.start_date)}
                          </TableCell>
                          <TableCell className="text-xs">
                            {slab.end_date
                              ? formatDisplayDate(slab.end_date)
                              : "Ongoing"}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          {/* Year-Wise Split & Age Criteria */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-2xs">
              <CardHeader className="border-b border-[var(--border-light)] px-5 py-3.5">
                <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-[var(--text-primary)]">
                  <GitBranch className="h-4 w-4 text-[var(--teal-dark)]" />
                  Year-Wise Split Breakdown
                </CardTitle>
              </CardHeader>
              <CardContent className="p-5">
                {rule.is_split_commission ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {yearEntries.map((yr) => (
                      <div
                        key={yr.label}
                        className="rounded-xl border border-[var(--border)] bg-[var(--background)]/70 p-3 text-center"
                      >
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                          {yr.label}
                        </p>
                        <p className="mt-1 text-base font-bold text-[var(--primary)] tabular-nums">
                          {yr.value}%
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[var(--text-secondary)]">
                    Year-wise split commission is not enabled for this rule.
                  </p>
                )}
              </CardContent>
            </Card>

            <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-2xs">
              <CardHeader className="border-b border-[var(--border-light)] px-5 py-3.5">
                <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-[var(--text-primary)]">
                  <UserCheck className="h-4 w-4 text-[var(--primary)]" />
                  Age Criteria Override
                </CardTitle>
              </CardHeader>
              <CardContent className="p-5">
                {rule.age_criteria ? (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="rounded-xl border border-[var(--border)] bg-[var(--section-blue)]/50 p-3.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                        Max Age Threshold
                      </p>
                      <p className="mt-1 text-lg font-bold text-[var(--text-primary)] tabular-nums">
                        {rule.max_age} Years
                      </p>
                    </div>
                    <div className="rounded-xl border border-[var(--border)] bg-[var(--section-teal)]/50 p-3.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                        Age Band Percentage
                      </p>
                      <p className="mt-1 text-lg font-bold text-[var(--teal-dark)] tabular-nums">
                        {rule.age_band_percentage}%
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-[var(--text-secondary)]">
                    Age-based commission override is not enabled for this rule.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title="Delete Commission Rule"
        description={
          rule
            ? `Are you sure you want to permanently delete the commission rule for "${rule.product_name || rule.company_name}"?`
            : ""
        }
        confirmText="Yes, Delete Rule"
        cancelText="No, Cancel"
        variant="danger"
        isLoading={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
