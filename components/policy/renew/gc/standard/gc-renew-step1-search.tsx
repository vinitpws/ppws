"use client";

import React, { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BrandLoaderOverlay } from "@/components/ui/dual-ring-loader";
import { Input } from "@/components/ui/input";
import { MobileNumberInput } from "@/components/ui/mobile-number-input";
import { AppSelect } from "@/components/ui/app-select";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import {
  FormFieldError,
  FormFieldLabel,
} from "@/components/ui/form-primitives";
import {
  GcFilePreviewDialog,
  GcFileUploadField,
} from "@/components/policy/gc/steps/gc-file-upload-field";
import { GcDatePartsInput } from "@/components/policy/gc/steps/gc-date-parts-input";
import {
  formatDatePartsToIso,
  parseAnyDateToParts,
} from "@/components/policy/gc/gc-proposal.utils";
import {
  buildStep4MembersFromRenewalQuote,
  normalizeRenewZone,
  parseGcRenewalQuoteResponse,
  parsePolicySearchResponse,
  validateStandardStep1Documents,
  type StandardDocError,
} from "@/components/policy/renew/gc/gc-renew.utils";
import { GcRenewalFetchQuoteCard } from "@/components/policy/renew/gc/gc-renewal-fetch-quote-card";
import {
  isValidAadhaar,
  isValidPan,
  sanitizeAadhaar,
  sanitizePan,
  validateAadhaarField,
  validatePanField,
  validatePhoneField,
} from "@/lib/regex";
import { formatCurrency } from "@/lib/formatters/currency";
import { usePolicyRiskManagersQuery } from "@/queries/policy/policy.queries";
import {
  useGcDeleteKycMutation,
  useGcUploadKycMutation,
} from "@/queries/policy/gc-proposal.queries";
import {
  useFindGcPolicyMutation,
  useRenewGcPolicyMutation,
} from "@/queries/policy/gc-renew.queries";
import type {
  GcRenewSearchResult,
  GcRenewStandardData,
  GcRenewZone,
} from "@/types/gc-renew";
import type {
  GcDateParts,
  GcStep4MemberValues,
} from "@/types/gc-proposal";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  FileSearch,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { sanitizeNonUuidText } from "@/lib/regex";
import { toast } from "sonner";

interface GcRenewStep1SearchProps {
  policyUuid: string;
  standardData: GcRenewStandardData;
  members: GcStep4MemberValues[];
  onHydrateSearch: (searchRes: GcRenewSearchResult) => void;
  onChangeMembers: (next: GcStep4MemberValues[]) => void;
  onRenewSuccess: (params: {
    policyUuid: string;
    standardData: GcRenewStandardData;
    members: GcStep4MemberValues[];
    rmUuid: string;
    rawResponse: Record<string, any>;
  }) => void;
  onBack: () => void;
}

const IMAGE_ACCEPT = "image/jpeg,image/jpg,image/png,image/webp";

