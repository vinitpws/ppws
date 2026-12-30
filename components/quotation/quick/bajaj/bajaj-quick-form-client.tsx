"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { type AppSelectOption } from "@/components/ui/app-select";
import { BrandLoaderOverlay } from "@/components/ui/dual-ring-loader";
import {
  FormFieldError,
  FormFieldLabel,
  FormSectionCard,
} from "@/components/ui/form-primitives";
import { Breadcrumb } from "@/components/layout/breadcrumb";
import {
  BAJAJ_AGE_RESTRICTED_RIDER_MAX_AGE,
  BAJAJ_MAX_MEMBERS,
  BajajQuickValidation,
  buildQuickQuotationPayload,
  computeDefaultPolicyDates,
  createEmptyBajajMember,
  isLockedDefaultBajajRider,
  normalizeBajajRelation,
  resolveSelfCoveredFlag,
  syncBajajAddonFlags,
} from "@/components/quotation/quick/bajaj/bajaj-quick-validation";
import {
  applyFamilyTypeChange,
  applyMemberChange,
  applyProductChange,
  applySelfCoveredToggle,
  applySubProductChange,
} from "@/components/quotation/quick/bajaj/bajaj-quick-handlers";
import { isHiddenBajajUiRider } from "@/utils/external-medical-aid";
import {
  extractPostOffices,
  processPincodeWithSelection,
} from "@/utils/zone.utils";
import { BajajQuickPolicyDetailsSection } from "@/components/quotation/quick/bajaj/bajaj-quick-policy-section";
import { BajajQuickMemberSection } from "@/components/quotation/quick/bajaj/bajaj-quick-member-section";
import { useQuickQuotePaths } from "@/components/quotation/quick/quick-quote-paths";
import {
  parseBajajQuickQuoteResponse,
  readBajajFormDraft,
  readBajajPreviewSession,
  saveBajajFormDraft,
  saveBajajPreviewSession,
  useBajajPincode,
  useBajajRiders,
  useCreateQuickQuotationMutation,
  useQuotationCategoriesQuery,
  useQuotationCompaniesQuery,
  useQuotationProductQuery,
  useQuotationSubProductQuery,
  useQuotationSumInsuredQuery,
} from "@/queries/quotation/quick-quotation.queries";
import { cn } from "@/lib/utils";
import {
  getBajajQuickAutoFillValues,
  pickFirstOptionValue,
  pickPreferredSumInsured,
  useRegisterAutoFill,
} from "@/helpers/auto-fill.helper";
import {
  mapLookupToQuickForm,
  matchOptionUuidByName,
  matchSumInsuredOption,
  type LookupPendingResolution,
} from "@/helpers/quotationLookup";
import { QuotationLookupBar } from "@/components/quotation/QuotationLookupBar";
import { useAuth } from "@/hooks/use-auth";
import type {
  BajajFamilyType,
  BajajQuickFormValues,
  BajajQuickMemberForm,
  BajajRiderOption,
} from "@/types/quick-quotation";
import type { QuotationItem } from "@/types/quotation";
import {
  ArrowLeft,
  Briefcase,
  Calculator,
  ShieldCheck,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import { toast } from "sonner";

function createInitialBajajValues(): BajajQuickFormValues {
  const defaultDates = computeDefaultPolicyDates(1);
  return {
    company_uuid: "",
    company_logo: "",
    category_uuid: "",
    business_type: "NEW BUSINESS",
    family_type: "FAMILY",
    product_uuid: "",
    sub_product_uuid: "",
    pincode: "",
    city: "",
    state: "",
    zone: "",
    duration: "1",
    policy_period: "1200",
    selfcoveredflag: "Y",
    sum_insured: "",
    payment_frequency: "FULL",
    policy_start_date: defaultDates.policy_start_date,
    policy_end_date: defaultDates.policy_end_date,
    ped_waiting_period: "36",
    pre_hospitalization_expense: "60",
    post_hospitalization_expense: "90",
    specific_disease_waiting_period: "12",
    voluntary_co_pay: "",
    deductible: "",
    super_cumulative_bonus: "",
    cumulative_bonus_options: "Not Applicable",
    procedure_wise_sub_limit: "No",
    double_sum_insured_benefit: "No",
    consumable: "No",
    addon23: "N",
    addon24: "N",
    addon25: "N",
    include_names: false,
    members: [createEmptyBajajMember(0)],
    selected_riders: [],
    rider_flags: {},
    rider_amounts: {},
  };
}

export function BajajQuickQuotationFormClient({
  isPublicMode = false,
  onClose,
  onBack,
}: {
  isPublicMode?: boolean;
  onClose?: () => void;
  onBack?: () => void;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isEditRestore = searchParams.get("edit") === "1";
  const paths = useQuickQuotePaths(isPublicMode);
  const { isAuthenticated } = useAuth();
  const showLookupBar = !isPublicMode || isAuthenticated;

  const [values, setValues] = useState<BajajQuickFormValues>(
    createInitialBajajValues
  );
  const [selectedPostOfficeIdx, setSelectedPostOfficeIdx] = useState<number>(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [autoFillPending, setAutoFillPending] = useState(false);
  const [lookupPendingTick, setLookupPendingTick] = useState(0);
  const pendingLookupRef = useRef<LookupPendingResolution | null>(null);
  const previousPayloadRef = useRef<Record<string, any> | null>(null);
  const didRestoreRef = useRef(false);

  // Restore saved form data without DB API call when editing from Preview
  useEffect(() => {
    if (didRestoreRef.current) return;
    didRestoreRef.current = true;

    const draft = readBajajFormDraft();
    const preview = readBajajPreviewSession();
    if (isEditRestore && (draft?.formData || preview?.formData)) {
      const restored = draft?.formData || preview?.formData;
      if (restored) {
        setValues({
          ...restored,
          business_type:
            restored.business_type === "PORTABILITY"
              ? "PORTABILITY"
              : "NEW BUSINESS",
          members: (restored.members || []).map((m) => ({
            ...m,
            relation: normalizeBajajRelation(m.relation),
          })),
        });
        previousPayloadRef.current =
          draft?.originalPayload || preview?.originalPayload || null;
      }
    }
  }, [isEditRestore]);

  const companiesQuery = useQuotationCompaniesQuery();
  const categoriesQuery = useQuotationCategoriesQuery();

  const requestedCategory = (searchParams.get("category") || "HEALTH").toUpperCase();

  const bajajCompany = useMemo(
    () => (companiesQuery.data ?? []).find((c) => c.isBajaj) || null,
    [companiesQuery.data]
  );

  const selectedCategory = useMemo(
    () =>
      (categoriesQuery.data ?? []).find((c) =>
        c.product_category_name.toUpperCase().includes(requestedCategory)
      ) ||
      (categoriesQuery.data ?? []).find((c) =>
        c.product_category_name.toUpperCase().includes("HEALTH")
      ) ||
      (categoriesQuery.data ?? [])[0] ||
      null,
    [categoriesQuery.data, requestedCategory]
  );

  useEffect(() => {
    if (!bajajCompany && !selectedCategory) return;
    setValues((prev) => ({
      ...prev,
      company_uuid: prev.company_uuid || bajajCompany?.uuid || "",
      company_logo: prev.company_logo || bajajCompany?.company_logo || "",
      category_uuid: prev.category_uuid || selectedCategory?.uuid || "",
    }));
  }, [bajajCompany, selectedCategory]);

  const activeCompanyUuid = values.company_uuid || bajajCompany?.uuid || "";
  const activeCategoryUuid = values.category_uuid || selectedCategory?.uuid || "";

  const productsQuery = useQuotationProductQuery(
    activeCategoryUuid,
    activeCompanyUuid
  );
  const subProductsQuery = useQuotationSubProductQuery(values.product_uuid);
  const sumInsuredQuery = useQuotationSumInsuredQuery(values.sub_product_uuid);
  const {
    data: pincodeData,
    isFetching: isLoadingPincode,
    isError: isPincodeError,
  } = useBajajPincode(values.pincode);
  const ridersQuery = useBajajRiders(values.sub_product_uuid);
  const submitMutation = useCreateQuickQuotationMutation();

  const postOffices = useMemo(
    () => (values.pincode.length === 6 ? extractPostOffices(pincodeData) : []),
    [pincodeData, values.pincode.length]
  );

  const handlePincodeChange = (rawValue: string) => {
    const pin = rawValue.replace(/\D/g, "").slice(0, 6);
    setSelectedPostOfficeIdx(0);
    setValues((prev) => ({
      ...prev,
      pincode: pin,
      ...(pin.length < 6 ? { city: "", state: "", zone: "" } : {}),
    }));
    clearError("pincode");
  };

  // Auto-fill city, state, and zone when pincode API responds
  useEffect(() => {
    if (values.pincode.length !== 6) return;

    if (isPincodeError) {
      setValues((prev) => ({ ...prev, city: "", state: "", zone: "" }));
      setErrors((prev) => ({
        ...prev,
        pincode: "Unable to lookup pincode",
      }));
      return;
    }

    if (!pincodeData) return;

    const parsed = processPincodeWithSelection(
      pincodeData,
      selectedPostOfficeIdx
    );
    if (!parsed) {
      setValues((prev) => ({ ...prev, city: "", state: "", zone: "" }));
      setErrors((prev) => ({
        ...prev,
        pincode: "Invalid or unsupported pincode",
      }));
      return;
    }

    setValues((prev) => ({
      ...prev,
      city: parsed.city,
      state: parsed.state,
      zone: parsed.zone,
    }));

    setErrors((prev) => {
      if (!prev.pincode && !prev.city && !prev.state && !prev.zone) {
        return prev;
      }
      const next = { ...prev };
      delete next.pincode;
      delete next.city;
      delete next.state;
      delete next.zone;
      return next;
    });
  }, [pincodeData, selectedPostOfficeIdx, values.pincode, isPincodeError]);

  // Auto-select & lock the 5 default included Bajaj riders whenever riders load
  useEffect(() => {
    const loadedRiders = ridersQuery.data ?? [];
    if (loadedRiders.length === 0) return;

    const defaultLockedIds = loadedRiders
      .filter((r) => isLockedDefaultBajajRider(r))
      .map((r) => r.uuid);
    if (defaultLockedIds.length === 0) return;

    setValues((prev) => {
      const mergedSelected = Array.from(
        new Set([...prev.selected_riders, ...defaultLockedIds])
      );
      const synced = syncBajajAddonFlags(
        mergedSelected,
        loadedRiders,
        prev.rider_flags
      );
      const nextAmounts = {
        ...(prev.rider_amounts || {}),
        addon25: prev.rider_amounts?.addon25 || "1000000",
      };

      const changed =
        mergedSelected.length !== prev.selected_riders.length ||
        prev.addon24 !== synced.addon24 ||
        prev.addon25 !== synced.addon25 ||
        !prev.rider_amounts?.addon25;
      if (!changed) return prev;

      return {
        ...prev,
        selected_riders: mergedSelected,
        rider_flags: synced.rider_flags,
        addon23: synced.addon23,
        addon24: synced.addon24,
        addon25: synced.addon25,
        rider_amounts: nextAmounts,
      };
    });
  }, [ridersQuery.data]);

  const productOptions: AppSelectOption[] = useMemo(() => {
    const all = productsQuery.data ?? [];
    const wantIndividual = values.family_type === "INDIVIDUAL";

    const filtered = all.filter((p) => {
      const upper = p.product_name.toUpperCase();
      if (wantIndividual) {
        return !upper.includes("FLOATER");
      }
      return !upper.includes("INDIVIDUAL ONLY");
    });

    const list = filtered.length > 0 ? filtered : all;
    return list.map((p) => ({
      label: p.product_name,
      value: p.uuid,
    }));
  }, [productsQuery.data, values.family_type]);

  const subProductOptions: AppSelectOption[] = useMemo(
    () =>
      (subProductsQuery.data ?? []).map((s) => ({
        label: s.sub_product_name,
        value: s.uuid,
      })),
    [subProductsQuery.data]
  );

  const selectedSubProductName = useMemo(
    () =>
      (subProductsQuery.data ?? []).find(
        (s) => s.uuid === values.sub_product_uuid
      )?.sub_product_name || "",
    [subProductsQuery.data, values.sub_product_uuid]
  );

  const sumInsuredOptions: AppSelectOption[] = useMemo(
    () =>
      (sumInsuredQuery.data ?? []).map((si) => ({
        label: si.label,
        value: si.value,
      })),
    [sumInsuredQuery.data]
  );

  useRegisterAutoFill({
    id: "quick-quotation-bajaj",
    label: "Bajaj Quick Quote",
    onFill: () => {
      setSelectedPostOfficeIdx(0);
      setValues((prev) =>
        getBajajQuickAutoFillValues({
          current: prev,
          productOptions,
          subProductOptions,
          sumInsuredOptions,
        })
      );
      setErrors({});
      setAutoFillPending(true);
      toast.success("Bajaj quick quotation auto-filled.");
    },
  });

  useEffect(() => {
    if (!autoFillPending) return;

    if (!values.product_uuid) {
      const nextProd = pickFirstOptionValue(productOptions, [
        "FLOATER",
        "HEALTH",
      ]);
      if (nextProd) {
        setValues((prev) => ({ ...prev, product_uuid: nextProd }));
      }
      return;
    }

    if (!values.sub_product_uuid) {
      const nextSub = pickFirstOptionValue(subProductOptions, [
        "PLAN 9",
        "MHCP",
      ]);
      if (nextSub) {
        setValues((prev) => ({ ...prev, sub_product_uuid: nextSub }));
      }
      return;
    }

    if (!values.sum_insured) {
      const nextSi = pickPreferredSumInsured(sumInsuredOptions);
      if (nextSi) {
        setValues((prev) => ({
          ...prev,
          sum_insured: nextSi,
          members: prev.members.map((m) => ({ ...m, sum_insured: nextSi })),
        }));
        setAutoFillPending(false);
      }
      return;
    }

    setAutoFillPending(false);
  }, [
    autoFillPending,
    productOptions,
    subProductOptions,
    sumInsuredOptions,
    values.product_uuid,
    values.sub_product_uuid,
    values.sum_insured,
  ]);

  const handleQuotationLoaded = (quotation: QuotationItem) => {
    const mapped = mapLookupToQuickForm(quotation, {
      targetCompany: "BAJAJ",
      current: values,
      categories: categoriesQuery.data ?? [],
      products: productsQuery.data ?? [],
      subProducts: subProductsQuery.data ?? [],
      sumInsuredOptions: sumInsuredQuery.data ?? [],
      riders: ridersQuery.data ?? [],
    });

    setSelectedPostOfficeIdx(0);
    setValues(mapped.values);
    setErrors({});
    pendingLookupRef.current = mapped.pending;
    setLookupPendingTick((t) => t + 1);
  };

  useEffect(() => {
    const pending = pendingLookupRef.current;
    if (!pending) return;

    const loadedProducts = productsQuery.data ?? [];
    if (loadedProducts.length > 0 && !values.product_uuid) {
      const nextProd =
        (pending.sameCompany
          ? matchOptionUuidByName(
              loadedProducts.map((p) => ({
                uuid: p.uuid,
                label: p.product_name,
              })),
              pending.targetProductName
            )
          : "") ||
        pickFirstOptionValue(productOptions, [
          values.family_type === "INDIVIDUAL" ? "INDIVIDUAL" : "FLOATER",
          "HEALTH",
        ]);
      if (nextProd) {
        setValues((prev) => ({ ...prev, product_uuid: nextProd }));
      }
      return;
    }

    const loadedSubProducts = subProductsQuery.data ?? [];
    if (
      values.product_uuid &&
      loadedSubProducts.length > 0 &&
      !values.sub_product_uuid
    ) {
      const nextSub =
        (pending.sameCompany
          ? matchOptionUuidByName(
              loadedSubProducts.map((s) => ({
                uuid: s.uuid,
                label: s.sub_product_name,
              })),
              pending.targetSubProductName
            )
          : "") || pickFirstOptionValue(subProductOptions, ["PLAN 9", "MHCP"]);
      if (nextSub) {
        setValues((prev) => ({ ...prev, sub_product_uuid: nextSub }));
      }
      return;
    }

    const loadedSi = sumInsuredQuery.data ?? [];
    if (values.sub_product_uuid && loadedSi.length > 0) {
      const resolvedSi = pending.targetSumInsured
        ? matchSumInsuredOption(loadedSi, pending.targetSumInsured)
        : pickPreferredSumInsured(sumInsuredOptions);
      if (resolvedSi && !values.sum_insured) {
        setValues((prev) => ({
          ...prev,
          sum_insured: resolvedSi,
          members: prev.members.map((m, idx) => {
            const memberTarget = pending.targetMemberSumInsureds?.[idx];
            const mSi =
              prev.family_type === "FAMILY"
                ? resolvedSi
                : memberTarget
                  ? matchSumInsuredOption(loadedSi, memberTarget)
                  : resolvedSi;
            return { ...m, sum_insured: mSi || resolvedSi };
          }),
        }));
        return;
      }
    }

    const loadedRiders = ridersQuery.data ?? [];
    if (
      values.sub_product_uuid &&
      loadedRiders.length > 0 &&
      pending.targetRiderFlags
    ) {
      const targetFlags = pending.targetRiderFlags;
      const riderIds = loadedRiders
        .filter((r) => targetFlags[r.flagKey] === "Y")
        .map((r) => r.uuid);
      if (riderIds.length > 0) {
        setValues((prev) => {
          const merged = Array.from(
            new Set([...prev.selected_riders, ...riderIds])
          );
          if (merged.length === prev.selected_riders.length) return prev;
          const synced = syncBajajAddonFlags(
            merged,
            loadedRiders,
            prev.rider_flags
          );
          return {
            ...prev,
            selected_riders: merged,
            rider_flags: synced.rider_flags,
            addon23: synced.addon23,
            addon24: synced.addon24,
            addon25: synced.addon25,
          };
        });
      }
      pendingLookupRef.current = null;
      return;
    }

    if (values.product_uuid && values.sub_product_uuid && values.sum_insured) {
      pendingLookupRef.current = null;
    }
  }, [
    lookupPendingTick,
    productOptions,
    productsQuery.data,
    subProductOptions,
    subProductsQuery.data,
    sumInsuredOptions,
    sumInsuredQuery.data,
    ridersQuery.data,
    values.family_type,
    values.product_uuid,
    values.sub_product_uuid,
    values.sum_insured,
  ]);

  const clearError = (key: string) => {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleFamilyTypeChange = (nextType: BajajFamilyType) => {
    const result = applyFamilyTypeChange(values, nextType, errors);
    setValues(result.values);
    setErrors(result.errors);
  };

  const handleProductChange = (uuid: string) => {
    const result = applyProductChange(values, uuid, errors);
    setValues(result.values);
    setErrors(result.errors);
  };

  const handleSubProductChange = (uuid: string) => {
    const subObj = (subProductsQuery.data ?? []).find((s) => s.uuid === uuid);
    const result = applySubProductChange(
      values,
      uuid,
      subObj?.sub_product_name || "",
      subObj?.raw,
      errors
    );
    setValues(result.values);
    setErrors(result.errors);
  };

  const handleToggleRider = (rider: BajajRiderOption) => {
    if (isLockedDefaultBajajRider(rider)) return;
    if (rider.flagKey === "instaShield") {
      const hasOver55 = values.members.some(
        (m) => Number(m.age) > BAJAJ_AGE_RESTRICTED_RIDER_MAX_AGE
      );
      if (hasOver55 && !values.selected_riders.includes(rider.uuid)) {
        toast.warning(
          `Insta Shield is not available when any member is older than ${BAJAJ_AGE_RESTRICTED_RIDER_MAX_AGE} years.`
        );
        return;
      }
    }
    setValues((prev) => {
      const exists = prev.selected_riders.includes(rider.uuid);
      const nextSelected = exists
        ? prev.selected_riders.filter((id) => id !== rider.uuid)
        : [...prev.selected_riders, rider.uuid];

      const synced = syncBajajAddonFlags(
        nextSelected,
        ridersQuery.data ?? [],
        prev.rider_flags
      );

      return {
        ...prev,
        selected_riders: nextSelected,
        rider_flags: synced.rider_flags,
        addon23: synced.addon23,
        addon24: synced.addon24,
        addon25: synced.addon25,
      };
    });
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const selectedSubProductObj = (subProductsQuery.data ?? []).find(
      (s) => s.uuid === values.sub_product_uuid
    );
    const subProductName =
      selectedSubProductObj?.sub_product_name || "PLAN 9";

    const durationNum = Number(values.duration) || 1;
    const validationErrors = BajajQuickValidation(
      {
        ...values,
        policy_period: String(durationNum * 1200),
      },
      {
        includeNames: Boolean(values.include_names),
        sumInsuredOptions,
        subProductName,
        subProductRaw: selectedSubProductObj?.raw,
      }
    );
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      const firstErr =
        Object.values(validationErrors)[0] ||
        "Please complete all highlighted required fields.";
      toast.error(firstErr);
      return;
    }

    const selectedProductObj = (productsQuery.data ?? []).find(
      (p) => p.uuid === values.product_uuid
    );
    const productName =
      selectedProductObj?.product_name || "BAJAJ HEALTH PLAN";
    const productCode = String(
      selectedProductObj?.raw?.product_code ||
        selectedProductObj?.raw?.code ||
        "8457"
    );

    const finalValues: BajajQuickFormValues = {
      ...values,
      company_uuid: activeCompanyUuid,
      company_logo: values.company_logo || bajajCompany?.company_logo || "",
      category_uuid: activeCategoryUuid,
    };

    const payload = buildQuickQuotationPayload(
      finalValues,
      previousPayloadRef.current,
      {
        subProductName,
        productCode,
        subProductRaw: selectedSubProductObj?.raw,
        ridersList: ridersQuery.data ?? [],
      }
    );

    try {
      const rawResponse = await submitMutation.mutateAsync(payload);
      const parsedQuote = parseBajajQuickQuoteResponse(rawResponse);

      if (parsedQuote.errorMessage) {
        toast.error(parsedQuote.errorMessage);
        return;
      }

      const selectedRiderLabels = (ridersQuery.data ?? [])
        .filter(
          (r) =>
            !isHiddenBajajUiRider(r) &&
            values.selected_riders.includes(r.uuid)
        )
        .map((r) => r.name);

      saveBajajFormDraft({
        formData: finalValues,
        originalPayload: payload,
      });

      saveBajajPreviewSession({
        formData: finalValues,
        originalPayload: payload,
        quotationData: rawResponse,
        parsedQuote,
        sumInsuredOptions: sumInsuredQuery.data ?? [],
        subProducts: subProductsQuery.data ?? [],
        productName,
        productCode,
        subProductName,
        companyLogo: bajajCompany?.company_logo || finalValues.company_logo,
        selectedRiderLabels,
        updatedAt: new Date().toISOString(),
      });

      toast.success("Bajaj quick quotation generated successfully!");
      router.push(paths.bajajPreview);
    } catch (err: any) {
      toast.error(err?.message || "Failed to generate Bajaj quotation.");
    }
  };

  return (
    <div className="flex flex-col w-full">
      <BrandLoaderOverlay
        open={submitMutation.isPending}
        text="Generating Bajaj Quick Quote..."
        subtext="Connecting to Bajaj General Insurance engine for live base premium & loadings"
      />

      {/* Bajaj General Brand Header matching GC Quick Quote */}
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
                    { label: "Health" },
                  ]
                : [
                    { label: "Dashboard", href: "/dashboard" },
                    { label: "Quote", href: "/admin/quotations" },
                    { label: "Quick Quotation", href: paths.companySelect },
                    { label: "Bajaj", href: paths.companySelect },
                    { label: "Health" },
                  ]
            }
          />
        </div>

        <section className="rounded-2xl bg-[#205F99] px-4 py-3.5 sm:px-5 sm:py-4 2xl:px-6 2xl:py-5 text-white shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-base sm:text-lg 2xl:text-xl font-bold tracking-tight">
              {isEditRestore ? "Edit Quick Quotation" : "Create Quick Quotation"}
            </h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              <ShieldCheck className="h-3 w-3" />
              BAJAJ GENERAL
            </span>
            {isEditRestore && (
              <span className="rounded-full bg-[#FACC15] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#173F5F]">
                EDIT MODE
              </span>
            )}
          </div>
          <p className="mt-1 text-[11.5px] sm:text-xs text-white/90">
            Generate an instant Bajaj General Insurance quote across family floater or individual coverage.
          </p>
        </section>
      </div>

      {showLookupBar && (
        <div className="w-full px-3 pt-3 sm:px-4 sm:pt-4 2xl:px-6 2xl:pt-5">
          <QuotationLookupBar
            companyType="BAJAJ"
            onQuotationLoaded={handleQuotationLoaded}
          />
        </div>
      )}

      {/* Form Container */}
      <form
        onSubmit={handleSubmit}
        className="w-full p-3 sm:p-4 2xl:p-6 space-y-3.5 sm:space-y-4 2xl:space-y-5"
      >
        {/* 1. Business Type & Family Type */}
        <FormSectionCard
          title="1. Business & Family Configuration"
          description="Select policy business origin and individual vs family floater plan structure."
          icon={SlidersHorizontal}
          brandTone="blue"
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4 items-stretch">
            {/* Business Type Sub-Card */}
            <div className="flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 sm:p-4 space-y-2.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAF3FA] text-[#205F99]">
                  <Briefcase className="h-4 w-4" />
                </span>
                <div>
                  <FormFieldLabel required>
                    Business Type
                  </FormFieldLabel>
                  <p className="text-[11px] text-[var(--text-secondary)] -mt-0.5">
                    Choose fresh policy issuance or existing policy portability.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(
                  [
                    {
                      id: "NEW BUSINESS",
                      title: "New",
                      desc: "Fresh policy issuance",
                    },
                    {
                      id: "PORTABILITY",
                      title: "Port",
                      desc: "Port existing health policy",
                    },
                  ] as const
                ).map((opt) => {
                  const active = values.business_type === opt.id;
                  return (
                    <label
                      key={opt.id}
                      className={cn(
                        "inline-flex items-start gap-2.5 rounded-xl border px-3 py-2.5 bg-[var(--surface)] transition-colors cursor-pointer select-none",
                        active
                          ? "border-[#205F99]"
                          : "border-[var(--border)] hover:border-[#94A3B8]"
                      )}
                    >
                      <input
                        type="radio"
                        name="bajaj_business_type"
                        checked={active}
                        onChange={() => {
                          setValues((prev) => ({
                            ...prev,
                            business_type: opt.id,
                            specific_disease_waiting_period:
                              opt.id === "PORTABILITY" ? "24" : "12",
                          }));
                          clearError("business_type");
                        }}
                        className="sr-only"
                      />
                      <span
                        aria-hidden="true"
                        className={cn(
                          "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                          active
                            ? "border-[#205F99]"
                            : "border-[#CBD5E1] hover:border-[#94A3B8]"
                        )}
                      >
                        {active && (
                          <span className="h-2 w-2 rounded-full bg-[#205F99]" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[var(--text-primary)]">
                          {opt.title}
                        </p>
                        <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 leading-snug">
                          {opt.desc}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
              <FormFieldError message={errors.business_type} />
            </div>

            {/* Family Type Sub-Card */}
            <div className="flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 sm:p-4 space-y-2.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAF3FA] text-[#205F99]">
                  <Users className="h-4 w-4" />
                </span>
                <div>
                  <FormFieldLabel required>
                    Family Type
                  </FormFieldLabel>
                  <p className="text-[11px] text-[var(--text-secondary)] -mt-0.5">
                    Choose shared family floater or individual cover per member.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {(
                  [
                    {
                      id: "FAMILY",
                      title: "Family Floater",
                      desc: "Shared sum insured across members",
                    },
                    {
                      id: "INDIVIDUAL",
                      title: "Individual Coverage",
                      desc: "Dedicated cover per insured member",
                    },
                  ] as const
                ).map((opt) => {
                  const active = values.family_type === opt.id;
                  return (
                    <label
                      key={opt.id}
                      className={cn(
                        "inline-flex items-start gap-2.5 rounded-xl border px-3 py-2.5 bg-[var(--surface)] transition-colors cursor-pointer select-none",
                        active
                          ? "border-[#205F99]"
                          : "border-[var(--border)] hover:border-[#94A3B8]"
                      )}
                    >
                      <input
                        type="radio"
                        name="bajaj_family_type"
                        checked={active}
                        onChange={() => handleFamilyTypeChange(opt.id)}
                        className="sr-only"
                      />
                      <span
                        aria-hidden="true"
                        className={cn(
                          "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                          active
                            ? "border-[#205F99]"
                            : "border-[#CBD5E1] hover:border-[#94A3B8]"
                        )}
                      >
                        {active && (
                          <span className="h-2 w-2 rounded-full bg-[#205F99]" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[var(--text-primary)]">
                          {opt.title}
                        </p>
                        <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 leading-snug">
                          {opt.desc}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
              <FormFieldError message={errors.family_type} />
            </div>
          </div>
        </FormSectionCard>

        {/* 2. Company, Product, Location & Plan Features */}
        <BajajQuickPolicyDetailsSection
          values={values}
          companyName={
            bajajCompany?.insurance_company_name ||
            "BAJAJ GENERAL INSURANCE COMPANY"
          }
          categoryName={selectedCategory?.product_category_name || requestedCategory}
          selectedSubProductName={selectedSubProductName}
          productOptions={productOptions}
          subProductOptions={subProductOptions}
          sumInsuredOptions={sumInsuredOptions}
          loadingProducts={productsQuery.isLoading}
          loadingSubProducts={subProductsQuery.isLoading}
          loadingSumInsured={sumInsuredQuery.isLoading}
          loadingPincode={isLoadingPincode}
          postOffices={postOffices}
          selectedPostOfficeIdx={selectedPostOfficeIdx}
          onSelectPostOffice={setSelectedPostOfficeIdx}
          riders={ridersQuery.data ?? []}
          loadingRiders={ridersQuery.isLoading}
          selectedRiders={values.selected_riders}
          riderAmounts={values.rider_amounts}
          errors={errors}
          onProductChange={handleProductChange}
          onSubProductChange={handleSubProductChange}
          onPincodeChange={handlePincodeChange}
          onDurationChange={(dur) => {
            const dates = computeDefaultPolicyDates(Number(dur) || 1);
            setValues((prev) => ({
              ...prev,
              duration: dur,
              policy_period: String((Number(dur) || 1) * 1200),
              policy_start_date: dates.policy_start_date,
              policy_end_date: dates.policy_end_date,
            }));
            clearError("duration");
          }}
          onSumInsuredChange={(si) => {
            setValues((prev) => ({
              ...prev,
              sum_insured: si,
              members: prev.members.map((m) => ({ ...m, sum_insured: si })),
            }));
            clearError("sum_insured");
          }}
          onFieldChange={(patch) =>
            setValues((prev) => ({ ...prev, ...patch }))
          }
          onToggleRider={handleToggleRider}
          onRiderAmountChange={(flagKey, amount) =>
            setValues((prev) => ({
              ...prev,
              rider_amounts: {
                ...(prev.rider_amounts || {}),
                [flagKey]: amount,
              },
            }))
          }
        />

        {/* 3. Members Details */}
        <BajajQuickMemberSection
          familyType={values.family_type}
          selfCovered={resolveSelfCoveredFlag(values)}
          onToggleSelfCovered={(checked) => {
            const result = applySelfCoveredToggle(values, checked, errors);
            setValues(result.values);
            setErrors(result.errors);
          }}
          includeNames={Boolean(values.include_names)}
          onToggleIncludeNames={(checked) =>
            setValues((prev) => ({ ...prev, include_names: checked }))
          }
          members={values.members}
          sumInsuredOptions={sumInsuredOptions}
          loadingSumInsured={sumInsuredQuery.isLoading}
          riders={ridersQuery.data ?? []}
          errors={errors}
          onAddMember={() => {
            if (values.members.length >= BAJAJ_MAX_MEMBERS) {
              toast.error(`Maximum ${BAJAJ_MAX_MEMBERS} members are allowed.`);
              return;
            }
            setValues((prev) => ({
              ...prev,
              members: [
                ...prev.members,
                createEmptyBajajMember(
                  prev.members.length,
                  prev.sum_insured,
                  prev.members
                ),
              ],
            }));
            clearError("members");
          }}
          onRemoveMember={(idx) => {
            setValues((prev) =>
              prev.members.length <= 1
                ? prev
                : { ...prev, members: prev.members.filter((_, i) => i !== idx) }
            );
            clearError("members");
          }}
          onMemberChange={(idx, patch: Partial<BajajQuickMemberForm>) => {
            const result = applyMemberChange(
              values,
              idx,
              patch,
              undefined,
              ridersQuery.data ?? [],
              errors
            );
            setValues(result.values);
            setErrors(result.errors);

            if (result.instaAutoCleared) {
              toast.info(
                `Insta Shield rider unchecked because member age exceeds ${BAJAJ_AGE_RESTRICTED_RIDER_MAX_AGE} years.`
              );
            }
          }}
        />

        {/* Footer Submit Row */}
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
            isLoading={submitMutation.isPending}
            className="flex-1 sm:flex-none gap-2 bg-[#205F99] hover:bg-[#174875] text-white font-semibold px-4 sm:px-6"
          >
            <Calculator className="h-4 w-4 shrink-0" />
            <span className="sm:hidden">Generate Quote</span>
            <span className="hidden sm:inline">Generate Bajaj Quote</span>
          </Button>
        </div>
      </form>
    </div>
  );
}
