"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  FormFieldError,
  FormFieldLabel,
} from "@/components/ui/form-primitives";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import { GcDatePartsInput } from "@/components/policy/gc/steps/gc-date-parts-input";
import {
  formatDatePartsToIso,
  parseAnyDateToParts,
} from "@/components/policy/gc/gc-proposal.utils";
import {
  normalizeRenewZone,
  parseGcRenewalQuoteResponse,
  parsePolicySearchResponse,
} from "@/components/policy/renew/gc/gc-renew.utils";
import { GcRenewalFetchQuoteCard } from "@/components/policy/renew/gc/gc-renewal-fetch-quote-card";
import {
  useFindGcPolicyMutation,
  useRenewGcPolicyMutation,
} from "@/queries/policy/gc-renew.queries";
import type { GcDateParts } from "@/types/gc-proposal";
import type { GcRenewSearchResult, GcRenewZone } from "@/types/gc-renew";
import {
  AlertTriangle,
  CheckCircle2,
  FileSearch,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface GcRenewSearchFormProps {
  policyUuid: string;
  policyNumber: string;
  endDate: string;
  riskManagerUuid: string;
  detectedZone: GcRenewZone;
  zoneDecision: GcRenewZone;
  zoneCheckStale: boolean;
  fetchedRawQuote?: Record<string, any> | null;
  onChangeSearchFields: (next: {
    policyNumber?: string;
    endDate?: string;
  }) => void;
  onSearchHydrate: (result: GcRenewSearchResult) => void;
  onRenewalFetched: (next: {
    zone: GcRenewZone;
    zoneDecision: GcRenewZone;
    rawResponse: Record<string, any>;
    policyUuid?: string;
  }) => void;
  onUpdateZoneDecision: (zone: GcRenewZone, decision: GcRenewZone) => void;
}

/**
 * Manual Renewal Step 1 top search & renewal zone verification card.
 */
export function GcRenewSearchForm({
  policyUuid,
  policyNumber,
  endDate,
  riskManagerUuid,
  detectedZone,
  zoneDecision,
  zoneCheckStale,
  fetchedRawQuote,
  onChangeSearchFields,
  onSearchHydrate,
  onRenewalFetched,
  onUpdateZoneDecision,
}: GcRenewSearchFormProps) {
  const findMutation = useFindGcPolicyMutation();
  const renewMutation = useRenewGcPolicyMutation();

  const [hasSearched, setHasSearched] = useState(
    Boolean(policyNumber || endDate || policyUuid)
  );
  const [hasFetchedRenewal, setHasFetchedRenewal] = useState(
    Boolean(detectedZone || zoneDecision)
  );
  const [isUpgradingZone, setIsUpgradingZone] = useState(false);
  const [alreadyRenewedError, setAlreadyRenewedError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [localFetchedQuote, setLocalFetchedQuote] = useState<Record<
    string,
    any
  > | null>(fetchedRawQuote || null);
  const [endDateParts, setEndDateParts] = useState<GcDateParts>(() =>
    parseAnyDateToParts(endDate || "")
  );
  const lastEmittedEndDateRef = useRef<string>(endDate || "");

  useEffect(() => {
    if (endDate && endDate !== lastEmittedEndDateRef.current) {
      lastEmittedEndDateRef.current = endDate;
      setEndDateParts(parseAnyDateToParts(endDate));
    }
  }, [endDate]);

  const clearError = (key: string) => {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  };

  const handleSearchPolicy = async () => {
    const trimmed = policyNumber.trim();
    setAlreadyRenewedError("");

    if (!trimmed) {
      setErrors((prev) => ({
        ...prev,
        policy_number: "Enter the existing policy number to search.",
      }));
      toast.error("Please enter the policy number first.");
      return;
    }

    try {
      const res = await findMutation.mutateAsync({
        policy_number: trimmed,
        is_manual: true,
      });

      const parsed = parsePolicySearchResponse(res);
      if (parsed.ipp_type && parsed.ipp_type.toLowerCase().includes("renew")) {
        const msg = "This policy has already been renewed.";
        setAlreadyRenewedError(msg);
        setHasSearched(true);
        toast.error(msg);
        return;
      }

      onSearchHydrate(parsed);
      setHasSearched(true);
      setHasFetchedRenewal(false);
      setLocalFetchedQuote(null);
      setErrors({});
      toast.success(
        "Existing policy details loaded. Verify end date and click Fetch Renewal."
      );
    } catch (err: any) {
      setHasSearched(true);
      toast.error(
        err?.message ||
        "Policy not found. You can still enter the policy end date manually."
      );
    }
  };

  const handleFetchRenewal = async () => {
    const trimmedNo = policyNumber.trim();
    const trimmedEnd = endDate.trim();
    const nextErrors: Record<string, string> = {};

    if (!trimmedNo) nextErrors.policy_number = "Policy number is required.";
    if (!trimmedEnd) nextErrors.end_date = "Policy end date is required.";

    if (Object.keys(nextErrors).length > 0) {
      setErrors((prev) => ({ ...prev, ...nextErrors }));
      toast.error("Please provide policy number and policy end date.");
      return;
    }

    try {
      const res = await renewMutation.mutateAsync({
        step: "0",
        company_name: "GENERALI_CENTRAL",
        company_type: "GENERALI_CENTRAL",
        policy_number: trimmedNo,
        end_date: trimmedEnd,
        riskmanager_uuid: riskManagerUuid || undefined,
        is_manual: true,
        ...(policyUuid && !policyUuid.startsWith("MANUAL_")
          ? { policy_uuid: policyUuid }
          : {}),
      });

      const inner = res?.data ?? res ?? {};
      const nextZone = normalizeRenewZone(
        inner?.zone ?? inner?.renewal_zone ?? inner?.detected_zone ?? res?.zone
      );
      const nextDecision: GcRenewZone = nextZone === "Zone2" ? "" : nextZone || "Zone1";
      const nextUuid = String(inner?.policy_uuid || inner?.uuid || "").trim();

      setHasFetchedRenewal(true);
      setLocalFetchedQuote(inner);
      onRenewalFetched({
        zone: nextZone,
        zoneDecision: nextDecision,
        rawResponse: inner,
        policyUuid: nextUuid || undefined,
      });

      if (nextZone === "Zone2") {
        toast.warning(
          "Zone 2 detected for this renewal. Please choose to Upgrade to Zone 1 or Keep Zone 2."
        );
      } else {
        toast.success("Manual renewal check completed.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to fetch renewal quote.");
    }
  };

  const handleUpgradeToZone1 = async () => {
    const trimmedNo = policyNumber.trim();
    const trimmedEnd = endDate.trim();
    if (!trimmedNo || !trimmedEnd) {
      toast.error("Policy number and end date are required to upgrade zone.");
      return;
    }

    try {
      setIsUpgradingZone(true);
      const res = await renewMutation.mutateAsync({
        step: "0",
        company_name: "GENERALI_CENTRAL",
        company_type: "GENERALI_CENTRAL",
        policy_number: trimmedNo,
        end_date: trimmedEnd,
        opted_zone: "Zone1",
        riskmanager_uuid: riskManagerUuid || undefined,
        is_manual: true,
        ...(policyUuid && !policyUuid.startsWith("MANUAL_")
          ? { policy_uuid: policyUuid }
          : {}),
      });

      const inner = res?.data ?? res ?? {};
      const returnedZone = normalizeRenewZone(
        inner?.zone ?? inner?.renewal_zone ?? res?.zone
      );

      if (returnedZone === "Zone2") {
        toast.error(
          "Zone upgrade to Zone 1 was rejected by insurer API (still Zone 2). Choose Keep Zone 2 to proceed."
        );
        return;
      }

      onUpdateZoneDecision("Zone1", "Zone1");
      toast.success("Renewal upgraded to Zone 1.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to upgrade to Zone 1.");
    } finally {
      setIsUpgradingZone(false);
    }
  };

  const needsZoneDecision = detectedZone === "Zone2" && !zoneDecision;
  const parsedQuote = useMemo(() => {
    const src = fetchedRawQuote || localFetchedQuote;
    return src ? parseGcRenewalQuoteResponse(src) : null;
  }, [fetchedRawQuote, localFetchedQuote]);

  return (
    <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
      <CardHeader className="border-b border-[var(--border)] px-4 py-3 sm:px-5 sm:py-3.5 2xl:px-6 2xl:py-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-[var(--text-primary)]">
            <span className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg bg-[#FDF2F4] text-[#C83E4D] dark:bg-rose-950/40 dark:text-rose-300">
              <FileSearch className="h-4 w-4" />
            </span>
            Manual Renewal Lookup & Zone Verification
          </CardTitle>

          {zoneDecision ? (
            <TagBadge tone="success">Verified • {zoneDecision}</TagBadge>
          ) : detectedZone === "Zone2" ? (
            <TagBadge tone="warning">Zone 2 Selection Required</TagBadge>
          ) : (
            <TagBadge tone="blue">Manual Renewal Mode</TagBadge>
          )}
        </div>
      </CardHeader>

      <CardContent className="p-3.5 sm:p-5 2xl:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start gap-2.5 sm:gap-3">
          <div className="w-full lg:w-[280px] shrink-0">
            <FormFieldLabel required>Previous Policy Number</FormFieldLabel>
            <Input
              value={policyNumber}
              onChange={(e) => {
                onChangeSearchFields({
                  policyNumber: e.target.value.toUpperCase(),
                });
                setAlreadyRenewedError("");
                clearError("policy_number");
              }}
              placeholder="Enter old policy number"
              error={alreadyRenewedError || errors.policy_number}
              className="h-9 uppercase"
            />
            <FormFieldError
              message={alreadyRenewedError || errors.policy_number}
            />
          </div>

          <div className="shrink-0 lg:pt-[22px]">
            <Button
              type="button"
              variant="outline"
              onClick={handleSearchPolicy}
              isLoading={findMutation.isPending}
              className="w-full lg:w-auto h-9 px-3.5 gap-1.5 border-[#C83E4D]/40 text-[#C83E4D] hover:bg-[#FDF2F4] dark:text-rose-300 dark:hover:bg-rose-950/30 whitespace-nowrap"
            >
              {!findMutation.isPending && <FileSearch className="h-4 w-4" />}
              Search Policy
            </Button>
          </div>

          {(hasSearched || endDate) && (
            <>
              <div className="w-full lg:w-[205px] shrink-0">
                <FormFieldLabel required>Policy End Date</FormFieldLabel>
                <GcDatePartsInput
                  idPrefix="manual-renew-end-date"
                  value={endDateParts}
                  allowFutureYears
                  error={Boolean(errors.end_date)}
                  className="h-9"
                  onChange={(nextParts) => {
                    setEndDateParts(nextParts);
                    const nextIso =
                      nextParts.day.length === 2 &&
                        nextParts.month.length === 2 &&
                        nextParts.year.length === 4
                        ? formatDatePartsToIso(nextParts)
                        : "";
                    lastEmittedEndDateRef.current = nextIso;
                    onChangeSearchFields({ endDate: nextIso });
                    clearError("end_date");
                  }}
                />
                <FormFieldError message={errors.end_date} />
              </div>

              <div className="shrink-0 lg:pt-[22px]">
                <Button
                  type="button"
                  onClick={handleFetchRenewal}
                  isLoading={renewMutation.isPending && !isUpgradingZone}
                  disabled={Boolean(alreadyRenewedError)}
                  className="w-full lg:w-auto h-9 px-3.5 gap-1.5 bg-[#C83E4D] hover:bg-[#A32937] text-white whitespace-nowrap"
                >
                  {!(renewMutation.isPending && !isUpgradingZone) && (
                    <RefreshCw className="h-4 w-4" />
                  )}
                  Fetch Renewal
                </Button>
              </div>
            </>
          )}
        </div>

        {zoneCheckStale && (hasFetchedRenewal || detectedZone || zoneDecision) && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-200">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
            <span>
              Policy number or end date changed after verification. Please click{" "}
              <strong>Fetch Renewal</strong> again before saving Step 1.
            </span>
          </div>
        )}

        {detectedZone === "Zone2" && !zoneCheckStale && (
          <div
            className={cn(
              "rounded-xl border p-3.5 sm:p-4 transition-all",
              needsZoneDecision
                ? "border-amber-300 bg-amber-50/80 dark:border-amber-700/60 dark:bg-amber-950/25"
                : "border-emerald-300 bg-emerald-50/70 dark:border-emerald-700/50 dark:bg-emerald-950/20"
            )}
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <ShieldCheck
                  className={cn(
                    "h-5 w-5 shrink-0 mt-0.5",
                    needsZoneDecision ? "text-amber-600" : "text-emerald-600"
                  )}
                />
                <div>
                  <p className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                    {needsZoneDecision
                      ? "Zone 2 Renewal Detected — Action Required"
                      : `Zone Confirmed: ${zoneDecision}`}
                  </p>
                  <p className="text-[11px] sm:text-xs text-[var(--text-muted)]">
                    Choose whether to upgrade this manual renewal to Zone 1 or
                    keep Zone 2 before saving Basic Info below.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <Button
                  type="button"
                  size="sm"
                  onClick={handleUpgradeToZone1}
                  isLoading={isUpgradingZone}
                  className="bg-[#C83E4D] hover:bg-[#A32937] text-white"
                >
                  Upgrade to Zone 1
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={zoneDecision === "Zone2" ? "default" : "outline"}
                  onClick={() => {
                    onUpdateZoneDecision("Zone2", "Zone2");
                    toast.success("Kept Zone 2 for this renewal.");
                  }}
                  className={cn(
                    zoneDecision === "Zone2" &&
                    "bg-emerald-600 hover:bg-emerald-700 text-white"
                  )}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Keep Zone 2
                </Button>
              </div>
            </div>
          </div>
        )}

        {parsedQuote?.hasQuoteData && !zoneCheckStale && (
          <GcRenewalFetchQuoteCard
            quote={parsedQuote}
            zoneLabel={zoneDecision || detectedZone || "Zone1"}
            fallbackPolicyNumber={policyNumber}
            fallbackEndDate={endDate}
          />
        )}
      </CardContent>
    </Card>
  );
}
