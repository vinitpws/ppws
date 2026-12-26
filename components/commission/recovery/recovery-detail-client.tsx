"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormLoadingOverlay } from "@/components/ui/form-primitives";
import {
  SummaryMetricCard,
  TagBadge,
} from "@/components/ui/data-table/table-primitives";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { generateLoanEmiSchedule } from "@/components/commission/recovery/recovery-validation";
import { commissionAmountToWords } from "@/lib/utils/commission-amount-words";
import {
  formatDisplayDate,
  formatInrCurrency,
  getStatusToggleDialogProps,
} from "@/lib/utils/commission-status";
import {
  useRecoveryByIdQuery,
  useToggleRecoveryStatusMutation,
} from "@/queries/commission/recovery.queries";
import {
  ArrowLeft,
  BadgePercent,
  Calendar,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Layers,
  Pencil,
  Power,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";

export function RecoveryDetailClient({ recoveryId }: { recoveryId: string }) {
  const router = useRouter();
  const detailQuery = useRecoveryByIdQuery(recoveryId);
  const toggleMutation = useToggleRecoveryStatusMutation();
  const [confirmStatusOpen, setConfirmStatusOpen] = useState(false);

  const item = detailQuery.data;

  const emiScheduleInfo = useMemo(() => {
    if (!item || item.recovery_type !== "loan") return null;
    const paidDatesMap: Record<number, string> = {};
    for (const rec of item.emi_record) {
      const no = Number(rec.emi_installment);
      if (no > 0 && rec.paid_emi_date) {
        paidDatesMap[no] = rec.paid_emi_date;
      }
    }
    return generateLoanEmiSchedule({
      loanAmount: item.loan_amount,
      emiTenure: item.emi_tenure,
      paidEmis: item.paid_emis,
      loanDate: item.loan_date,
      loanStatus: item.loan_status,
      paidDatesMap,
    });
  }, [item]);

  if (detailQuery.isError) {
    return (
      <div className="p-6">
        <Card className="border border-[var(--border)] bg-[var(--surface)]">
          <CardContent className="py-12 text-center space-y-3">
            <p className="text-sm font-semibold text-[var(--error)]">
              {(detailQuery.error as Error)?.message ||
                "Unable to load recovery details."}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => router.push("/commission/recovery")}
            >
              Back to Recovery List
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const dialogProps = item
    ? getStatusToggleDialogProps("Recovery", item.status)
    : null;

  const handleConfirmToggle = async () => {
    if (!item || !dialogProps) return;
    try {
      await toggleMutation.mutateAsync({
        uuid: item.uuid,
        status: dialogProps.nextStatus,
      });
      toast.success(
        `Recovery record ${
          dialogProps.nextStatus === "ACTIVE" ? "activated" : "deactivated"
        } successfully.`
      );
      setConfirmStatusOpen(false);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to update status."
      );
    }
  };

  return (
    <div className="relative flex flex-col min-h-full">
      <FormLoadingOverlay
        visible={detailQuery.isLoading}
        message="Loading recovery details..."
      />

      <PageHeader
        title="Recovery Details & Schedule"
        description={
          item
            ? `${item.party_name} • ${item.recovery_type.toUpperCase()} (${item.commission_type})`
            : "Inspect loan EMI schedules, TDS rate slabs, or advance details."
        }
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Recovery", href: "/commission/recovery" },
          { label: "Details" },
        ]}
        backButton={
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => router.push("/commission/recovery")}
            className="gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
        }
        actions={
          <div className="flex flex-wrap items-center justify-end gap-2">
            {item && (
              <>
                <Button
                  type="button"
                  variant="teal"
                  size="sm"
                  onClick={() =>
                    router.push(`/commission/recovery/${item.uuid}/edit`)
                  }
                  className="gap-1.5 font-semibold"
                >
                  <Pencil className="h-4 w-4" />
                  Edit
                </Button>
                <Button
                  type="button"
                  variant={item.status === "ACTIVE" ? "destructive" : "teal"}
                  size="sm"
                  onClick={() => setConfirmStatusOpen(true)}
                  className="gap-1.5 font-semibold"
                >
                  <Power className="h-4 w-4" />
                  {item.status === "ACTIVE" ? "Deactivate" : "Activate"}
                </Button>
              </>
            )}
          </div>
        }
      />

      {item && (
        <div className="p-3.5 sm:p-5 2xl:p-6 space-y-5">
          {/* Header Party Card */}
          <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-2xs">
            <CardHeader className="border-b border-[var(--border-light)] px-5 py-3.5 flex flex-row items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-[var(--text-primary)]">
                <Layers className="h-4 w-4 text-[var(--teal-dark)]" />
                Party & Overview
              </CardTitle>
              <div className="flex items-center gap-2">
                <TagBadge tone="blue">{item.commission_type}</TagBadge>
                <TagBadge tone="teal" className="uppercase">
                  {item.recovery_type}
                </TagBadge>
                <TagBadge
                  tone={item.status === "ACTIVE" ? "success" : "error"}
                  dot
                >
                  {item.status}
                </TagBadge>
              </div>
            </CardHeader>
            <CardContent className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  {item.commission_type === "RECEIVABLE"
                    ? "Insurance Company"
                    : "Employee / Advisor"}
                </p>
                <p className="mt-1 text-sm font-bold text-[var(--text-primary)]">
                  {item.party_name}
                </p>
              </div>
              {item.commission_type === "PAYABLE" && (
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Employee Category
                  </p>
                  <p className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
                    {item.employee_type || "EMPLOYEE"}
                  </p>
                </div>
              )}
              <div className="sm:col-span-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Remarks
                </p>
                <p className="mt-1 text-sm text-[var(--text-body)]">
                  {item.remarks || "—"}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Loan Detail + Monthly Schedule */}
          {item.recovery_type === "loan" && emiScheduleInfo && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <SummaryMetricCard
                  label="Loan Principal"
                  value={formatInrCurrency(item.loan_amount)}
                  icon={Wallet}
                  tone="teal"
                />
                <SummaryMetricCard
                  label="Paid Amount"
                  value={formatInrCurrency(emiScheduleInfo.totalPaidAmount)}
                  icon={CheckCircle2}
                  tone="success"
                />
                <SummaryMetricCard
                  label="Remaining Amount"
                  value={formatInrCurrency(
                    emiScheduleInfo.totalRemainingAmount
                  )}
                  icon={CreditCard}
                  tone="error"
                />
                <SummaryMetricCard
                  label="Monthly EMI & Next Due"
                  value={formatInrCurrency(emiScheduleInfo.monthlyEmi)}
                  icon={CalendarClock}
                  tone="teal"
                />
              </div>

              {/* Repayment Progress Bar */}
              <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-2xs">
                <CardContent className="p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[var(--text-primary)]">
                      Loan Repayment Progress ({emiScheduleInfo.progressPercent}
                      %) — {item.paid_emis} of {item.emi_tenure} EMIs
                    </span>
                    <span className="text-[var(--text-secondary)]">
                      Next Due:{" "}
                      <strong>
                        {emiScheduleInfo.nextDueDate !== "Completed" &&
                        emiScheduleInfo.nextDueDate !== "—"
                          ? formatDisplayDate(emiScheduleInfo.nextDueDate)
                          : emiScheduleInfo.nextDueDate}
                      </strong>{" "}
                      • Loan Date:{" "}
                      <strong>{formatDisplayDate(item.loan_date)}</strong> •
                      Maturity:{" "}
                      <strong>
                        {formatDisplayDate(emiScheduleInfo.maturityDate)}
                      </strong>
                    </span>
                  </div>
                  {commissionAmountToWords(item.loan_amount) && (
                    <p className="text-[11px] font-medium text-[var(--teal-dark)]">
                      Principal in Words: {commissionAmountToWords(item.loan_amount)}
                    </p>
                  )}
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[var(--teal)] to-[var(--primary)] transition-all duration-500"
                      style={{ width: `${emiScheduleInfo.progressPercent}%` }}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Month-by-Month EMI Schedule Table */}
              <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-2xs overflow-hidden">
                <CardHeader className="border-b border-[var(--border-light)] px-5 py-3.5 flex flex-row items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-[var(--text-primary)]">
                    <Calendar className="h-4 w-4 text-[var(--primary)]" />
                    Month-by-Month EMI Schedule
                  </CardTitle>
                  <TagBadge
                    tone={item.loan_status === "PAID" ? "success" : "warning"}
                    dot
                  >
                    Loan {item.loan_status}
                  </TagBadge>
                </CardHeader>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow className="hover:bg-transparent">
                        <TableHead>Sr. No.</TableHead>
                        <TableHead>Installment</TableHead>
                        <TableHead>Due / Paid Date</TableHead>
                        <TableHead>Opening Balance</TableHead>
                        <TableHead>Monthly EMI</TableHead>
                        <TableHead>Closing Balance</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {emiScheduleInfo.schedule.length === 0 ? (
                        <TableRow>
                          <TableCell
                            colSpan={7}
                            className="py-8 text-center text-xs text-[var(--text-secondary)]"
                          >
                            No EMI schedule rows available.
                          </TableCell>
                        </TableRow>
                      ) : (
                        emiScheduleInfo.schedule.map((row, idx) => (
                          <TableRow key={row.installment}>
                            <TableCell className="text-xs font-medium text-[var(--text-secondary)] tabular-nums">
                              {idx + 1}
                            </TableCell>
                            <TableCell className="font-semibold text-[var(--text-primary)] tabular-nums">
                              EMI #{row.installment}
                            </TableCell>
                            <TableCell className="text-xs">
                              {formatDisplayDate(row.dueDate)}
                            </TableCell>
                            <TableCell className="tabular-nums">
                              {formatInrCurrency(row.openingBalance)}
                            </TableCell>
                            <TableCell className="font-bold text-[var(--primary)] tabular-nums">
                              {formatInrCurrency(row.emiAmount)}
                            </TableCell>
                            <TableCell className="tabular-nums font-medium">
                              {formatInrCurrency(row.closingBalance)}
                            </TableCell>
                            <TableCell>
                              <TagBadge
                                tone={
                                  row.status === "PAID"
                                    ? "success"
                                    : row.status === "NEXT_DUE"
                                      ? "warning"
                                      : "neutral"
                                }
                                dot
                              >
                                {row.status === "NEXT_DUE"
                                  ? "NEXT DUE"
                                  : row.status}
                              </TagBadge>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </>
          )}

          {/* TDS Slabs Table */}
          {item.recovery_type === "tds" && (
            <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-2xs overflow-hidden">
              <CardHeader className="border-b border-[var(--border-light)] px-5 py-3.5">
                <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-[var(--text-primary)]">
                  <BadgePercent className="h-4 w-4 text-[var(--primary)]" />
                  TDS Slabs & Historical Changes
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>Sr. No.</TableHead>
                      <TableHead>TDS Rate (%)</TableHead>
                      <TableHead>Start Date</TableHead>
                      <TableHead>End Date</TableHead>
                      <TableHead>Slab Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {item.tds_slabs.length === 0 ? (
                      <TableRow>
                        <TableCell
                          colSpan={5}
                          className="py-8 text-center text-xs text-[var(--text-secondary)]"
                        >
                          No TDS slabs configured.
                        </TableCell>
                      </TableRow>
                    ) : (
                      item.tds_slabs.map((slab, idx) => (
                        <TableRow key={slab.local_id}>
                          <TableCell className="text-xs font-medium text-[var(--text-secondary)] tabular-nums">
                            {idx + 1}
                          </TableCell>
                          <TableCell className="font-bold text-[var(--primary)] tabular-nums">
                            {slab.tds_percentage}%
                          </TableCell>
                          <TableCell className="text-xs">
                            {formatDisplayDate(slab.start_date)}
                          </TableCell>
                          <TableCell className="text-xs">
                            {slab.end_date
                              ? formatDisplayDate(slab.end_date)
                              : "Ongoing"}
                          </TableCell>
                          <TableCell>
                            <TagBadge
                              tone={!slab.end_date ? "success" : "neutral"}
                              dot
                            >
                              {!slab.end_date ? "ONGOING" : "HISTORICAL"}
                            </TagBadge>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}

          {/* Advance Detail Card */}
          {item.recovery_type === "advance" && (
            <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-2xs">
              <CardHeader className="border-b border-[var(--border-light)] px-5 py-3.5">
                <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-[var(--text-primary)]">
                  <Wallet className="h-4 w-4 text-[var(--teal-dark)]" />
                  Advance Settlement Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-xl border border-[var(--border)] bg-[var(--section-blue)]/40 p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Advance Amount
                  </p>
                  <p className="mt-1 text-xl font-bold text-[var(--primary)] tabular-nums">
                    {formatInrCurrency(item.loan_amount)}
                  </p>
                  <p className="mt-1 text-xs font-medium text-[var(--teal-dark)]">
                    {commissionAmountToWords(item.loan_amount)}
                  </p>
                </div>

                <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Advance Date
                  </p>
                  <p className="mt-1 text-base font-bold text-[var(--text-primary)]">
                    {formatDisplayDate(item.advance_date)}
                  </p>
                </div>

                <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Current Status
                  </p>
                  <div className="mt-2">
                    <TagBadge
                      tone={item.status === "ACTIVE" ? "success" : "error"}
                      dot
                    >
                      {item.status}
                    </TagBadge>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {item && dialogProps && (
        <ConfirmDialog
          open={confirmStatusOpen}
          onOpenChange={setConfirmStatusOpen}
          title={dialogProps.title}
          description={dialogProps.description}
          confirmText={dialogProps.confirmText}
          cancelText={dialogProps.cancelText}
          variant={dialogProps.variant}
          isLoading={toggleMutation.isPending}
          onConfirm={handleConfirmToggle}
        />
      )}
    </div>
  );
}