export function GcRenewStep1Search({
  policyUuid,
  standardData,
  members,
  onHydrateSearch,
  onChangeMembers,
  onRenewSuccess,
  onBack,
}: GcRenewStep1SearchProps) {
  const findMutation = useFindGcPolicyMutation();
  const renewMutation = useRenewGcPolicyMutation();
  const uploadMutation = useGcUploadKycMutation();
  const deleteMutation = useGcDeleteKycMutation();
  const rmQuery = usePolicyRiskManagersQuery();

  const [oldPolicyNumber, setOldPolicyNumber] = useState(
    standardData.old_policy_number || ""
  );
  const [endDate, setEndDate] = useState(standardData.end_date || "");
  const [endDateParts, setEndDateParts] = useState<GcDateParts>(() =>
    parseAnyDateToParts(standardData.end_date || "")
  );
  const [showEndDate, setShowEndDate] = useState(
    Boolean(standardData.end_date || standardData.policy_uuid)
  );
  const [clientMobile, setClientMobile] = useState(
    standardData.mobile_number || ""
  );
  const [rmUuid, setRmUuid] = useState(standardData.risk_manager_uuid || "");
  const [detectedZone, setDetectedZone] = useState<GcRenewZone>(
    standardData.zone || ""
  );
  const [zoneDecision, setZoneDecision] = useState<GcRenewZone>(
    standardData.zone_decision || ""
  );
  const [zoneCheckStale, setZoneCheckStale] = useState(false);
  const [renewalQuoteData, setRenewalQuoteData] = useState<Record<
    string,
    any
  > | null>(standardData.raw || null);

  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [isSavingStep1, setIsSavingStep1] = useState(false);
  const [docErrors, setDocErrors] = useState<StandardDocError>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [previewDoc, setPreviewDoc] = useState<{
    url: string;
    title: string;
  } | null>(null);

  const rmOptions = useMemo(
    () =>
      (rmQuery.data ?? []).map((rm) => ({
        label: rm.name,
        value: rm.uuid,
      })),
    [rmQuery.data]
  );

  const headMember = members[0];

  const handlePolicyNumberChange = (val: string) => {
    const clean = val.toUpperCase();
    setOldPolicyNumber(clean);
    if (detectedZone || zoneDecision || renewalQuoteData) {
      setZoneCheckStale(true);
    }
    setFieldErrors((prev) => ({ ...prev, oldPolicyNumber: "" }));
  };

  const handleEndDateChange = (val: string) => {
    setEndDate(val);
    if (detectedZone || zoneDecision || renewalQuoteData) {
      setZoneCheckStale(true);
    }
    setFieldErrors((prev) => ({ ...prev, endDate: "" }));
  };

  // 1) Search Existing Policy
  const handleSearchPolicy = async () => {
    const trimmedNo = oldPolicyNumber.trim().toUpperCase();
    if (!trimmedNo) {
      setFieldErrors((prev) => ({
        ...prev,
        oldPolicyNumber: "Enter existing Policy Number to search.",
      }));
      return;
    }

    setShowEndDate(true);
    try {
      const res = await findMutation.mutateAsync({
        policy_number: trimmedNo,
        step: "0",
        ...(policyUuid && !policyUuid.startsWith("MANUAL_")
          ? { policy_uuid: policyUuid }
          : {}),
      });

      const parsed = parsePolicySearchResponse(res, trimmedNo);
      if (parsed.end_date) {
        setEndDate(parsed.end_date);
        setEndDateParts(parseAnyDateToParts(parsed.end_date));
      }
      if (parsed.mobile_number) setClientMobile(parsed.mobile_number);
      if (parsed.risk_manager_uuid) setRmUuid(parsed.risk_manager_uuid);

      setDetectedZone("");
      setZoneDecision("");
      setZoneCheckStale(false);
      setRenewalQuoteData(null);

      onHydrateSearch(parsed);
      toast.success("Existing policy details loaded.");
    } catch (err: any) {
      // Always reveal Policy End Date on error so user can enter manually
      setShowEndDate(true);
      toast.error(
        err?.message ||
        "Policy not found in database. You can still enter the Policy End Date manually and fetch renewal details."
      );
    }
  };

  // 2) Fetch Renewal Details & Zone Check
  const handleFetchRenewalDetails = async (optedZone?: GcRenewZone) => {
    const trimmedNo = oldPolicyNumber.trim().toUpperCase();
    const trimmedEndDate = endDate.trim();
    if (!trimmedNo) {
      setFieldErrors((prev) => ({
        ...prev,
        oldPolicyNumber: "Policy Number is required.",
      }));
      return;
    }
    if (!trimmedEndDate) {
      setShowEndDate(true);
      setFieldErrors((prev) => ({
        ...prev,
        endDate: "Policy End Date is required.",
      }));
      return;
    }

    try {
      const res = await renewMutation.mutateAsync({
        step: "0",
        company_name: "GENERALI_CENTRAL",
        company_type: "GENERALI_CENTRAL",
        policy_number: trimmedNo,
        end_date: trimmedEndDate,
        ...(optedZone ? { opted_zone: optedZone } : {}),
      });

      const layer1 = res?.data ?? res ?? {};
      const responseData = Array.isArray(layer1) ? layer1[0] || {} : layer1;
      const zone = normalizeRenewZone(
        responseData?.zone ?? res?.zone ?? standardData.zone
      );

      if (optedZone === "Zone1" && zone === "Zone2") {
        toast.error(
          "Zone upgrade to Zone 1 was not accepted by the insurer API (still Zone2)."
        );
        return;
      }

      setRenewalQuoteData(responseData);
      setZoneCheckStale(false);
      const parsedQuote = parseGcRenewalQuoteResponse(responseData);
      const effectiveZone = zone || parsedQuote.zone || (parsedQuote.isZoneUpgradable ? "Zone2" : "Zone1");
      setDetectedZone(effectiveZone);

      if (parsedQuote.members.length > 0) {
        const mergedMembers = buildStep4MembersFromRenewalQuote(
          parsedQuote,
          members
        );
        onChangeMembers(mergedMembers);
      }

      if (optedZone === "Zone1") {
        setZoneDecision("Zone1");
        toast.success("Upgraded renewal quote to Zone 1.");
      } else if (effectiveZone === "Zone2") {
        setZoneDecision("");
        toast.info(
          "Zone 2 detected for this renewal. Choose Upgrade to Zone 1 or Keep Zone 2 before proceeding."
        );
      } else {
        setZoneDecision(effectiveZone || "Zone1");
        toast.success("Renewal details fetched successfully.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to fetch renewal details from GC.");
    }
  };

  // Document Upload / Delete Handlers (Head/Self Member)
  const validateImageOnly = (file: File): string | null => {
    const allowed = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
    if (!allowed.includes(file.type.toLowerCase())) {
      return "Only JPG, PNG, or WEBP image files are allowed.";
    }
    if (file.size > 5 * 1024 * 1024) {
      return "File size must be under 5 MB.";
    }
    return null;
  };

  const handleUploadHeadDoc = async (
    docType: "aadhar_front" | "aadhar_back" | "pan_file",
    file: File
  ) => {
    const err = validateImageOnly(file);
    if (err) {
      toast.error(err);
      return;
    }

    setUploadingKey(docType);
    try {
      const fd = new FormData();
      fd.append("files", file);
      const uploaded = await uploadMutation.mutateAsync({
        file,
        docType: docType === "pan_file" ? "pan_file" : docType === "aadhar_front" ? "adhar_front" : "adhar_back",
      });

      const updatedMembers = members.map((m, i) => {
        if (i !== 0) return m;
        if (docType === "aadhar_front") {
          return {
            ...m,
            aadhaar_front_uuid: uploaded.uuid,
            aadhaar_front_url: uploaded.url,
          };
        }
        if (docType === "aadhar_back") {
          return {
            ...m,
            aadhaar_back_uuid: uploaded.uuid,
            aadhaar_back_url: uploaded.url,
          };
        }
        return {
          ...m,
          pan_uuid: uploaded.uuid,
          pan_url: uploaded.url,
        };
      });

      onChangeMembers(updatedMembers);
      setDocErrors((prev) => ({ ...prev, [docType]: undefined }));
      toast.success("KYC document uploaded.");
    } catch (e: any) {
      toast.error(e?.message || "Failed to upload image.");
    } finally {
      setUploadingKey(null);
    }
  };

  const handleDeleteHeadDoc = async (
    docType: "aadhar_front" | "aadhar_back" | "pan_file"
  ) => {
    const target = members[0];
    if (!target) return;
    const uuid =
      docType === "aadhar_front"
        ? target.aadhaar_front_uuid
        : docType === "aadhar_back"
          ? target.aadhaar_back_uuid
          : target.pan_uuid;

    setUploadingKey(docType);
    try {
      if (uuid) {
        await deleteMutation.mutateAsync(uuid);
      }
      onChangeMembers(
        members.map((m, i) => {
          if (i !== 0) return m;
          if (docType === "aadhar_front") {
            return { ...m, aadhaar_front_uuid: "", aadhaar_front_url: "" };
          }
          if (docType === "aadhar_back") {
            return { ...m, aadhaar_back_uuid: "", aadhaar_back_url: "" };
          }
          return { ...m, pan_uuid: "", pan_url: "" };
        })
      );
      toast.success("Document removed.");
    } catch (e: any) {
      toast.error(e?.message || "Failed to remove document.");
    } finally {
      setUploadingKey(null);
    }
  };

  const updateHeadDocNumber = (
    field: "aadhaar_number" | "pan_number",
    val: string
  ) => {
    onChangeMembers(
      members.map((m, i) => (i === 0 ? { ...m, [field]: val } : m))
    );
    setDocErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  // 3) Validate & Submit Step 1 -> Advance to Step 2
  const handleProceedStep1 = async () => {
    const errs: Record<string, string> = {};
    const trimmedNo = oldPolicyNumber.trim().toUpperCase();
    const trimmedEnd = endDate.trim();
    const cleanMobile = clientMobile.replace(/\D/g, "").slice(-10);
    const effectiveRmUuid = rmUuid.trim();

    if (!trimmedNo) errs.oldPolicyNumber = "Policy Number is required.";
    if (!trimmedEnd) errs.endDate = "Policy End Date is required.";
    if (!effectiveRmUuid) errs.rmUuid = "Risk Manager is required.";

    const mobErr = validatePhoneField(cleanMobile, {
      required: true,
      label: "Mobile Number",
    });
    if (mobErr) errs.clientMobile = mobErr;

    const dErrs = validateStandardStep1Documents(headMember);
    setFieldErrors(errs);
    setDocErrors(dErrs);

    if (
      Object.keys(errs).length > 0 ||
      Object.keys(dErrs).length > 0
    ) {
      toast.error("Please resolve all highlighted errors before proceeding.");
      return;
    }

    if (zoneCheckStale) {
      toast.error(
        "Policy Number or End Date changed. Please re-fetch renewal details first."
      );
      return;
    }

    if (!renewalQuoteData && !policyUuid) {
      toast.error("Please click Fetch Renewal Details before proceeding.");
      return;
    }

    if (detectedZone === "Zone2" && !zoneDecision) {
      toast.error(
        "Zone 2 detected. Choose either Upgrade to Zone 1 or Keep Zone 2 before continuing."
      );
      return;
    }

    const formattedMembers = members.map((m) => ({
      ...(m.uuid ? { client_member_uuid: m.uuid } : {}),
      first_name: m.first_name.trim().toUpperCase(),
      middle_name: m.middle_name.trim().toUpperCase(),
      last_name: m.last_name.trim().toUpperCase(),
      relation: m.relation,
      gender: m.gender,
      dob: formatDatePartsToIso(m.dob),
      documents: {
        document_uuid: m.document_uuid || null,
        aadhar_number: m.aadhaar_number.trim() || null,
        pan_number: m.pan_number.trim().toUpperCase() || null,
        aadhar_front: m.aadhaar_front_uuid || null,
        aadhar_back: m.aadhaar_back_uuid || null,
        pan_card: m.pan_uuid || null,
      },
    }));

    setIsSavingStep1(true);
    try {
      const saveRes = await renewMutation.mutateAsync({
        step: "1",
        company_name: "GENERALI_CENTRAL",
        company_type: "GENERALI_CENTRAL",
        ...(policyUuid && !policyUuid.startsWith("MANUAL_")
          ? { policy_uuid: policyUuid }
          : {}),
        policy_number: trimmedNo,
        end_date: trimmedEnd,
        riskmanager_uuid: effectiveRmUuid,
        mobile_number: cleanMobile,
        contact_number: cleanMobile,
        ...(zoneDecision ? { opted_zone: zoneDecision } : {}),
        members: formattedMembers,
      });

      const layer1 = saveRes?.data ?? saveRes ?? {};
      const d = Array.isArray(layer1) ? layer1[0] || {} : layer1;
      const nextUuid = String(
        d?.policy_uuid || d?.uuid || policyUuid || ""
      ).trim();

      const parsedQuote = renewalQuoteData
        ? parseGcRenewalQuoteResponse(renewalQuoteData)
        : null;

      const nextData: GcRenewStandardData = {
        ...standardData,
        policy_uuid: nextUuid,
        old_policy_number: trimmedNo,
        end_date: trimmedEnd,
        mobile_number: cleanMobile,
        risk_manager_uuid: effectiveRmUuid,
        zone: detectedZone || standardData.zone,
        zone_decision: zoneDecision || standardData.zone_decision,
        basic_premium:
          Number(
            d?.basic_premium ??
              renewalQuoteData?.basic_premium ??
              parsedQuote?.netPremium ??
              standardData.basic_premium ??
              0
          ) || 0,
        gst:
          Number(
            d?.gst ??
              renewalQuoteData?.gst ??
              parsedQuote?.serviceTax ??
              standardData.gst ??
              0
          ) || 0,
        total_payable_premium:
          Number(
            d?.total_payable_premium ??
              d?.total_premium ??
              renewalQuoteData?.total_payable_premium ??
              renewalQuoteData?.total_premium ??
              parsedQuote?.grossPremium ??
              parsedQuote?.netPremium ??
              standardData.total_payable_premium ??
              0
          ) || 0,
        proposal_number: sanitizeNonUuidText(
          d?.proposal_number ||
            d?.proposal_id ||
            renewalQuoteData?.proposal_number ||
            parsedQuote?.applicationNo ||
            standardData.proposal_number
        ),
        raw: { ...(renewalQuoteData || {}), ...d },
      };

      onRenewSuccess({
        policyUuid: nextUuid,
        standardData: nextData,
        members,
        rmUuid: effectiveRmUuid,
        rawResponse: d,
      });

      toast.success("Renewal details saved. Proceeding to CKYC verification.");
    } catch (err: any) {
      toast.error(err?.message || "Failed to save Step 1 renewal details.");
    } finally {
      setIsSavingStep1(false);
    }
  };

  const parsedFetchedQuote = useMemo(
    () =>
      renewalQuoteData ? parseGcRenewalQuoteResponse(renewalQuoteData) : null,
    [renewalQuoteData]
  );

  return (
    <div className="space-y-4 sm:space-y-5">
      <BrandLoaderOverlay
        open={isSavingStep1}
        text="Saving Renewal & Preparing CKYC..."
        subtext="Please wait while we save your details and move to CKYC verification"
      />

      {/* 1. Policy Search & Fetch Card */}
      <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
        <CardHeader className="border-b border-[var(--border)] px-4 py-3.5 sm:px-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-[var(--text-primary)]">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FDF2F4] text-[#C83E4D] dark:bg-rose-950/40 dark:text-rose-300">
              <FileSearch className="h-4 w-4" />
            </span>
            Step 1 — Existing Policy Lookup &amp; Renewal Quote
          </CardTitle>
          {detectedZone && !zoneCheckStale && (
            <TagBadge tone={detectedZone === "Zone2" ? "warning" : "success"}>
              {detectedZone}
            </TagBadge>
          )}
        </CardHeader>

        <CardContent className="p-4 sm:p-6 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-start gap-2.5 sm:gap-3">
            <div className="w-full lg:w-[280px] shrink-0">
              <FormFieldLabel required>Existing Policy Number</FormFieldLabel>
              <Input
                value={oldPolicyNumber}
                onChange={(e) => handlePolicyNumberChange(e.target.value)}
                placeholder="Enter GC Policy Number"
                error={fieldErrors.oldPolicyNumber}
                className="h-9"
              />
              <FormFieldError message={fieldErrors.oldPolicyNumber} />
            </div>

            <div className="shrink-0 lg:pt-[22px]">
              <Button
                type="button"
                variant="outline"
                onClick={() => void handleSearchPolicy()}
                isLoading={findMutation.isPending}
                className="w-full lg:w-auto h-9 px-3.5 gap-1.5 border-[#C83E4D]/35 text-[#A32937] hover:bg-[#FDF2F4] dark:text-rose-300 dark:hover:bg-rose-950/30 whitespace-nowrap"
              >
                {!findMutation.isPending && <FileSearch className="h-4 w-4" />}
                Search Policy
              </Button>
            </div>

            {showEndDate && (
              <>
                <div className="w-full lg:w-[205px] shrink-0">
                  <FormFieldLabel required>Policy End Date</FormFieldLabel>
                  <GcDatePartsInput
                    idPrefix="std-renew-end-date"
                    value={endDateParts}
                    allowFutureYears
                    error={Boolean(fieldErrors.endDate)}
                    className="h-9"
                    onChange={(nextParts) => {
                      setEndDateParts(nextParts);
                      const nextIso =
                        nextParts.day.length === 2 &&
                          nextParts.month.length === 2 &&
                          nextParts.year.length === 4
                          ? formatDatePartsToIso(nextParts)
                          : "";
                      handleEndDateChange(nextIso);
                    }}
                  />
                  <FormFieldError message={fieldErrors.endDate} />
                </div>

                <div className="shrink-0 lg:pt-[22px]">
                  <Button
                    type="button"
                    variant="crimson"
                    onClick={() => void handleFetchRenewalDetails()}
                    isLoading={renewMutation.isPending}
                    className="w-full lg:w-auto h-9 px-3.5 gap-1.5 whitespace-nowrap"
                  >
                    {!renewMutation.isPending && (
                      <RefreshCw className="h-3.5 w-3.5" />
                    )}
                    Fetch Renewal
                  </Button>
                </div>
              </>
            )}
          </div>

          {zoneCheckStale && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50/80 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
              <span className="flex items-center gap-2 font-medium">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                Policy number or end date changed after zone check. Re-fetch renewal details before continuing.
              </span>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void handleFetchRenewalDetails()}
                className="h-7 text-xs border-amber-400"
              >
                Re-Fetch Now
              </Button>
            </div>
          )}

          {/* Zone 2 Upgrade / Keep Prompt */}
          {detectedZone === "Zone2" && !zoneCheckStale && (
            <div className="rounded-xl border border-amber-300 bg-amber-50/75 p-4 space-y-3 dark:border-amber-800/60 dark:bg-amber-950/25">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                    Zone 2 Detected — Explicit Zone Selection Required
                  </h4>
                  <p className="text-xs text-[var(--text-secondary)]">
                    This renewal policy currently maps to <strong>Zone 2</strong>. Choose whether to upgrade coverage to <strong>Zone 1</strong> or keep <strong>Zone 2</strong> before proceeding.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => void handleFetchRenewalDetails("Zone1")}
                  isLoading={renewMutation.isPending}
                  className="gap-1.5 bg-[#C83E4D] text-white hover:bg-[#A32937]"
                >
                  {!renewMutation.isPending && (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  Upgrade to Zone 1
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={zoneDecision === "Zone2" ? "teal" : "outline"}
                  onClick={() => {
                    setZoneDecision("Zone2");
                    toast.success("Keeping Zone 2 for this renewal.");
                  }}
                  className="gap-1.5"
                >
                  {zoneDecision === "Zone2" && (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  )}
                  Keep Zone 2
                </Button>
              </div>
            </div>
          )}

          {/* Renewal Quote Details Card */}
          {parsedFetchedQuote?.hasQuoteData && !zoneCheckStale && (
            <GcRenewalFetchQuoteCard
              quote={parsedFetchedQuote}
              zoneLabel={zoneDecision || detectedZone || "Zone1"}
              fallbackPolicyNumber={oldPolicyNumber}
              fallbackEndDate={endDate}
            />
          )}
        </CardContent>
      </Card>

      {/* 2. Proposer Contact & Risk Manager */}
      <Card className="border-[var(--border)] bg-[var(--surface)] shadow-xs">
        <CardHeader className="border-b border-[var(--border)] px-4 py-3.5 sm:px-6">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-[var(--text-primary)]">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FDF2F4] text-[#C83E4D] dark:bg-rose-950/40 dark:text-rose-300">
              <UserCheck className="h-4 w-4" />
            </span>
            Proposer Contact &amp; Risk Manager
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 sm:p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FormFieldLabel required>Proposer Mobile Number</FormFieldLabel>
              <MobileNumberInput
                maxLength={10}
                value={clientMobile}
                onChange={(e) => {
                  setClientMobile(e.target.value.replace(/\D/g, "").slice(0, 10));
                  setFieldErrors((prev) => ({ ...prev, clientMobile: "" }));
                }}
                placeholder="10-digit Mobile Number"
                error={fieldErrors.clientMobile}
              />
              <FormFieldError message={fieldErrors.clientMobile} />
            </div>

            <div>
              <FormFieldLabel required>Risk Manager</FormFieldLabel>
              <AppSelect
                options={rmOptions}
                value={rmUuid}
                onChange={(val) => {
                  setRmUuid(val);
                  setFieldErrors((prev) => ({ ...prev, rmUuid: "" }));
                }}
                placeholder="Select Risk Manager"
                searchPlaceholder="Search Risk Manager..."
                isLoading={rmQuery.isLoading}
                error={Boolean(fieldErrors.rmUuid)}
              />
              <FormFieldError message={fieldErrors.rmUuid} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 3. Mandatory Head / Self KYC Documents */}
      <Card className="border-[var(--border)] bg-[var(--surface)] shadow-xs">
        <CardHeader className="border-b border-[var(--border)] px-4 py-3.5 sm:px-6 flex flex-row items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-[var(--text-primary)]">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FDF2F4] text-[#C83E4D] dark:bg-rose-950/40 dark:text-rose-300">
              <ShieldCheck className="h-4 w-4" />
            </span>
            Head / Self Member KYC Documents
          </CardTitle>
          <span className="text-[11px] text-[var(--text-muted)]">
            Images only (JPG, PNG, WEBP)
          </span>
        </CardHeader>

        <CardContent className="p-4 sm:p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FormFieldLabel required={false}>
                Aadhaar Number (Optional)
              </FormFieldLabel>
              <Input
                inputMode="numeric"
                maxLength={12}
                value={headMember?.aadhaar_number || ""}
                onChange={(e) =>
                  updateHeadDocNumber(
                    "aadhaar_number",
                    sanitizeAadhaar(e.target.value)
                  )
                }
                onBlur={() => {
                  const val = headMember?.aadhaar_number || "";
                  if (!val.trim()) return;
                  const aErr = validateAadhaarField(val, {
                    required: false,
                    label: "Aadhaar Number",
                  });
                  if (aErr) {
                    setDocErrors((prev) => ({ ...prev, aadhaar_number: aErr }));
                  }
                }}
                placeholder="12-digit Aadhaar Number"
                error={docErrors.aadhaar_number}
                rightIcon={
                  headMember?.aadhaar_number &&
                  isValidAadhaar(headMember.aadhaar_number) ? (
                    <CheckCircle2 className="h-4 w-4 text-[var(--success)]" />
                  ) : null
                }
              />
              <FormFieldError message={docErrors.aadhaar_number} />
            </div>

            <div>
              <FormFieldLabel required={false}>
                PAN Number (Optional)
              </FormFieldLabel>
              <Input
                maxLength={10}
                value={headMember?.pan_number || ""}
                onChange={(e) => {
                  const nextPan = sanitizePan(e.target.value);
                  updateHeadDocNumber("pan_number", nextPan);
                  if (nextPan.length === 10 && !isValidPan(nextPan)) {
                    const pErr = validatePanField(nextPan, {
                      required: false,
                      label: "PAN Number",
                    });
                    if (pErr) {
                      setDocErrors((prev) => ({ ...prev, pan_number: pErr }));
                    }
                  }
                }}
                onBlur={() => {
                  const val = headMember?.pan_number || "";
                  if (!val.trim()) return;
                  const pErr = validatePanField(val, {
                    required: false,
                    label: "PAN Number",
                  });
                  if (pErr) {
                    setDocErrors((prev) => ({ ...prev, pan_number: pErr }));
                  }
                }}
                placeholder="ABCDE1234F"
                error={docErrors.pan_number}
                className="uppercase font-mono"
                rightIcon={
                  headMember?.pan_number && isValidPan(headMember.pan_number) ? (
                    <CheckCircle2 className="h-4 w-4 text-[var(--success)]" />
                  ) : null
                }
              />
              <FormFieldError message={docErrors.pan_number} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <GcFileUploadField
              label="Aadhaar Front Image"
              required
              accept={IMAGE_ACCEPT}
              placeholder="Upload Aadhaar Front"
              fileUrl={headMember?.aadhaar_front_url || ""}
              fileUuid={headMember?.aadhaar_front_uuid}
              isBusy={uploadingKey === "aadhar_front"}
              error={docErrors.aadhar_front}
              onSelectFile={(f) => {
                if (f) void handleUploadHeadDoc("aadhar_front", f);
              }}
              onRemoveFile={() => void handleDeleteHeadDoc("aadhar_front")}
              onPreview={(url, title) => setPreviewDoc({ url, title })}
            />

            <GcFileUploadField
              label="Aadhaar Back Image"
              required
              accept={IMAGE_ACCEPT}
              placeholder="Upload Aadhaar Back"
              fileUrl={headMember?.aadhaar_back_url || ""}
              fileUuid={headMember?.aadhaar_back_uuid}
              isBusy={uploadingKey === "aadhar_back"}
              error={docErrors.aadhar_back}
              onSelectFile={(f) => {
                if (f) void handleUploadHeadDoc("aadhar_back", f);
              }}
              onRemoveFile={() => void handleDeleteHeadDoc("aadhar_back")}
              onPreview={(url, title) => setPreviewDoc({ url, title })}
            />

            <GcFileUploadField
              label="PAN Card Image"
              required
              accept={IMAGE_ACCEPT}
              placeholder="Upload PAN Card"
              fileUrl={headMember?.pan_url || ""}
              fileUuid={headMember?.pan_uuid}
              isBusy={uploadingKey === "pan_file"}
              error={docErrors.pan_file}
              onSelectFile={(f) => {
                if (f) void handleUploadHeadDoc("pan_file", f);
              }}
              onRemoveFile={() => void handleDeleteHeadDoc("pan_file")}
              onPreview={(url, title) => setPreviewDoc({ url, title })}
            />
          </div>

          {/* Bottom Bar */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-4 border-t border-[var(--border)]">
            <Button
              type="button"
              variant="outline"
              onClick={onBack}
              className="gap-1.5"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Renewals
            </Button>

            <Button
              type="button"
              variant="crimson"
              disabled={renewMutation.isPending || Boolean(uploadingKey) || isSavingStep1}
              isLoading={isSavingStep1}
              onClick={() => void handleProceedStep1()}
              className={cn("gap-2 font-semibold")}
            >
              Save &amp; Proceed to CKYC
              {!isSavingStep1 && <ArrowRight className="h-4 w-4" />}
            </Button>
          </div>
        </CardContent>
      </Card>

      <GcFilePreviewDialog
        preview={previewDoc}
        onClose={() => setPreviewDoc(null)}
      />
    </div>
  );
}
