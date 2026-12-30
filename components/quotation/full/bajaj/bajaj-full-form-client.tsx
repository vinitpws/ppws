"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { type AppSelectOption } from "@/components/ui/app-select";
import { Button } from "@/components/ui/button";
import { BrandLoaderOverlay } from "@/components/ui/dual-ring-loader";
import { FormSectionCard } from "@/components/ui/form-primitives";
import { PageHeader } from "@/components/layout/page-header";
import { BajajBusinessTypeSection } from "@/components/quotation/full/bajaj/components/bajaj-business-type-section";
import { BajajFamilyTypeSection } from "@/components/quotation/full/bajaj/components/bajaj-family-type-section";
import { BajajPolicyDetailsSection } from "@/components/quotation/full/bajaj/components/bajaj-policy-details-section";
import { BajajQuotationMember } from "@/components/quotation/full/bajaj/components/bajaj-quotation-member";
import { BajajFormActions } from "@/components/quotation/full/bajaj/components/bajaj-form-actions";
import {
  BAJAJ_FULL_LIMITS,
  BAJAJ_PRODUCT_CODES,
} from "@/components/quotation/full/bajaj/bajaj-full.constants";
import {
  buildFormDataForEdit,
  createDefaultMedicalConditions,
  createDefaultMember,
  createPredefinedBajajFullFormData,
  detectIsPlan1,
  detectIsPlan9,
  normalizeBajajFullRelation,
} from "@/components/quotation/full/bajaj/bajaj-full.initial";
import {
  formatExternalMedicalAidDisplay,
  isExternalMedicalAidRider,
  isHiddenBajajUiRider,
} from "@/utils/external-medical-aid";
import {
  BajajFormValidation,
  getNextAllowedBajajFullRelation,
  isLockedDefaultBajajFullRider,
  syncBajajFullAddonFlags,
} from "@/components/quotation/full/bajaj/bajaj-full.validation";
import {
  applyMarriedStatusForSelfSpouse,
  buildFullQuotationPayload,
  processPincodeResponse,
} from "@/components/quotation/full/bajaj/payloads";
import {
  parseBajajFullQuoteResponse,
  readBajajFullFormDraft,
  readBajajFullPreviewSession,
  saveBajajFullFormDraft,
  saveBajajFullPreviewSession,
  useBajajOccupations,
  useCreateBajajFullQuotationMutation,
  useUpdateBajajFullQuotationMutation,
} from "@/queries/quotation/quotation.queries";
import {
  useBajajPincode,
  useBajajRiders,
  useQuotationCategoriesQuery,
  useQuotationCompaniesQuery,
  useQuotationProductQuery,
  useQuotationSubProductQuery,
  useQuotationSumInsuredQuery,
} from "@/queries/quotation/quick-quotation.queries";
import { useBajajPolicyDropdownsQuery } from "@/queries/policy/bajaj-proposal.queries";
import { formatOccupationsOptions } from "@/components/policy/bajaj/bajaj-proposal.utils";
import { computeDefaultPolicyDates } from "@/helpers/quotation.helper";
import {
  getBajajFullAutoFillValues,
  pickFirstOptionValue,
  pickPreferredSumInsured,
  useRegisterAutoFill,
} from "@/helpers/auto-fill.helper";
import {
  mapLookupToFullForm,
  matchOptionUuidByName,
  matchSumInsuredOption,
  type LookupPendingResolution,
} from "@/helpers/quotationLookup";
import { QuotationLookupBar } from "@/components/quotation/QuotationLookupBar";
import { extractPostOffices } from "@/utils/zone.utils";
import type {
  BajajFullBusinessType,
  BajajFullFamilyType,
  BajajFullFormValues,
  BajajFullMemberForm,
  BajajMedicalConditions,
} from "@/types/full-quotation";
import type { BajajRiderOption } from "@/types/quick-quotation";
import type { QuotationItem } from "@/types/quotation";
import { ArrowLeft, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";

function resolveProductForFamilyType<
  T extends { uuid: string; product_name: string; raw?: Record<string, any> },
>(products: T[], familyType: BajajFullFamilyType): T | null {
  if (!products || products.length === 0) return null;

  if (familyType === "FAMILY") {
    return (
      products.find((p) =>
        p.product_name.toUpperCase().includes("FLOATER")
      ) ||
      products.find((p) =>
        p.product_name.toUpperCase().includes("FAMILY")
      ) ||
      products.find(
        (p) => !p.product_name.toUpperCase().includes("INDIVIDUAL ONLY")
      ) ||
      products[0]
    );
  }

  return (
    products.find((p) => {
      const upper = p.product_name.toUpperCase();
      return upper.includes("INDIVIDUAL") && !upper.includes("FLOATER");
    }) ||
    products.find(
      (p) => !p.product_name.toUpperCase().includes("FLOATER")
    ) ||
    products[0]
  );
}

function scrollToFirstErrorField(validationErrors: Record<string, string>) {
  if (typeof document === "undefined") return;
  const firstKey = Object.keys(validationErrors)[0];
  if (!firstKey) return;

  requestAnimationFrame(() => {
    const el =
      document.querySelector(`[data-error-key="${firstKey}"]`) ||
      document.querySelector(`[data-error-key="members"]`);
    if (el && "scrollIntoView" in el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  });
}

export function BajajFullQuotationFormClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isEditRestore = searchParams.get("edit") === "1";
  const categoryQueryParam = (searchParams.get("category") || "").toUpperCase();

  const [values, setValues] = useState<BajajFullFormValues>(() =>
    createPredefinedBajajFullFormData({
      lockCategory: categoryQueryParam === "HEALTH",
    })
  );
  const [selectedPostOfficeIdx, setSelectedPostOfficeIdx] = useState<number>(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [autoFillPending, setAutoFillPending] = useState(false);
  const [lookupPendingTick, setLookupPendingTick] = useState(0);
  const pendingLookupRef = useRef<LookupPendingResolution | null>(null);
  const [expandedMap, setExpandedMap] = useState<Record<number, boolean>>({
    1: true,
  });

  const didRestoreRef = useRef(false);
  const previousPayloadRef = useRef<Record<string, any> | null>(null);
  const existingQuotationUuidRef = useRef<string | undefined>(undefined);

  // Restore saved draft or edit session
  useEffect(() => {
    if (didRestoreRef.current) return;
    didRestoreRef.current = true;

    const storedCat =
      typeof window !== "undefined"
        ? sessionStorage.getItem("bajaj_full_selected_category")
        : null;
    const shouldLockHealth =
      categoryQueryParam === "HEALTH" || storedCat === "HEALTH";

    const draft = readBajajFullFormDraft();
    const preview = readBajajFullPreviewSession();

    if (isEditRestore && (draft?.formData || preview?.formData)) {
      const restored =
        draft?.formData || (preview ? buildFormDataForEdit(preview) : null);
      if (restored) {
        setValues({
          ...restored,
          lockCategory: restored.lockCategory ?? shouldLockHealth,
        });
        previousPayloadRef.current =
          draft?.originalPayload || preview?.originalPayload || null;
        existingQuotationUuidRef.current = preview?.quotationUuid;

        const nextExpanded: Record<number, boolean> = {};
        restored.members.forEach((m) => {
          nextExpanded[m.id] = true;
        });
        setExpandedMap(nextExpanded);
        return;
      }
    }

    if (shouldLockHealth) {
      setValues((prev) => ({ ...prev, lockCategory: true }));
    }
  }, [isEditRestore, categoryQueryParam]);

  const companiesQuery = useQuotationCompaniesQuery();
  const categoriesQuery = useQuotationCategoriesQuery();
  const policyDropdownsQuery = useBajajPolicyDropdownsQuery();
  const occupationsQuery = useBajajOccupations();
  const createMutation = useCreateBajajFullQuotationMutation();
  const updateMutation = useUpdateBajajFullQuotationMutation();

  const bajajCompany = useMemo(
    () => (companiesQuery.data ?? []).find((c) => c.isBajaj) || null,
    [companiesQuery.data]
  );

  const healthCategory = useMemo(
    () =>
      (categoriesQuery.data ?? []).find((c) =>
        c.product_category_name.toUpperCase().includes("HEALTH")
      ) ||
      (categoriesQuery.data ?? [])[0] ||
      null,
    [categoriesQuery.data]
  );

  useEffect(() => {
    if (!bajajCompany && !healthCategory) return;
    setValues((prev) => ({
      ...prev,
      company_uuid: prev.company_uuid || bajajCompany?.uuid || "",
      company_logo: prev.company_logo || bajajCompany?.company_logo || "",
      category_uuid: prev.category_uuid || healthCategory?.uuid || "",
    }));
  }, [bajajCompany, healthCategory]);

  const activeCompanyUuid = values.company_uuid || bajajCompany?.uuid || "";
  const activeCategoryUuid = values.category_uuid || healthCategory?.uuid || "";

  const productsQuery = useQuotationProductQuery(
    activeCategoryUuid,
    activeCompanyUuid
  );
  const subProductsQuery = useQuotationSubProductQuery(values.product_uuid);
  const sumInsuredQuery = useQuotationSumInsuredQuery(values.sub_product_uuid);
  const ridersQuery = useBajajRiders(values.sub_product_uuid);
  const {
    data: pincodeData,
    isFetching: isLoadingPincode,
    isError: isPincodeError,
  } = useBajajPincode(values.pin_code);

  const postOffices = useMemo(
    () => (values.pin_code.length === 6 ? extractPostOffices(pincodeData) : []),
    [pincodeData, values.pin_code.length]
  );

  // Auto-fill city, state, and zone when pincode lookup succeeds
  useEffect(() => {
    if (values.pin_code.length !== 6) return;

    if (isPincodeError) {
      setValues((prev) => ({ ...prev, city: "", state: "", zone: "" }));
      setErrors((prev) => ({
        ...prev,
        pin_code: "Unable to lookup pincode",
      }));
      return;
    }

    if (!pincodeData) return;

    const parsed = processPincodeResponse(pincodeData, selectedPostOfficeIdx);
    if (!parsed) {
      setValues((prev) => ({ ...prev, city: "", state: "", zone: "" }));
      setErrors((prev) => ({
        ...prev,
        pin_code: "Invalid or unsupported pincode",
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
      if (!prev.pin_code && !prev.city && !prev.state && !prev.zone) {
        return prev;
      }
      const next = { ...prev };
      delete next.pin_code;
      delete next.city;
      delete next.state;
      delete next.zone;
      return next;
    });
  }, [pincodeData, selectedPostOfficeIdx, values.pin_code, isPincodeError]);

  const selectedSubProductObj = useMemo(
    () =>
      (subProductsQuery.data ?? []).find(
        (s) => s.uuid === values.sub_product_uuid
      ) || null,
    [subProductsQuery.data, values.sub_product_uuid]
  );

  const isPlanNine = detectIsPlan9(
    selectedSubProductObj?.sub_product_name || values.sub_plan || values.plan,
    selectedSubProductObj?.raw
  );

  // Auto-select and lock forced default riders whenever riders or plan variant load
  useEffect(() => {
    const loadedRiders = ridersQuery.data ?? [];
    if (loadedRiders.length === 0) return;

    const lockedIds = loadedRiders
      .filter((r) => isLockedDefaultBajajFullRider(r, isPlanNine))
      .map((r) => r.uuid);
    const extAidIds = loadedRiders
      .filter((r) => isExternalMedicalAidRider(r))
      .map((r) => r.uuid);

    setValues((prev) => {
      const basePolicySel = isPlanNine
        ? prev.selected_riders
        : prev.selected_riders.filter((id) => !extAidIds.includes(id));
      const mergedSelected = Array.from(
        new Set([...basePolicySel, ...lockedIds])
      );
      const nextFlags = syncBajajFullAddonFlags(
        mergedSelected,
        loadedRiders,
        prev.rider_flags
      );

      const nextMembers = prev.members.map((m) => {
        const baseMemSel = isPlanNine
          ? m.selected_riders || []
          : (m.selected_riders || []).filter((id) => !extAidIds.includes(id));
        const mSelected = Array.from(new Set([...baseMemSel, ...lockedIds]));
        const mFlags = syncBajajFullAddonFlags(
          mSelected,
          loadedRiders,
          m.rider_flags
        );
        return {
          ...m,
          selected_riders: mSelected,
          rider_flags: mFlags,
        };
      });

      const changed =
        mergedSelected.length !== prev.selected_riders.length ||
        nextFlags.addon24 !== prev.rider_flags?.addon24 ||
        nextFlags.addon25 !== prev.rider_flags?.addon25 ||
        nextFlags.costOfPrescribedExternalMedicalAid1 !==
          prev.rider_flags?.costOfPrescribedExternalMedicalAid1;

      if (!changed) return prev;

      return {
        ...prev,
        selected_riders: mergedSelected,
        rider_flags: nextFlags,
        members: nextMembers,
      };
    });
  }, [ridersQuery.data, isPlanNine]);

  const categoryOptions: AppSelectOption[] = useMemo(
    () =>
      (categoriesQuery.data ?? []).map((c) => ({
        label: c.product_category_name,
        value: c.uuid,
      })),
    [categoriesQuery.data]
  );

  // Filter products dynamically by family_type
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

  // Auto-select matching Product Name when products load or when Family Type changes
  useEffect(() => {
    const allProducts = productsQuery.data ?? [];
    if (allProducts.length === 0) return;

    const currentValid =
      Boolean(values.product_uuid) &&
      productOptions.some((o) => o.value === values.product_uuid);
    if (currentValid) return;

    const matched = resolveProductForFamilyType(allProducts, values.family_type);
    if (!matched) return;

    const nextCode = String(
      matched.raw?.product_code ||
        matched.raw?.code ||
        (values.family_type === "FAMILY"
          ? BAJAJ_PRODUCT_CODES.FAMILY
          : BAJAJ_PRODUCT_CODES.INDIVIDUAL)
    );

    setValues((prev) => ({
      ...prev,
      product_uuid: matched.uuid,
      product_code: nextCode,
      sub_product_uuid:
        prev.product_uuid === matched.uuid ? prev.sub_product_uuid : "",
      sum_insured: prev.product_uuid === matched.uuid ? prev.sum_insured : "",
    }));
    clearError("product_uuid");
  }, [productsQuery.data, productOptions, values.family_type, values.product_uuid]);

  const subProductOptions: AppSelectOption[] = useMemo(
    () =>
      (subProductsQuery.data ?? []).map((s) => ({
        label: s.sub_product_name,
        value: s.uuid,
      })),
    [subProductsQuery.data]
  );

  const selectedProductObj = useMemo(
    () =>
      (productsQuery.data ?? []).find((p) => p.uuid === values.product_uuid) ||
      null,
    [productsQuery.data, values.product_uuid]
  );

  const sumInsuredOptions: AppSelectOption[] = useMemo(
    () =>
      (sumInsuredQuery.data ?? []).map((si) => ({
        label: si.label,
        value: si.value,
      })),
    [sumInsuredQuery.data]
  );

  const occupationOptions: AppSelectOption[] = useMemo(
    () =>
      formatOccupationsOptions(
        policyDropdownsQuery.data,
        occupationsQuery.data
      ).map((o) => ({
        value: o.value,
        label: o.label.toUpperCase(),
      })),
    [policyDropdownsQuery.data, occupationsQuery.data]
  );

  useRegisterAutoFill({
    id: "full-quotation-bajaj",
    label: "Bajaj Full Quotation",
    onFill: () => {
      setSelectedPostOfficeIdx(0);
      setValues((prev) =>
        getBajajFullAutoFillValues({
          current: prev,
          products: productsQuery.data ?? [],
          subProducts: subProductsQuery.data ?? [],
          sumInsuredOptions,
          occupationOptions,
        })
      );
      setExpandedMap({ 1: true, 2: true });
      setErrors({});
      setAutoFillPending(true);
      toast.success("Bajaj full quotation auto-filled.");
    },
  });

  useEffect(() => {
    if (!autoFillPending) return;

    const needsOcc =
      occupationOptions.length > 0 &&
      values.members.some((m) => !m.occupation_code);
    if (needsOcc) {
      const occ = pickFirstOptionValue(occupationOptions);
      if (occ) {
        setValues((prev) => ({
          ...prev,
          members: prev.members.map((m) =>
            m.occupation_code ? m : { ...m, occupation_code: occ }
          ),
        }));
        return;
      }
    }

    if (!values.product_uuid) {
      const nextProd = pickFirstOptionValue(productOptions, [
        "FLOATER",
        "FAMILY",
        "HEALTH",
      ]);
      if (nextProd) {
        const prod = (productsQuery.data ?? []).find((p) => p.uuid === nextProd);
        const code = String(
          prod?.raw?.product_code ||
            prod?.raw?.code ||
            BAJAJ_PRODUCT_CODES.FAMILY
        );
        setValues((prev) => ({
          ...prev,
          product_uuid: nextProd,
          product_code: code,
        }));
      }
      return;
    }

    if (!values.sub_product_uuid) {
      const nextSub = pickFirstOptionValue(subProductOptions, [
        "PLAN 9",
        "MHCP",
      ]);
      if (nextSub) {
        const sub = (subProductsQuery.data ?? []).find(
          (s) => s.uuid === nextSub
        );
        const isP1 = detectIsPlan1(sub?.sub_product_name, sub?.raw);
        setValues((prev) => ({
          ...prev,
          sub_product_uuid: nextSub,
          plan: isP1 ? "Plan 1" : "Plan 9",
          sub_plan: isP1 ? "MHCP Plan 1" : "MHCP Plan 9",
        }));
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
        if (!needsOcc) {
          setAutoFillPending(false);
        }
      }
      return;
    }

    if (!needsOcc) {
      setAutoFillPending(false);
    }
  }, [
    autoFillPending,
    occupationOptions,
    productOptions,
    productsQuery.data,
    subProductOptions,
    subProductsQuery.data,
    sumInsuredOptions,
    values.members,
    values.product_uuid,
    values.sub_product_uuid,
    values.sum_insured,
  ]);

  const handleQuotationLoaded = (quotation: QuotationItem) => {
    const mapped = mapLookupToFullForm(quotation, {
      targetCompany: "BAJAJ",
      current: values,
      categories: categoriesQuery.data ?? [],
      products: productsQuery.data ?? [],
      subProducts: subProductsQuery.data ?? [],
      sumInsuredOptions: sumInsuredQuery.data ?? [],
      riders: ridersQuery.data ?? [],
      occupations: occupationsQuery.data ?? [],
    });

    setSelectedPostOfficeIdx(0);
    setValues(mapped.values);
    const nextExpanded: Record<number, boolean> = {};
    mapped.values.members.forEach((m) => {
      nextExpanded[m.id] = true;
    });
    setExpandedMap(nextExpanded);
    setErrors({});
    pendingLookupRef.current = mapped.pending;
    setLookupPendingTick((t) => t + 1);
  };

  useEffect(() => {
    const pending = pendingLookupRef.current;
    if (!pending) return;

    if (
      occupationOptions.length > 0 &&
      values.members.some((m) => !m.occupation_code)
    ) {
      const fallbackOcc = pickFirstOptionValue(occupationOptions);
      setValues((prev) => ({
        ...prev,
        members: prev.members.map((m, idx) => {
          if (m.occupation_code) return m;
          const label = pending.targetOccupationLabels?.[idx];
          const matched =
            matchOptionUuidByName(
              occupationOptions.map((o) => ({ uuid: o.value, label: o.label })),
              label
            ) || fallbackOcc;
          return matched ? { ...m, occupation_code: matched } : m;
        }),
      }));
      return;
    }

    const loadedProducts = productsQuery.data ?? [];
    if (loadedProducts.length > 0 && !values.product_uuid) {
      const matchedProdUuid =
        (pending.sameCompany
          ? matchOptionUuidByName(
              loadedProducts.map((p) => ({
                uuid: p.uuid,
                label: p.product_name,
              })),
              pending.targetProductName
            )
          : "") ||
        resolveProductForFamilyType(loadedProducts, values.family_type)?.uuid ||
        "";
      if (matchedProdUuid) {
        const prod = loadedProducts.find((p) => p.uuid === matchedProdUuid);
        const code = String(
          prod?.raw?.product_code ||
            prod?.raw?.code ||
            BAJAJ_PRODUCT_CODES.FAMILY
        );
        setValues((prev) => ({
          ...prev,
          product_uuid: matchedProdUuid,
          product_code: code,
        }));
      }
      return;
    }

    const loadedSubProducts = subProductsQuery.data ?? [];
    if (
      values.product_uuid &&
      loadedSubProducts.length > 0 &&
      !values.sub_product_uuid
    ) {
      const matchedSubUuid =
        (pending.sameCompany
          ? matchOptionUuidByName(
              loadedSubProducts.map((s) => ({
                uuid: s.uuid,
                label: s.sub_product_name,
              })),
              pending.targetSubProductName
            )
          : "") || pickFirstOptionValue(subProductOptions, ["PLAN 9", "MHCP"]);
      if (matchedSubUuid) {
        const sub = loadedSubProducts.find((s) => s.uuid === matchedSubUuid);
        const isP1 = detectIsPlan1(sub?.sub_product_name, sub?.raw);
        setValues((prev) => ({
          ...prev,
          sub_product_uuid: matchedSubUuid,
          plan: isP1 ? "Plan 1" : "Plan 9",
          sub_plan: isP1 ? "MHCP Plan 1" : "MHCP Plan 9",
        }));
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
          return {
            ...prev,
            selected_riders: merged,
            rider_flags: syncBajajFullAddonFlags(
              merged,
              loadedRiders,
              prev.rider_flags
            ),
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
    occupationOptions,
    productsQuery.data,
    subProductOptions,
    subProductsQuery.data,
    sumInsuredOptions,
    sumInsuredQuery.data,
    ridersQuery.data,
    values.family_type,
    values.members,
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

  const handleBusinessTypeChange = (nextType: BajajFullBusinessType) => {
    setValues((prev) => ({
      ...prev,
      business_type: nextType,
      specific_disease_waiting: nextType === "PORT" ? "24" : "12",
    }));
    clearError("business_type");
  };

  const handleFamilyTypeChange = (nextType: BajajFullFamilyType) => {
    const allProducts = productsQuery.data ?? [];
    const matchedProd = resolveProductForFamilyType(allProducts, nextType);

    setValues((prev) => {
      const nextProdUuid = matchedProd?.uuid || "";
      const productChanged =
        Boolean(nextProdUuid) && nextProdUuid !== prev.product_uuid;
      const nextCode = String(
        matchedProd?.raw?.product_code ||
          matchedProd?.raw?.code ||
          (nextType === "FAMILY"
            ? BAJAJ_PRODUCT_CODES.FAMILY
            : BAJAJ_PRODUCT_CODES.INDIVIDUAL)
      );

      if (nextType === "FAMILY") {
        const si = productChanged
          ? ""
          : prev.sum_insured || prev.members[0]?.sum_insured || "";
        return {
          ...prev,
          family_type: nextType,
          product_uuid: nextProdUuid || prev.product_uuid,
          product_code: nextCode,
          ...(productChanged
            ? {
                sub_product_uuid: "",
                selected_riders: [],
                rider_flags: {},
              }
            : {}),
          sum_insured: si,
          members: prev.members.map((m) => ({
            ...m,
            sum_insured: si,
            ...(productChanged ? { selected_riders: [], rider_flags: {} } : {}),
          })),
        };
      }
      return {
        ...prev,
        family_type: nextType,
        product_uuid: nextProdUuid || prev.product_uuid,
        product_code: nextCode,
        ...(productChanged
          ? {
              sub_product_uuid: "",
              sum_insured: "",
              selected_riders: [],
              rider_flags: {},
              members: prev.members.map((m) => ({
                ...m,
                sum_insured: "",
                selected_riders: [],
                rider_flags: {},
              })),
            }
          : {}),
      };
    });
    clearError("family_type");
    clearError("product_uuid");
    clearError("sum_insured");
    clearError("members");
  };

  const handleCategoryChange = (uuid: string) => {
    setValues((prev) => ({
      ...prev,
      category_uuid: uuid,
      product_uuid: "",
      sub_product_uuid: "",
      sum_insured: "",
      selected_riders: [],
      rider_flags: {},
      members: prev.members.map((m) => ({ ...m, sum_insured: "" })),
    }));
    clearError("category_uuid");
  };

  const handleProductChange = (uuid: string) => {
    const prod = (productsQuery.data ?? []).find((p) => p.uuid === uuid);
    const code = String(
      prod?.raw?.product_code ||
        prod?.raw?.code ||
        (values.family_type === "FAMILY"
          ? BAJAJ_PRODUCT_CODES.FAMILY
          : BAJAJ_PRODUCT_CODES.INDIVIDUAL)
    );
    setValues((prev) => ({
      ...prev,
      product_uuid: uuid,
      product_code: code,
      sub_product_uuid: "",
      sum_insured: "",
      selected_riders: [],
      rider_flags: {},
      members: prev.members.map((m) => ({
        ...m,
        sum_insured: "",
        selected_riders: [],
        rider_flags: {},
      })),
    }));
    clearError("product_uuid");
  };

  const handleSubProductChange = (uuid: string) => {
    const sub = (subProductsQuery.data ?? []).find((s) => s.uuid === uuid);
    const subName = sub?.sub_product_name || "";
    const isP1 = detectIsPlan1(subName, sub?.raw);

    setValues((prev) => {
      const clampedDuration =
        isP1 && Number(prev.duration) > 3 ? "3" : prev.duration;
      const dates = computeDefaultPolicyDates(Number(clampedDuration) || 1);
      return {
        ...prev,
        sub_product_uuid: uuid,
        plan: isP1 ? "Plan 1" : "Plan 9",
        sub_plan: isP1 ? "MHCP Plan 1" : "MHCP Plan 9",
        duration: clampedDuration,
        policy_period: String((Number(clampedDuration) || 1) * 1200),
        policy_start_date: dates.policy_start_date,
        policy_end_date: dates.policy_end_date,
        sum_insured: "",
        selected_riders: [],
        rider_flags: {},
        members: prev.members.map((m) => ({
          ...m,
          sum_insured: "",
          selected_riders: [],
          rider_flags: {},
        })),
      };
    });
    clearError("sub_product_uuid");
  };

  const handleDurationChange = (dur: string) => {
    const durNum = Number(dur) || 1;
    const dates = computeDefaultPolicyDates(durNum);
    setValues((prev) => ({
      ...prev,
      duration: dur,
      policy_period: String(durNum * 1200),
      policy_start_date: dates.policy_start_date,
      policy_end_date: dates.policy_end_date,
    }));
    clearError("duration");
  };

  const handlePincodeChange = (rawPin: string) => {
    const pin = rawPin.replace(/\D/g, "").slice(0, 6);
    setSelectedPostOfficeIdx(0);
    setValues((prev) => ({
      ...prev,
      pin_code: pin,
      ...(pin.length < 6 ? { city: "", state: "", zone: "" } : {}),
    }));
    clearError("pin_code");
  };

  const handleToggleRider = (rider: BajajRiderOption) => {
    if (isLockedDefaultBajajFullRider(rider, isPlanNine)) return;
    if (rider.flagKey === "instaShield") {
      const hasOver55 = values.members.some(
        (m) => Number(m.age) > BAJAJ_FULL_LIMITS.INSTA_SHIELD_MAX_AGE
      );
      if (hasOver55 && !values.selected_riders.includes(rider.uuid)) {
        toast.warning(
          `Insta Shield is not available when any member is older than ${BAJAJ_FULL_LIMITS.INSTA_SHIELD_MAX_AGE} years.`
        );
        return;
      }
    }
    setValues((prev) => {
      const exists = prev.selected_riders.includes(rider.uuid);
      const nextSelected = exists
        ? prev.selected_riders.filter((id) => id !== rider.uuid)
        : [...prev.selected_riders, rider.uuid];
      const nextFlags = syncBajajFullAddonFlags(
        nextSelected,
        ridersQuery.data ?? [],
        prev.rider_flags
      );
      const isTogglingOffInsta = rider.flagKey === "instaShield" && exists;
      return {
        ...prev,
        selected_riders: nextSelected,
        rider_flags: nextFlags,
        ...(isTogglingOffInsta
          ? { medical_conditions: createDefaultMedicalConditions() }
          : {}),
      };
    });
  };

  const handleMedicalConditionChange = (
    key: keyof BajajMedicalConditions,
    checked: boolean
  ) => {
    setValues((prev) => {
      const current = prev.medical_conditions;
      if (key === "noneOfTheAbove") {
        if (checked) {
          return {
            ...prev,
            medical_conditions: createDefaultMedicalConditions(),
          };
        }
        return {
          ...prev,
          medical_conditions: { ...current, noneOfTheAbove: false },
        };
      }

      const next: BajajMedicalConditions = {
        ...current,
        [key]: checked,
      };
      const hasAny =
        next.asthma ||
        next.cholesterol ||
        next.hypertension ||
        next.diabetes ||
        next.obesity ||
        next.hypothyroidism;
      next.noneOfTheAbove = !hasAny;

      return { ...prev, medical_conditions: next };
    });
  };

  const handleToggleSelfCovered = (checked: boolean) => {
    setValues((prev) => {
      const nextMembers = prev.members.map((m, idx) => {
        if (!checked) {
          if (idx === 0 || m.is_head) {
            return {
              ...m,
              relation:
                normalizeBajajFullRelation(m.relation) === "SELF" || !m.relation
                  ? "PROPOSER"
                  : m.relation,
              is_proposer: true,
              is_head: true,
            };
          }
          return { ...m, is_proposer: false };
        }
        return {
          ...m,
          relation:
            normalizeBajajFullRelation(m.relation) === "PROPOSER"
              ? "SELF"
              : m.relation,
          is_proposer: false,
        };
      });
      return {
        ...prev,
        selfcoveredflag: checked,
        members: nextMembers,
      };
    });
    clearError("members");
  };

  const handleAddMember = () => {
    if (values.members.length >= BAJAJ_FULL_LIMITS.MAX_MEMBERS) {
      toast.error(
        `Maximum ${BAJAJ_FULL_LIMITS.MAX_MEMBERS} members are allowed.`
      );
      return;
    }
    const nextId =
      values.members.reduce((max, m) => Math.max(max, m.id), 0) + 1;

    setValues((prev) => {
      const nextIdx = prev.members.length;
      const computedId =
        prev.members.reduce((max, m) => Math.max(max, m.id), 0) + 1;
      const nextRel = getNextAllowedBajajFullRelation(
        prev.members,
        prev.selfcoveredflag
      );
      const lockedIds = (ridersQuery.data ?? [])
        .filter((r) => isLockedDefaultBajajFullRider(r, isPlanNine))
        .map((r) => r.uuid);
      const defaultFlags = syncBajajFullAddonFlags(
        lockedIds,
        ridersQuery.data ?? []
      );
      const newMember = createDefaultMember(
        nextIdx,
        prev.family_type === "FAMILY" ? prev.sum_insured : "",
        {
          id: computedId,
          relation: nextRel,
          selected_riders: lockedIds,
          rider_flags: defaultFlags,
        }
      );
      const combined = [...prev.members, newMember];
      const synced = applyMarriedStatusForSelfSpouse(
        combined,
        combined.length - 1,
        nextRel
      );
      return {
        ...prev,
        members: synced,
      };
    });

    setExpandedMap((prev) => ({
      ...prev,
      [nextId]: true,
    }));
    clearError("members");
  };

  const handleRemoveMember = (targetIdx: number) => {
    setValues((prev) => {
      if (prev.members.length <= 1) return prev;
      const remaining = prev.members.filter((_, idx) => idx !== targetIdx);
      const hasHead = remaining.some((m) => m.is_head);
      if (!hasHead && remaining[0]) {
        remaining[0] = { ...remaining[0], is_head: true };
      }
      return { ...prev, members: remaining };
    });
    clearError("members");
  };

  const handleSetHead = (targetIndex: number) => {
    setValues((prev) => ({
      ...prev,
      members: prev.members.map((m, idx) => ({
        ...m,
        is_head: idx === targetIndex,
      })),
    }));
    clearError("members");
  };

  const handleMemberChange = (
    idx: number,
    patch: Partial<BajajFullMemberForm>
  ) => {
    const ridersData = ridersQuery.data ?? [];
    let instaCleared = false;

    setValues((prev) => {
      let next = [...prev.members];
      next[idx] = { ...next[idx], ...patch };

      if (patch.relation !== undefined) {
        const rel = normalizeBajajFullRelation(patch.relation);
        if (rel === "PROPOSER") {
          next[idx] = { ...next[idx], is_proposer: true };
          next = next.map((m, i) =>
            i === idx ? m : { ...m, is_proposer: false }
          );
        } else {
          next[idx] = { ...next[idx], is_proposer: false };
        }
        next = applyMarriedStatusForSelfSpouse(next, idx, rel);
      }

      const instaRider = ridersData.find((r) => r.flagKey === "instaShield");
      let nextPolicySelected = prev.selected_riders;
      let nextPolicyFlags = prev.rider_flags;

      if (instaRider) {
        // Clear policy-level Insta Shield if any member is > 55
        const anyOver55 = next.some(
          (m) => Number(m.age) > BAJAJ_FULL_LIMITS.INSTA_SHIELD_MAX_AGE
        );
        if (anyOver55 && nextPolicySelected.includes(instaRider.uuid)) {
          instaCleared = true;
          nextPolicySelected = nextPolicySelected.filter(
            (id) => id !== instaRider.uuid
          );
          nextPolicyFlags = syncBajajFullAddonFlags(
            nextPolicySelected,
            ridersData,
            nextPolicyFlags
          );
        }

        // Clear member-level Insta Shield if that member is > 55
        const memberOver55 =
          Number(next[idx].age) > BAJAJ_FULL_LIMITS.INSTA_SHIELD_MAX_AGE;
        if (
          memberOver55 &&
          next[idx].selected_riders.includes(instaRider.uuid)
        ) {
          instaCleared = true;
          const mSel = next[idx].selected_riders.filter(
            (id) => id !== instaRider.uuid
          );
          const mFlags = syncBajajFullAddonFlags(
            mSel,
            ridersData,
            next[idx].rider_flags
          );
          next[idx] = {
            ...next[idx],
            selected_riders: mSel,
            rider_flags: mFlags,
          };
        }
      }

      return {
        ...prev,
        selected_riders: nextPolicySelected,
        rider_flags: nextPolicyFlags,
        members: next,
      };
    });

    if (instaCleared) {
      toast.info(
        `Insta Shield rider unchecked because member age exceeds ${BAJAJ_FULL_LIMITS.INSTA_SHIELD_MAX_AGE} years.`
      );
    }

    clearError("members");
    Object.keys(patch).forEach((k) => clearError(`members.${idx}.${k}`));
  };

  const handleMemberRiderToggle = (idx: number, rider: BajajRiderOption) => {
    if (isLockedDefaultBajajFullRider(rider, isPlanNine)) return;
    const targetMember = values.members[idx];
    if (!targetMember) return;

    if (
      rider.flagKey === "instaShield" &&
      Number(targetMember.age) > BAJAJ_FULL_LIMITS.INSTA_SHIELD_MAX_AGE &&
      !targetMember.selected_riders.includes(rider.uuid)
    ) {
      toast.warning(
        `Insta Shield is not available for members older than ${BAJAJ_FULL_LIMITS.INSTA_SHIELD_MAX_AGE} years.`
      );
      return;
    }

    setValues((prev) => {
      const next = [...prev.members];
      const m = next[idx];
      if (!m) return prev;
      const exists = m.selected_riders.includes(rider.uuid);
      const nextSel = exists
        ? m.selected_riders.filter((id) => id !== rider.uuid)
        : [...m.selected_riders, rider.uuid];
      const nextFlags = syncBajajFullAddonFlags(
        nextSel,
        ridersQuery.data ?? [],
        m.rider_flags
      );
      next[idx] = {
        ...m,
        selected_riders: nextSel,
        rider_flags: nextFlags,
      };
      return { ...prev, members: next };
    });
  };

  const handleMemberMedicalChange = (
    idx: number,
    key: keyof BajajMedicalConditions,
    checked: boolean
  ) => {
    setValues((prev) => {
      const next = [...prev.members];
      const m = next[idx];
      if (!m) return prev;

      if (key === "noneOfTheAbove") {
        next[idx] = {
          ...m,
          medical_conditions: checked
            ? createDefaultMedicalConditions()
            : { ...m.medical_conditions, noneOfTheAbove: false },
        };
        return { ...prev, members: next };
      }

      const updatedMc: BajajMedicalConditions = {
        ...m.medical_conditions,
        [key]: checked,
      };
      const hasAny =
        updatedMc.asthma ||
        updatedMc.cholesterol ||
        updatedMc.hypertension ||
        updatedMc.diabetes ||
        updatedMc.obesity ||
        updatedMc.hypothyroidism;
      updatedMc.noneOfTheAbove = !hasAny;
      next[idx] = { ...m, medical_conditions: updatedMc };
      return { ...prev, members: next };
    });
  };

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const finalValues: BajajFullFormValues = {
      ...values,
      company_uuid: activeCompanyUuid,
      company_logo: values.company_logo || bajajCompany?.company_logo || "",
      category_uuid: activeCategoryUuid,
    };

    const validationErrors = BajajFormValidation(finalValues, {
      sumInsuredOptions,
    });

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setExpandedMap((prev) => {
        const nextExpanded = { ...prev };
        finalValues.members.forEach((m, idx) => {
          const hasMemberErr = Object.keys(validationErrors).some((k) =>
            k.startsWith(`members.${idx}.`)
          );
          if (hasMemberErr) nextExpanded[m.id] = true;
        });
        return nextExpanded;
      });

      const firstErr =
        Object.values(validationErrors)[0] ||
        "Please fix the highlighted validation errors.";
      toast.error(firstErr);
      scrollToFirstErrorField(validationErrors);
      return;
    }

    const subProductName =
      selectedSubProductObj?.sub_product_name ||
      finalValues.sub_plan ||
      "MHCP Plan 9";
    const productName =
      selectedProductObj?.product_name || "BAJAJ HEALTH CARE";
    const productCode = String(
      selectedProductObj?.raw?.product_code ||
        selectedProductObj?.raw?.code ||
        finalValues.product_code ||
        (finalValues.family_type === "FAMILY"
          ? BAJAJ_PRODUCT_CODES.FAMILY
          : BAJAJ_PRODUCT_CODES.INDIVIDUAL)
    );

    const payload = buildFullQuotationPayload(finalValues, {
      subProductName,
      productCode,
      subProductRaw: selectedSubProductObj?.raw,
      ridersList: ridersQuery.data ?? [],
      occupationsList: occupationsQuery.data ?? [],
      sumInsuredOptions,
      previousPayload: previousPayloadRef.current,
    });

    try {
      const result =
        isEditRestore && existingQuotationUuidRef.current
          ? await updateMutation.mutateAsync({
              quotationUuid: existingQuotationUuidRef.current,
              payload,
            })
          : await createMutation.mutateAsync(payload);

      const parsedQuote = parseBajajFullQuoteResponse(result.raw, finalValues);
      if (parsedQuote.errorMessage) {
        toast.error(parsedQuote.errorMessage);
        return;
      }

      const effectivePolicySi =
        finalValues.family_type === "FAMILY"
          ? finalValues.sum_insured
          : finalValues.members[0]?.sum_insured;

      const selectedRiderLabels = (ridersQuery.data ?? [])
        .filter((r) => {
          if (isHiddenBajajUiRider(r)) return false;
          if (!isPlanNine && isExternalMedicalAidRider(r)) return false;
          return (
            isLockedDefaultBajajFullRider(r, isPlanNine) ||
            finalValues.selected_riders.includes(r.uuid)
          );
        })
        .map((r) =>
          isExternalMedicalAidRider(r)
            ? `${r.name} (${formatExternalMedicalAidDisplay(effectivePolicySi)})`
            : r.name
        );

      saveBajajFullFormDraft({
        formData: finalValues,
        originalPayload: payload,
      });

      saveBajajFullPreviewSession({
        formData: finalValues,
        originalPayload: payload,
        quotationData: result.raw,
        parsedQuote,
        quotationUuid: result.uuid || existingQuotationUuidRef.current,
        uniqueCode: result.unique_code || parsedQuote.quotationNumber,
        quotationFile: result.quotationFile,
        sumInsuredOptions: sumInsuredQuery.data ?? [],
        subProducts: subProductsQuery.data ?? [],
        ridersList: ridersQuery.data ?? [],
        occupationsList: occupationsQuery.data ?? [],
        productName,
        productCode,
        subProductName,
        companyName:
          bajajCompany?.insurance_company_name ||
          "BAJAJ GENERAL INSURANCE COMPANY",
        companyLogo: bajajCompany?.company_logo || finalValues.company_logo,
        selectedRiderLabels,
        updatedAt: new Date().toISOString(),
      });

      toast.success(
        isEditRestore
          ? "Bajaj Full Quotation updated successfully!"
          : "Bajaj Full Quotation created successfully!"
      );
      router.push("/admin/quotation/full-quotations/bajaj/preview");
    } catch (err: any) {
      toast.error(err?.message || "Failed to generate Bajaj Full Quotation.");
    }
  };

  return (
    <div className="flex flex-col w-full">
      <BrandLoaderOverlay
        open={isSubmitting}
        text={
          isEditRestore
            ? "Updating Bajaj Full Quotation..."
            : "Generating Bajaj Full Quote..."
        }
        subtext="Connecting to Bajaj General Insurance engine for live underwriting, riders, BMI & taxes"
      />

      <PageHeader
        title="Bajaj Full Quotation"
        description="Comprehensive Bajaj General Insurance full quotation with automated pincode zone, riders, occupation & BMI calculation."
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Quote", href: "/admin/quotations" },
          {
            label: "Full Quotation",
            href: "/admin/quotations/full-quotations/create",
          },
          {
            label: "Bajaj",
            href: "/admin/quotations/full-quotations/create",
          },
          { label: "Health" },
        ]}
        badge={
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center rounded-md border border-[#BFDBFE] bg-[#EAF3FA] px-2.5 py-0.5 text-xs font-semibold text-[#205F99]">
              BAJAJ GENERAL INSURANCE
            </span>
            {isEditRestore && (
              <span className="inline-flex items-center rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                EDIT MODE
              </span>
            )}
          </div>
        }
        backButton={
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() =>
              router.push("/admin/quotations/full-quotations/create")
            }
            className="gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
        }
      />

      <div className="w-full px-3 pt-3 sm:px-4 sm:pt-4 2xl:px-6 2xl:pt-5">
        <QuotationLookupBar
          companyType="BAJAJ"
          onQuotationLoaded={handleQuotationLoaded}
        />
      </div>

      <form onSubmit={handleSubmit} className="w-full p-3 sm:p-4 2xl:p-6 space-y-3.5 sm:space-y-4 2xl:space-y-5">
        {/* 1. Business Type & Family Type */}
        <FormSectionCard
          title="1. Business & Family Configuration"
          description="Select policy business origin and individual vs family floater plan structure."
          icon={SlidersHorizontal}
          brandTone="blue"
        >
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4 items-stretch">
            <BajajBusinessTypeSection
              value={values.business_type}
              error={errors.business_type}
              onChange={handleBusinessTypeChange}
            />

            <BajajFamilyTypeSection
              value={values.family_type}
              error={errors.family_type}
              onChange={handleFamilyTypeChange}
            />
          </div>
        </FormSectionCard>

          {/* 2. Policy, Location, Plan 9 & Riders */}
          <BajajPolicyDetailsSection
            values={values}
            selectedSubProductName={selectedSubProductObj?.sub_product_name}
            selectedSubProductRaw={selectedSubProductObj?.raw}
            categoryOptions={categoryOptions}
            productOptions={productOptions}
            subProductOptions={subProductOptions}
            sumInsuredOptions={sumInsuredOptions}
            loadingCategories={categoriesQuery.isLoading}
            loadingProducts={productsQuery.isLoading}
            loadingSubProducts={subProductsQuery.isLoading}
            loadingSumInsured={sumInsuredQuery.isLoading}
            loadingPincode={isLoadingPincode}
            postOffices={postOffices}
            selectedPostOfficeIdx={selectedPostOfficeIdx}
            onSelectPostOffice={setSelectedPostOfficeIdx}
            riders={ridersQuery.data ?? []}
            loadingRiders={ridersQuery.isLoading}
            errors={errors}
            onCategoryChange={handleCategoryChange}
            onProductChange={handleProductChange}
            onSubProductChange={handleSubProductChange}
            onPincodeChange={handlePincodeChange}
            onDurationChange={handleDurationChange}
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
                rider_flags: {
                  ...(prev.rider_flags || {}),
                  [flagKey]: amount,
                },
              }))
            }
            onMedicalConditionChange={handleMedicalConditionChange}
          />

          {/* 3. Insured Members & Proposer Details */}
          <BajajQuotationMember
            familyType={values.family_type}
            isPlanNine={isPlanNine}
            selfCovered={values.selfcoveredflag}
            members={values.members}
            sumInsuredOptions={sumInsuredOptions}
            occupationOptions={occupationOptions}
            loadingSumInsured={sumInsuredQuery.isLoading}
            loadingOccupations={occupationsQuery.isLoading}
            riders={ridersQuery.data ?? []}
            expandedMap={expandedMap}
            errors={errors}
            onToggleSelfCovered={handleToggleSelfCovered}
            onAddMember={handleAddMember}
            onRemoveMember={handleRemoveMember}
            onToggleExpand={(id) =>
              setExpandedMap((prev) => ({
                ...prev,
                [id]: !(prev[id] ?? true),
              }))
            }
            onMemberChange={handleMemberChange}
            onMemberRiderToggle={handleMemberRiderToggle}
            onMemberMedicalChange={handleMemberMedicalChange}
            onSetHead={handleSetHead}
          />

          {/* 4. Actions */}
          <BajajFormActions
            isSubmitting={isSubmitting}
            isEditMode={isEditRestore}
            onCancel={() =>
              router.push("/admin/quotations/full-quotations/create")
            }
          />
        </form>
    </div>
  );
}
