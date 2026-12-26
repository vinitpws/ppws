"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { BrandLoaderOverlay } from "@/components/ui/dual-ring-loader";
import { Breadcrumb } from "@/components/layout/breadcrumb";
import { TravelPolicyTypeSelector } from "@/components/quotation/travel/bajaj/TravelPolicyType";
import { TravelJourneySection } from "@/components/quotation/travel/bajaj/TravelJourneySection";
import { TravelTravellerSection } from "@/components/quotation/travel/bajaj/TravelTravellerSection";
import { TravelProposerSection } from "@/components/quotation/travel/bajaj/TravelProposerSection";
import {
  addDaysToTravelDate,
  calculateDurationInDays,
  formatDateToIso,
  getFirstTravelErrorMessage,
  getNormalizedToday,
  isUsaOrCanadaCountry,
  parseTravelDate,
  validateTravelForm,
  type TravelPlanLimits,
  type TravelValidationErrors,
} from "@/components/quotation/travel/bajaj/travelValidation";
import { useQuickQuotePaths } from "@/components/quotation/quick/quick-quote-paths";
import { useBajajPincode } from "@/queries/quotation/quick-quotation.queries";
import {
  buildBajajTravelQuotePayload,
  normalizeTravelPlanCategory,
  parseBajajTravelQuoteResponse,
  readTravelFormDraft,
  readTravelPreviewSession,
  reconstructFormDataFromPayload,
  saveTravelFormDraft,
  saveTravelPreviewSession,
  useCreateBajajTravelQuoteMutation,
} from "@/queries/quotation/travel-quotation.queries";
import { processPincodeWithSelection } from "@/utils/zone.utils";
import { useRegisterAutoFill } from "@/helpers/auto-fill.helper";
import type {
  TravelFormData,
  TravelJourneyData,
  TravelPlanDetailItem,
  TravelPolicyType,
  TravelProposerData,
  TravelTravellerData,
} from "@/types/travel-quotation";
import { ArrowLeft, Calculator, Plane } from "lucide-react";
import { toast } from "sonner";

function createDefaultTraveller(
  index: number,
  isHead = index === 0,
  idOverride?: string
): TravelTravellerData {
  return {
    id: idOverride ?? `traveller-${index + 1}`,
    isHead,
    title: "",
    firstName: "",
    middleName: "",
    lastName: "",
    gender: "",
    relation: index === 0 ? "SELF" : "",
    dateOfBirth: "",
    passportNumber: "",
    mobile: "",
  };
}

function createInitialTravelFormData(): TravelFormData {
  return {
    policyType: "INDIVIDUAL",
    journey: {
      planCategory: "NON ACE",
      planName: "Travel Companion",
      geographicalCover: "Worldwide",
      destinationCountry: [],
      countryName: "",
      startDate: "",
      endDate: "",
      numberOfDays: 7,
      sumInsured: "USD 100,000",
    },
    travellers: [createDefaultTraveller(0, true, "traveller-1")],
    proposer: {
      proposerType: "INDIVIDUAL",
      title: "",
      firstName: "",
      middleName: "",
      lastName: "",
      dateOfBirth: "",
      gender: "",
      relation: "SELF",
      mobile: "",
      pinCode: "",
      city: "",
      state: "",
    },
  };
}

const UPPERCASE_TRAVELLER_FIELDS = new Set<keyof TravelTravellerData>([
  "firstName",
  "middleName",
  "lastName",
  "passportNumber",
]);

const UPPERCASE_PROPOSER_FIELDS = new Set<keyof TravelProposerData>([
  "firstName",
  "middleName",
  "lastName",
]);

function inferGenderFromTitle(title: string): string {
  const t = title.trim().toLowerCase();
  if (t === "mr" || t === "master") return "MALE";
  if (t === "mrs" || t === "ms") return "FEMALE";
  return "";
}

function inferGenderFromRelation(relation: string): string {
  const r = relation.trim().toUpperCase();
  if (r === "FATHER" || r === "SON" || r === "BROTHER") return "MALE";
  if (r === "MOTHER" || r === "DAUGHTER" || r === "SISTER") return "FEMALE";
  return "";
}

/**
 * End-to-end Bajaj Travel Quotation form with cascading ACE / NON ACE plan selection,
 * live validation, error clearing, smooth scroll-to-first-error, and API submission.
 */
export function BajajTravelQuotation({
  isPublicMode = false,
  onBack,
  onClose,
}: {
  isPublicMode?: boolean;
  onBack?: () => void;
  onClose?: () => void;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isEditRestore = searchParams.get("edit") === "1";
  const paths = useQuickQuotePaths(isPublicMode);

  const policyTypeRef = useRef<HTMLDivElement>(null);
  const journeyRef = useRef<HTMLDivElement>(null);
  const travellersRef = useRef<HTMLDivElement>(null);
  const proposerRef = useRef<HTMLDivElement>(null);
  const didRestoreRef = useRef(false);
  const travellerSeqRef = useRef(2);

  const [formData, setFormData] = useState<TravelFormData>(() =>
    createInitialTravelFormData()
  );
  const [planLimits, setPlanLimits] = useState<TravelPlanLimits | undefined>(
    undefined
  );
  const [currentPlanDetail, setCurrentPlanDetail] =
    useState<TravelPlanDetailItem | null>(null);
  const [errors, setErrors] = useState<TravelValidationErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handlePlanLimitsChange = useCallback(
    (limits: TravelPlanLimits | undefined) => {
      setPlanLimits(limits);
    },
    []
  );

  const handlePlanDetailChange = useCallback(
    (detail: TravelPlanDetailItem | null) => {
      setCurrentPlanDetail(detail);
    },
    []
  );

  // Restore saved draft (?edit=1) or populate client default dates post-mount to prevent SSR hydration mismatch
  useEffect(() => {
    if (didRestoreRef.current) return;
    didRestoreRef.current = true;

    if (isEditRestore) {
      const draft = readTravelFormDraft();
      const preview = readTravelPreviewSession();
      const reconstructed =
        draft?.formData ||
        reconstructFormDataFromPayload(
          preview?.originalPayload,
          preview?.quoteData,
          preview?.formData
        ) ||
        preview?.formData;

      if (reconstructed) {
        const normalizedCategory = normalizeTravelPlanCategory(
          reconstructed.journey?.planCategory
        );
        travellerSeqRef.current = (reconstructed.travellers?.length || 1) + 1;
        setFormData({
          ...reconstructed,
          journey: {
            ...reconstructed.journey,
            planCategory: normalizedCategory || "NON ACE",
            countryName:
              reconstructed.journey.countryName ||
              reconstructed.journey.destinationCountry?.[0] ||
              "",
          },
        });
        return;
      }
    }

    const todayIso = formatDateToIso(getNormalizedToday());
    const defaultEndIso = addDaysToTravelDate(todayIso, 6);
    setFormData((prev) => ({
      ...prev,
      journey: {
        ...prev.journey,
        startDate: prev.journey.startDate || todayIso,
        endDate: prev.journey.endDate || defaultEndIso,
      },
    }));
  }, [isEditRestore]);

  // Pincode lookup for proposer city/state enrichment
  const {
    data: pincodeData,
    isFetching: isLoadingPincode,
    isError: isPincodeError,
  } = useBajajPincode(formData.proposer.pinCode);

  useEffect(() => {
    const pin = formData.proposer.pinCode.replace(/\D/g, "");
    if (pin.length !== 6) return;
    if (isPincodeError || !pincodeData) return;

    const parsed = processPincodeWithSelection(pincodeData, 0);
    if (!parsed) return;

    setFormData((prev) => {
      if (
        prev.proposer.city === parsed.city &&
        prev.proposer.state === parsed.state
      ) {
        return prev;
      }
      return {
        ...prev,
        proposer: {
          ...prev.proposer,
          city: parsed.city,
          state: parsed.state,
        },
      };
    });
  }, [formData.proposer.pinCode, pincodeData, isPincodeError]);

  const submitMutation = useCreateBajajTravelQuoteMutation();

  // Auto-fill registration for local development testing
  useRegisterAutoFill({
    id: "bajaj-travel-quotation",
    label: "Auto Fill Bajaj Travel",
    onFill: () => {
      const startIso = formatDateToIso(getNormalizedToday());
      const endIso = addDaysToTravelDate(startIso, 9);
      const isFamily = formData.policyType === "FAMILY_FLOATER";

      const primary: TravelTravellerData = {
        ...createDefaultTraveller(0, true, "traveller-1"),
        title: "Mr",
        firstName: "RAJESH",
        middleName: "KUMAR",
        lastName: "SHARMA",
        gender: "MALE",
        relation: "SELF",
        dateOfBirth: "15-05-1990",
        passportNumber: "P1234567",
        mobile: "9876543210",
      };

      const spouse: TravelTravellerData = {
        ...createDefaultTraveller(1, false, "traveller-2"),
        title: "Mrs",
        firstName: "PRIYA",
        middleName: "",
        lastName: "SHARMA",
        gender: "FEMALE",
        relation: "SPOUSE",
        dateOfBirth: "20-08-1993",
        passportNumber: "P7654321",
        mobile: "9876543211",
      };

      setFormData((prev) => ({
        ...prev,
        journey: {
          ...prev.journey,
          planCategory: prev.journey.planCategory || "NON ACE",
          planName: prev.journey.planName || "Travel Companion",
          geographicalCover: prev.journey.geographicalCover || "Worldwide",
          destinationCountry: ["United Kingdom", "France"],
          countryName: "United Kingdom",
          startDate: startIso,
          endDate: endIso,
          numberOfDays: 10,
          sumInsured: "USD 100,000",
        },
        travellers: isFamily ? [primary, spouse] : [primary],
        proposer: {
          ...prev.proposer,
          proposerType: "INDIVIDUAL",
          title: "Mr",
          firstName: "RAJESH",
          middleName: "KUMAR",
          lastName: "SHARMA",
          dateOfBirth: "15-05-1990",
          gender: "MALE",
          relation: "SELF",
          mobile: "9876543210",
          pinCode: "380015",
        },
      }));
      setErrors({});
      toast.success("Sample Bajaj Travel details filled.");
    },
  });

  const handlePolicyTypeChange = (newType: TravelPolicyType) => {
    setFormData((prev) => ({
      ...prev,
      policyType: newType,
      travellers:
        newType === "INDIVIDUAL"
          ? [
            {
              ...(prev.travellers[0] ?? createDefaultTraveller(0, true)),
              isHead: true,
            },
          ]
          : prev.travellers,
    }));

    setErrors((prev) => {
      const next = { ...prev };
      delete next.policyType;
      delete next.travellersCount;
      return next;
    });
  };

  const handleJourneyChange = (field: keyof TravelJourneyData, value: any) => {
    let computedJourney: TravelJourneyData | null = null;

    setFormData((prev) => {
      const nextJourney: TravelJourneyData = {
        ...prev.journey,
        [field]:
          field === "planCategory"
            ? normalizeTravelPlanCategory(String(value))
            : value,
      };

      // Cascading reset: changing Plan Category clears Plan Name and Geographical Cover
      if (field === "planCategory") {
        nextJourney.planName = "";
        nextJourney.geographicalCover = "";
      }

      // Sync countryName to primary selected destinationCountry[0]
      if (field === "destinationCountry" && Array.isArray(value)) {
        nextJourney.countryName = value[0] || "";
      }

      // Date / Number of Days inclusive sync
      if (field === "startDate") {
        const nextStart = String(value || "").trim();
        const currentEnd = nextJourney.endDate;
        const parsedStart = parseTravelDate(nextStart);
        const parsedEnd = parseTravelDate(currentEnd);

        if (
          parsedStart &&
          parsedEnd &&
          parsedEnd.getTime() >= parsedStart.getTime()
        ) {
          nextJourney.numberOfDays = calculateDurationInDays(
            nextStart,
            currentEnd
          );
        } else if (parsedStart) {
          const daysNum = Number(nextJourney.numberOfDays);
          if (Number.isInteger(daysNum) && daysNum >= 1) {
            nextJourney.endDate = addDaysToTravelDate(nextStart, daysNum - 1);
          }
        }
      } else if (field === "endDate") {
        const nextEnd = String(value || "").trim();
        const parsedStart = parseTravelDate(nextJourney.startDate);
        const parsedEnd = parseTravelDate(nextEnd);
        if (
          parsedStart &&
          parsedEnd &&
          parsedEnd.getTime() >= parsedStart.getTime()
        ) {
          nextJourney.numberOfDays = calculateDurationInDays(
            nextJourney.startDate,
            nextEnd
          );
        }
      } else if (field === "numberOfDays") {
        const daysNum = Number(value);
        if (
          Number.isInteger(daysNum) &&
          daysNum >= 1 &&
          parseTravelDate(nextJourney.startDate)
        ) {
          nextJourney.endDate = addDaysToTravelDate(
            nextJourney.startDate,
            daysNum - 1
          );
        }
      }

      computedJourney = nextJourney;
      return {
        ...prev,
        journey: nextJourney,
      };
    });

    setErrors((prev) => {
      const next = { ...prev };
      const j = computedJourney;

      if (field === "startDate" || field === "endDate") {
        delete next.numberOfDays;
        const today = getNormalizedToday();
        const pStart = j?.startDate ? parseTravelDate(j.startDate) : null;
        const pEnd = j?.endDate ? parseTravelDate(j.endDate) : null;

        if (!j?.startDate?.trim()) {
          delete next.startDate;
        } else if (!pStart) {
          next.startDate = "Enter a valid travel start date";
        } else if (pStart.getTime() < today.getTime()) {
          next.startDate = "Travel start date cannot be in the past";
        } else {
          delete next.startDate;
        }

        if (!j?.endDate?.trim()) {
          delete next.endDate;
        } else if (!pEnd) {
          next.endDate = "Enter a valid travel end date";
        } else if (pStart && pEnd.getTime() < pStart.getTime()) {
          next.endDate = "Travel end date cannot be before start date";
        } else if (!pStart && pEnd.getTime() < today.getTime()) {
          next.endDate = "Travel end date cannot be in the past";
        } else {
          delete next.endDate;
        }
      } else if (
        field === "destinationCountry" ||
        field === "countryName" ||
        field === "geographicalCover"
      ) {
        delete next.destinationCountry;
        delete next.countryName;
        if (field === "geographicalCover") {
          delete next.geographicalCover;
        }
        const geoLower = (j?.geographicalCover ?? "").trim().toLowerCase();
        const countries = Array.isArray(j?.destinationCountry)
          ? j.destinationCountry
          : [];
        if (
          geoLower.includes("excluding usa and canada") &&
          countries.some(isUsaOrCanadaCountry)
        ) {
          next.destinationCountry =
            "Selected geographical cover excludes USA and Canada";
        }
      } else if (field === "planCategory") {
        delete next.planCategory;
        delete next.planName;
        delete next.geographicalCover;
        delete next.numberOfDays;
      } else {
        delete next[field as keyof TravelValidationErrors];
      }

      return next;
    });
  };

  const handleUpdateTraveller = (
    index: number,
    field: keyof TravelTravellerData,
    value: any
  ) => {
    const normalizedVal =
      UPPERCASE_TRAVELLER_FIELDS.has(field) && typeof value === "string"
        ? value.toUpperCase()
        : value;

    const targetTraveller = formData.travellers[index];
    const travellerKey = targetTraveller?.id || String(index);

    setFormData((prev) => ({
      ...prev,
      travellers: prev.travellers.map((t, i) => {
        if (field === "isHead" && normalizedVal === true) {
          return { ...t, isHead: i === index };
        }
        if (i !== index) return t;

        const updated: TravelTravellerData = {
          ...t,
          [field]: normalizedVal,
        };

        if (field === "title" && !updated.gender) {
          const inferred = inferGenderFromTitle(String(normalizedVal || ""));
          if (inferred) updated.gender = inferred;
        }
        if (field === "relation" && !updated.gender) {
          const inferred = inferGenderFromRelation(String(normalizedVal || ""));
          if (inferred) updated.gender = inferred;
        }

        return updated;
      }),
    }));

    setErrors((prev) => {
      const next = { ...prev };
      if (field === "isHead") {
        delete next.travellersCount;
      }

      if (next.travellers && next.travellers[travellerKey]) {
        const updatedTravellerErrs = { ...next.travellers[travellerKey] };
        delete updatedTravellerErrs[field];

        if (field === "title" || field === "relation") {
          delete updatedTravellerErrs.gender;
        }
        if (field === "relation") {
          delete updatedTravellerErrs.dateOfBirth;
        }

        const nextTravellersMap = { ...next.travellers };
        if (Object.keys(updatedTravellerErrs).length === 0) {
          delete nextTravellersMap[travellerKey];
        } else {
          nextTravellersMap[travellerKey] = updatedTravellerErrs;
        }

        if (Object.keys(nextTravellersMap).length === 0) {
          delete next.travellers;
        } else {
          next.travellers = nextTravellersMap;
        }
      }

      return next;
    });
  };

  const handleAddTraveller = () => {
    const nextId = `traveller-${travellerSeqRef.current++}`;
    setFormData((prev) => ({
      ...prev,
      travellers: [
        ...prev.travellers,
        createDefaultTraveller(
          prev.travellers.length,
          prev.travellers.length === 0,
          nextId
        ),
      ],
    }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next.travellersCount;
      return next;
    });
  };

  const handleRemoveTraveller = (index: number) => {
    if (formData.travellers.length <= 1) return;
    const removed = formData.travellers[index];
    const removedKey = removed?.id || String(index);

    setFormData((prev) => {
      const remaining = prev.travellers.filter((_, i) => i !== index);
      if (remaining.length > 0 && !remaining.some((t) => t.isHead)) {
        remaining[0] = { ...remaining[0], isHead: true };
      }
      return {
        ...prev,
        travellers: remaining,
      };
    });

    setErrors((prev) => {
      const next = { ...prev };
      delete next.travellersCount;
      if (next.travellers) {
        const nextTravellersMap = { ...next.travellers };
        delete nextTravellersMap[removedKey];
        if (Object.keys(nextTravellersMap).length === 0) {
          delete next.travellers;
        } else {
          next.travellers = nextTravellersMap;
        }
      }
      return next;
    });
  };

  const handleProposerChange = (field: keyof TravelProposerData, value: any) => {
    let normalizedVal = value;
    if (UPPERCASE_PROPOSER_FIELDS.has(field) && typeof value === "string") {
      normalizedVal = value.toUpperCase();
    } else if (field === "pinCode" && typeof value === "string") {
      normalizedVal = value.replace(/\D/g, "").slice(0, 6);
    } else if (field === "mobile" && typeof value === "string") {
      normalizedVal = value.replace(/\D/g, "").slice(0, 10);
    }

    setFormData((prev) => {
      const nextProposer: TravelProposerData = {
        ...prev.proposer,
        [field]: normalizedVal,
        ...(field === "pinCode" && String(normalizedVal).length < 6
          ? { city: "", state: "" }
          : {}),
      };

      if (field === "title" && !nextProposer.gender) {
        const inferred = inferGenderFromTitle(String(normalizedVal || ""));
        if (inferred) nextProposer.gender = inferred;
      }

      return {
        ...prev,
        proposer: nextProposer,
      };
    });

    setErrors((prev) => {
      if (!prev.proposer) return prev;
      const nextProposerErrs = { ...prev.proposer };
      delete nextProposerErrs[field];
      if (field === "title") {
        delete nextProposerErrs.gender;
      }

      const next = { ...prev };
      if (Object.keys(nextProposerErrs).length === 0) {
        delete next.proposer;
      } else {
        next.proposer = nextProposerErrs;
      }
      return next;
    });
  };

  const handleCopyFromPrimary = () => {
    const primary = formData.travellers[0];
    if (!primary) return;

    setFormData((prev) => ({
      ...prev,
      proposer: {
        ...prev.proposer,
        title: primary.title,
        firstName: primary.firstName,
        middleName: primary.middleName,
        lastName: primary.lastName,
        dateOfBirth: primary.dateOfBirth,
        gender: primary.gender,
        relation: "SELF",
        mobile: primary.mobile,
      },
    }));

    setErrors((prev) => {
      if (!prev.proposer) return prev;
      const nextProposerErrs = { ...prev.proposer };
      const copiedKeys = [
        "title",
        "firstName",
        "middleName",
        "lastName",
        "dateOfBirth",
        "gender",
        "relation",
        "mobile",
      ];
      copiedKeys.forEach((k) => delete nextProposerErrs[k]);

      const next = { ...prev };
      if (Object.keys(nextProposerErrs).length === 0) {
        delete next.proposer;
      } else {
        next.proposer = nextProposerErrs;
      }
      return next;
    });

    toast.success("Copied details from Traveller #1 to Proposer.");
  };

  const scrollToFirstError = (validationErrors: TravelValidationErrors) => {
    let targetEl: HTMLDivElement | null = null;

    if (validationErrors.policyType) {
      targetEl = policyTypeRef.current;
    } else if (
      validationErrors.planCategory ||
      validationErrors.planName ||
      validationErrors.geographicalCover ||
      validationErrors.destinationCountry ||
      validationErrors.countryName ||
      validationErrors.startDate ||
      validationErrors.numberOfDays ||
      validationErrors.endDate
    ) {
      targetEl = journeyRef.current;
    } else if (
      validationErrors.travellersCount ||
      (validationErrors.travellers &&
        Object.keys(validationErrors.travellers).length > 0)
    ) {
      targetEl = travellersRef.current;
    } else if (
      validationErrors.proposer &&
      Object.keys(validationErrors.proposer).length > 0
    ) {
      targetEl = proposerRef.current;
    }

    targetEl?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const handleNavigateBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    if (onClose) {
      onClose();
      return;
    }
    router.push(paths.companySelect);
  };

  const handleGetQuote = async (e: React.FormEvent) => {
    e.preventDefault();

    const validationErrors = validateTravelForm(formData, planLimits);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      scrollToFirstError(validationErrors);
      toast.error(
        getFirstTravelErrorMessage(validationErrors) ||
        "Please fill in all mandatory marked fields (*)"
      );
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    const payload = buildBajajTravelQuotePayload(formData, currentPlanDetail);
    saveTravelFormDraft({ formData, planLimits, originalPayload: payload });

    try {
      const res = await submitMutation.mutateAsync(payload);
      const preview = parseBajajTravelQuoteResponse(res, formData, payload);
      saveTravelPreviewSession({
        formData,
        preview,
        quoteData: preview.quoteData,
        originalPayload: payload,
        planLimits,
      });
      toast.success("Bajaj Travel quotation generated successfully.");
      router.push(paths.bajajTravelPreview);
    } catch (err: any) {
      toast.error(
        err?.message || "Unable to generate Bajaj Travel quotation."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col min-h-full">
      <BrandLoaderOverlay
        open={isSubmitting}
        text="Calculating Bajaj Travel quotation..."
      />

      {/* Bajaj Travel Brand Header matching GC Quick Quote */}
      <div className="px-3 pt-3 sm:px-4 sm:pt-4 2xl:px-6 2xl:pt-5 space-y-2.5 sm:space-y-3">
        <div className="flex items-center justify-between gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleNavigateBack}
            className="h-8 sm:h-9 px-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold text-[var(--text-primary)] shadow-2xs hover:bg-[var(--surface-muted)] gap-1.5"
          >
            <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span>Back</span>
          </Button>

          <Breadcrumb
            homeHref={paths.isPublic ? paths.quotationHome : "/dashboard"}
            items={
              paths.isPublic
                ? [
                    { label: "Quick Quotation", href: paths.companySelect },
                    { label: "Bajaj", href: paths.companySelect },
                    { label: "Travel" },
                  ]
                : [
                    { label: "Dashboard", href: "/dashboard" },
                    { label: "Quote", href: "/admin/quotations" },
                    { label: "Quick Quotation", href: paths.companySelect },
                    { label: "Bajaj", href: paths.companySelect },
                    { label: "Travel" },
                  ]
            }
          />
        </div>

        <section className="rounded-2xl bg-[#205F99] px-4 py-3.5 sm:px-5 sm:py-4 2xl:px-6 2xl:py-5 text-white shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-base sm:text-lg 2xl:text-xl font-bold tracking-tight">
              {isEditRestore
                ? "Edit Travel Quotation"
                : "Create Travel Quotation"}
            </h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              <Plane className="h-3 w-3" />
              BAJAJ TRAVEL
            </span>
            {isEditRestore && (
              <span className="rounded-full bg-[#FACC15] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#173F5F]">
                EDIT MODE
              </span>
            )}
          </div>
          <p className="mt-1 text-[11.5px] sm:text-xs text-white/90">
            Configure overseas or regional travel policy type, journey dates, passport-verified travellers, and proposer details.
          </p>
        </section>
      </div>

      <form
        onSubmit={handleGetQuote}
        noValidate
        className="w-full p-3 sm:p-4 2xl:p-6 space-y-4 sm:space-y-5"
      >
        <div ref={policyTypeRef}>
          <TravelPolicyTypeSelector
            value={formData.policyType}
            onChange={handlePolicyTypeChange}
            error={errors.policyType}
          />
        </div>

        <div ref={journeyRef}>
          <TravelJourneySection
            journey={formData.journey}
            errors={errors}
            onChange={handleJourneyChange}
            onPlanLimitsChange={handlePlanLimitsChange}
            onPlanDetailChange={handlePlanDetailChange}
          />
        </div>

        <div ref={travellersRef}>
          <TravelTravellerSection
            policyType={formData.policyType}
            travellers={formData.travellers}
            errors={errors.travellers}
            countError={errors.travellersCount}
            planLimits={planLimits}
            onUpdate={handleUpdateTraveller}
            onAdd={handleAddTraveller}
            onRemove={handleRemoveTraveller}
          />
        </div>

        <div ref={proposerRef}>
          <TravelProposerSection
            proposer={formData.proposer}
            errors={errors.proposer}
            isLoadingPincode={isLoadingPincode}
            onChange={handleProposerChange}
            onCopyFromPrimary={handleCopyFromPrimary}
          />
        </div>

        {/* Submit Action Bar */}
        <div className="flex flex-row items-center justify-end gap-2.5 sm:gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 sm:px-5 sm:py-3.5 shadow-2xs">
          <Button
            type="button"
            variant="secondary"
            onClick={handleNavigateBack}
            className="flex-1 sm:flex-none sm:min-w-[120px]"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="blue"
            isLoading={isSubmitting}
            className="flex-1 sm:flex-none gap-2 font-semibold px-4 sm:px-6"
          >
            <Calculator className="h-4 w-4 shrink-0" />
            <span>Get Travel Quote</span>
          </Button>
        </div>
      </form>
    </div>
  );
}
