"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { AppSelect, type AppSelectOption } from "@/components/ui/app-select";
import { BrandLoaderOverlay } from "@/components/ui/dual-ring-loader";
import {
  FormFieldError,
  FormFieldLabel,
  FormSectionCard,
} from "@/components/ui/form-primitives";
import { Breadcrumb } from "@/components/layout/breadcrumb";
import { GCQuickMemberCard } from "@/components/quotation/quick/gc/gc-quick-member-card";
import {
  buildGcQuickPayload,
  createEmptyGcMember,
  GC_DURATION_OPTIONS,
  isValidAgeBandForMember,
  isVarishthaProductName,
  validateGcQuickForm,
} from "@/components/quotation/quick/gc/gc-quick-validation";
import { FieldInfoTooltip } from "@/components/ui/field-info-tooltip";
import { useQuickQuotePaths } from "@/components/quotation/quick/quick-quote-paths";
import {
  parseGcQuickQuoteResponse,
  readGcFormDraft,
  readGcPreviewSession,
  saveGcFormDraft,
  saveGcPreviewSession,
  useCreateQuickQuotationMutation,
  useQuotationCategoriesQuery,
  useQuotationCompaniesQuery,
  useQuotationProductQuery,
  useQuotationSubProductQuery,
  useQuotationSumInsuredQuery,
} from "@/queries/quotation/quick-quotation.queries";
import { cn } from "@/lib/utils";
import {
  getGcQuickAutoFillValues,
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
  GCFamilyType,
  GCQuickFormValues,
  GCQuickMemberForm,
} from "@/types/quick-quotation";
import type { QuotationItem } from "@/types/quotation";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Calculator,
  CalendarClock,
  ChevronRight,
  HeartPulse,
  Plus,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import { toast } from "sonner";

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
      const focusable = el.querySelector<HTMLElement>(
        'input:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      focusable?.focus({ preventScroll: true });
    }
  });
}

function clearMemberRelatedErrors(
  prev: Record<string, string>
): Record<string, string> {
  const next: Record<string, string> = {};
  for (const [k, v] of Object.entries(prev)) {
    if (k === "members" || k.startsWith("members.")) continue;
    next[k] = v;
  }
  return next;
}

function reindexMemberErrorsOnRemove(
  prev: Record<string, string>,
  removedIdx: number
): Record<string, string> {
  const next: Record<string, string> = {};
  for (const [k, v] of Object.entries(prev)) {
    if (k === "members") continue;
    const match = /^members\.(\d+)\.(.+)$/.exec(k);
    if (!match) {
      next[k] = v;
      continue;
    }
    const idx = Number(match[1]);
    const field = match[2];
    if (idx < removedIdx) {
      next[k] = v;
    } else if (idx > removedIdx) {
      next[`members.${idx - 1}.${field}`] = v;
    }
  }
  return next;
}

function createInitialValues(): GCQuickFormValues {
  return {
    company_uuid: "",
    family_type: "FLOATER",
    main_product: "",
    product_type: "",
    cover_type: "",
    pincode: "",
    duration: "1",
    family_sum_insured: "",
    is_copay: false,
    medical_loading: false,
    include_names: false,
    zone: "Zone1",
    payment_frequency: "FULL",
    members: [createEmptyGcMember(0)],
  };
}

export function GCQuickQuotationFormClient({
  isPublicMode = false,
}: {
  isPublicMode?: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isEditRestore = searchParams.get("edit") === "1";
  const paths = useQuickQuotePaths(isPublicMode);
  const { isAuthenticated } = useAuth();
  const showLookupBar = !isPublicMode || isAuthenticated;

  const [values, setValues] = useState<GCQuickFormValues>(createInitialValues);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [autoFillPending, setAutoFillPending] = useState(false);
  const [lookupPendingTick, setLookupPendingTick] = useState(0);
  const pendingLookupRef = useRef<LookupPendingResolution | null>(null);
  const previousPayloadRef = useRef<Record<string, any> | null>(null);
  const didRestoreRef = useRef(false);

  // Restore saved form data without hitting DB when editing back from Preview
  useEffect(() => {
    if (didRestoreRef.current) return;
    didRestoreRef.current = true;

    const draft = readGcFormDraft();
    const preview = readGcPreviewSession();
    if (isEditRestore && (draft?.formData || preview?.formData)) {
      const restored = draft?.formData || preview?.formData;
      if (restored) {
        setValues(restored);
        previousPayloadRef.current =
          draft?.originalPayload || preview?.originalPayload || null;
        return;
      }
    }
  }, [isEditRestore]);

  const companiesQuery = useQuotationCompaniesQuery();
  const categoriesQuery = useQuotationCategoriesQuery();

  const generaliCompany = useMemo(
    () =>
      (companiesQuery.data ?? []).find((c) => c.isGenerali) ||
      (companiesQuery.data ?? [])[0] ||
      null,
    [companiesQuery.data]
  );

  // Auto-resolve Generali Central company UUID
  useEffect(() => {
    if (!generaliCompany) return;
    setValues((prev) =>
      prev.company_uuid ? prev : { ...prev, company_uuid: generaliCompany.uuid }
    );
  }, [generaliCompany]);

  // Auto-default Health category if creating fresh
  useEffect(() => {
    const cats = categoriesQuery.data ?? [];
    if (cats.length === 0) return;
    setValues((prev) => {
      if (prev.main_product) return prev;
      const healthCat = cats.find((c) =>
        c.product_category_name.toUpperCase().includes("HEALTH")
      );
      return healthCat ? { ...prev, main_product: healthCat.uuid } : prev;
    });
  }, [categoriesQuery.data]);

  const activeCompanyUuid = values.company_uuid || generaliCompany?.uuid || "";

  const productsQuery = useQuotationProductQuery(
    values.main_product,
    activeCompanyUuid
  );
  const subProductsQuery = useQuotationSubProductQuery(values.product_type);
  const sumInsuredQuery = useQuotationSumInsuredQuery(values.cover_type);

  const submitMutation = useCreateQuickQuotationMutation();

  const categoryOptions: AppSelectOption[] = useMemo(
    () =>
      (categoriesQuery.data ?? []).map((c) => ({
        label: c.product_category_name,
        value: c.uuid,
      })),
    [categoriesQuery.data]
  );

  const productOptions: AppSelectOption[] = useMemo(
    () =>
      (productsQuery.data ?? []).map((p) => ({
        label: p.product_name,
        value: p.uuid,
      })),
    [productsQuery.data]
  );

  const subProductOptions: AppSelectOption[] = useMemo(
    () =>
      (subProductsQuery.data ?? []).map((s) => ({
        label: s.sub_product_name,
        value: s.uuid,
      })),
    [subProductsQuery.data]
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
    id: "quick-quotation-gc",
    label: "Generali Central Quick Quote",
    onFill: () => {
      setValues((prev) =>
        getGcQuickAutoFillValues({
          current: prev,
          categoryOptions,
          productOptions,
          subProductOptions,
          sumInsuredOptions,
        })
      );
      setErrors({});
      setAutoFillPending(true);
      toast.success("Generali Central quick quotation auto-filled.");
    },
  });

  useEffect(() => {
    if (!autoFillPending) return;

    if (!values.main_product) {
      const nextCat = pickFirstOptionValue(categoryOptions, ["HEALTH"]);
      if (nextCat) {
        setValues((prev) => ({ ...prev, main_product: nextCat }));
      }
      return;
    }

    if (!values.product_type) {
      const nextProd = pickFirstOptionValue(productOptions, [
        "FG HEALTH ABSOLUTE",
        "HEALTH ABSOLUTE",
      ]);
      if (nextProd) {
        setValues((prev) => ({ ...prev, product_type: nextProd }));
      }
      return;
    }

    if (!values.cover_type) {
      const nextCover = pickFirstOptionValue(subProductOptions, ["PLATINUM"]);
      if (nextCover) {
        setValues((prev) => ({ ...prev, cover_type: nextCover }));
      }
      return;
    }

    if (!values.family_sum_insured) {
      const nextSi = pickPreferredSumInsured(sumInsuredOptions);
      if (nextSi) {
        setValues((prev) => ({
          ...prev,
          family_sum_insured: nextSi,
          members: prev.members.map((m) => ({ ...m, sum_insured: nextSi })),
        }));
        setAutoFillPending(false);
      }
      return;
    }

    setAutoFillPending(false);
  }, [
    autoFillPending,
    categoryOptions,
    productOptions,
    subProductOptions,
    sumInsuredOptions,
    values.main_product,
    values.product_type,
    values.cover_type,
    values.family_sum_insured,
  ]);

  const handleQuotationLoaded = (quotation: QuotationItem) => {
    const mapped = mapLookupToQuickForm(quotation, {
      targetCompany: "GENERALI_CENTRAL",
      current: values,
      categories: categoriesQuery.data ?? [],
      products: productsQuery.data ?? [],
      subProducts: subProductsQuery.data ?? [],
      sumInsuredOptions: sumInsuredQuery.data ?? [],
    });

    setValues(mapped.values);
    setErrors({});
    pendingLookupRef.current = mapped.pending;
    setLookupPendingTick((t) => t + 1);
  };

  useEffect(() => {
    const pending = pendingLookupRef.current;
    if (!pending) return;

    if (!values.main_product && categoryOptions.length > 0) {
      const nextCat =
        matchOptionUuidByName(
          categoryOptions.map((c) => ({ uuid: c.value, label: c.label })),
          pending.targetCategoryName || "HEALTH"
        ) || pickFirstOptionValue(categoryOptions, ["HEALTH"]);
      if (nextCat) {
        setValues((prev) => ({ ...prev, main_product: nextCat }));
      }
      return;
    }

    if (values.main_product && productOptions.length > 0 && !values.product_type) {
      const nextProd =
        (pending.sameCompany
          ? matchOptionUuidByName(
              productOptions.map((p) => ({ uuid: p.value, label: p.label })),
              pending.targetProductName
            )
          : "") ||
        pickFirstOptionValue(productOptions, [
          "FG HEALTH ABSOLUTE",
          "HEALTH ABSOLUTE",
        ]);
      if (nextProd) {
        setValues((prev) => ({ ...prev, product_type: nextProd }));
      }
      return;
    }

    if (values.product_type && subProductOptions.length > 0 && !values.cover_type) {
      const nextCover =
        (pending.sameCompany
          ? matchOptionUuidByName(
              subProductOptions.map((s) => ({ uuid: s.value, label: s.label })),
              pending.targetSubProductName
            )
          : "") || pickFirstOptionValue(subProductOptions, ["PLATINUM"]);
      if (nextCover) {
        setValues((prev) => ({ ...prev, cover_type: nextCover }));
      }
      return;
    }

    const loadedSi = sumInsuredQuery.data ?? [];
    if (values.cover_type && loadedSi.length > 0) {
      const resolvedSi = pending.targetSumInsured
        ? matchSumInsuredOption(loadedSi, pending.targetSumInsured)
        : pickPreferredSumInsured(sumInsuredOptions);
      if (resolvedSi && !values.family_sum_insured) {
        setValues((prev) => ({
          ...prev,
          family_sum_insured: resolvedSi,
          members: prev.members.map((m, idx) => {
            const memberTarget = pending.targetMemberSumInsureds?.[idx];
            const mSi =
              prev.family_type === "FLOATER"
                ? resolvedSi
                : memberTarget
                  ? matchSumInsuredOption(loadedSi, memberTarget)
                  : resolvedSi;
            return { ...m, sum_insured: mSi || resolvedSi };
          }),
        }));
      }
      pendingLookupRef.current = null;
    }
  }, [
    lookupPendingTick,
    categoryOptions,
    productOptions,
    subProductOptions,
    sumInsuredOptions,
    sumInsuredQuery.data,
    values.main_product,
    values.product_type,
    values.cover_type,
    values.family_sum_insured,
  ]);

  const selectedProductName = useMemo(() => {
    const found = (productsQuery.data ?? []).find(
      (p) => p.uuid === values.product_type
    );
    return found?.product_name || "";
  }, [productsQuery.data, values.product_type]);

  const isVarishthaBima = useMemo(
    () => isVarishthaProductName(selectedProductName),
    [selectedProductName]
  );

  const clearError = (key: string) => {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleFamilyTypeChange = (nextType: GCFamilyType) => {
    setValues((prev) => {
      if (nextType === "FLOATER") {
        const primarySi =
          prev.family_sum_insured || prev.members[0]?.sum_insured || "";
        return {
          ...prev,
          family_type: nextType,
          family_sum_insured: primarySi,
          members: prev.members.map((m) => ({ ...m, sum_insured: primarySi })),
        };
      }
      return { ...prev, family_type: nextType };
    });
    setErrors((prev) => {
      const next = clearMemberRelatedErrors(prev);
      delete next.family_type;
      delete next.family_sum_insured;
      return next;
    });
  };

  const handleCategoryChange = (val: string) => {
    setValues((prev) => ({
      ...prev,
      main_product: val,
      product_type: "",
      cover_type: "",
      family_sum_insured: "",
      members: prev.members.map((m) => ({ ...m, sum_insured: "" })),
    }));
    clearError("main_product");
  };

  const handleProductChange = (val: string) => {
    const nextProd = (productsQuery.data ?? []).find((p) => p.uuid === val);
    const nextIsVarishtha = isVarishthaProductName(nextProd?.product_name);

    setValues((prev) => ({
      ...prev,
      product_type: val,
      cover_type: "",
      family_sum_insured: "",
      members: prev.members.map((m) => {
        const nextRelation =
          nextIsVarishtha &&
          m.relation &&
          m.relation !== "SELF" &&
          m.relation !== "SPOU"
            ? ""
            : m.relation;
        const nextAge = isValidAgeBandForMember(
          nextRelation,
          m.age,
          nextIsVarishtha
        )
          ? m.age
          : "";
        return {
          ...m,
          relation: nextRelation,
          age: nextAge,
          sum_insured: "",
        };
      }),
    }));
    setErrors((prev) => {
      const next = clearMemberRelatedErrors(prev);
      delete next.product_type;
      delete next.cover_type;
      delete next.family_sum_insured;
      return next;
    });
  };

  const handleSubProductChange = (val: string) => {
    setValues((prev) => ({
      ...prev,
      cover_type: val,
      family_sum_insured: "",
      members: prev.members.map((m) => ({ ...m, sum_insured: "" })),
    }));
    clearError("cover_type");
  };

  const handleFamilySumInsuredChange = (val: string) => {
    setValues((prev) => ({
      ...prev,
      family_sum_insured: val,
      members: prev.members.map((m) => ({ ...m, sum_insured: val })),
    }));
    clearError("family_sum_insured");
  };

  const handleMemberChange = (
    idx: number,
    patch: Partial<GCQuickMemberForm>
  ) => {
    setValues((prev) => {
      const nextMembers = [...prev.members];
      const current = nextMembers[idx];
      if (!current) return prev;

      const updatedMember: GCQuickMemberForm = { ...current, ...patch };
      if (
        patch.relation !== undefined &&
        patch.age === undefined &&
        !isValidAgeBandForMember(
          patch.relation,
          current.age,
          isVarishthaBima
        )
      ) {
        updatedMember.age = "";
      }

      nextMembers[idx] = updatedMember;
      return { ...prev, members: nextMembers };
    });

    setErrors((prev) => {
      const next = { ...prev };
      delete next.members;
      Object.keys(patch).forEach((k) => {
        delete next[`members.${idx}.${k}`];
      });
      if (patch.relation !== undefined) {
        delete next[`members.${idx}.age`];
      }
      return next;
    });
  };

  const handleAddMember = () => {
    if (isVarishthaBima && values.members.length >= 2) {
      toast.error(
        "Maximum 2 members (Self & Spouse) are allowed for FG Varishtha Bima."
      );
      return;
    }

    setValues((prev) => ({
      ...prev,
      members: [
        ...prev.members,
        createEmptyGcMember(
          prev.members.length,
          prev.family_sum_insured,
          isVarishthaBima ? "SPOU" : undefined
        ),
      ],
    }));
    clearError("members");
  };

  const handleRemoveMember = (idx: number) => {
    if (values.members.length <= 1) return;
    setValues((prev) => {
      if (prev.members.length <= 1) return prev;
      return {
        ...prev,
        members: prev.members.filter((_, i) => i !== idx),
      };
    });
    setErrors((prev) => reindexMemberErrorsOnRemove(prev, idx));
  };

  const validateForm = (): boolean => {
    const validationErrors = validateGcQuickForm(
      {
        ...values,
        company_uuid: activeCompanyUuid,
      },
      sumInsuredOptions,
      {
        isVarishthaBima,
        selectedProductName,
      }
    );

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      const firstErrorMessage =
        Object.values(validationErrors)[0] ||
        "Please complete all highlighted required fields.";
      toast.error(firstErrorMessage);
      scrollToFirstErrorField(validationErrors);
      return false;
    }

    setErrors({});
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    const selectedSubProductName =
      (subProductsQuery.data ?? []).find((s) => s.uuid === values.cover_type)
        ?.sub_product_name || "";

    const payload = buildGcQuickPayload(
      {
        ...values,
        company_uuid: activeCompanyUuid,
      },
      selectedSubProductName,
      previousPayloadRef.current,
      { isVarishthaBima }
    );

    try {
      const rawResponse = await submitMutation.mutateAsync(payload);
      const parsedQuote = parseGcQuickQuoteResponse(rawResponse);

      if (parsedQuote.errorMsg) {
        toast.error(parsedQuote.errorMsg);
        return;
      }

      const nextFormValues: GCQuickFormValues = {
        ...values,
        company_uuid: activeCompanyUuid,
      };

      saveGcFormDraft({
        formData: nextFormValues,
        originalPayload: payload,
      });

      saveGcPreviewSession({
        formData: nextFormValues,
        originalPayload: payload,
        quotationData: rawResponse,
        parsedQuote,
        sumInsuredOptions: sumInsuredQuery.data ?? [],
        subProducts: subProductsQuery.data ?? [],
        coverType: values.cover_type,
        productName: selectedProductName || "GENERALI CENTRAL HEALTH",
        companyName:
          generaliCompany?.insurance_company_name ||
          "GENERALI CENTRAL INSURANCE COMPANY",
        companyLogo: generaliCompany?.company_logo,
        updatedAt: new Date().toISOString(),
      });

      toast.success("Quick quotation calculated successfully!");
      router.push(paths.gcPreview);
    } catch (err: any) {
      toast.error(
        err?.message || "Failed to generate Generali Central quotation."
      );
    }
  };

  return (
    <div className="flex flex-col w-full">
      <BrandLoaderOverlay
        open={submitMutation.isPending}
        text="Calculating Generali Central Quote..."
        subtext="Computing age bands, floater discounts, loadings & GST"
      />

      {/* Generali Central Brand Header */}
      <div className="px-3 pt-3 sm:px-4 sm:pt-4 2xl:px-6 2xl:pt-5 space-y-2.5 sm:space-y-3">
        <div className="flex items-center justify-between gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => router.push(paths.companySelect)}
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
                    { label: "Generali Central" },
                  ]
                : [
                    { label: "Dashboard", href: "/dashboard" },
                    { label: "Quote", href: "/admin/quotations" },
                    { label: "Quick Quotation", href: paths.companySelect },
                    { label: "Generali Central" },
                  ]
            }
          />
        </div>

        <section className="rounded-2xl bg-gradient-to-r from-[#C83E4D] via-[#BA3241] to-[#9F2432] px-4 py-3.5 sm:px-5 sm:py-4 2xl:px-6 2xl:py-5 text-white shadow-sm">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-base sm:text-lg 2xl:text-xl font-bold tracking-tight">
              {isEditRestore
                ? "Edit Quick Quotation"
                : "Create Quick Quotation"}
            </h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              <ShieldCheck className="h-3 w-3" />
              GENERALI CENTRAL
            </span>
            {isEditRestore && (
              <span className="rounded-full bg-[#FACC15] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#173F5F]">
                EDIT MODE
              </span>
            )}
          </div>
          <p className="mt-1 text-[11.5px] sm:text-xs text-white/90">
            Generate an instant Generali Central quote across family floater or individual coverage.
          </p>
        </section>
      </div>

      {showLookupBar && (
        <div className="w-full px-3 pt-3 sm:px-4 sm:pt-4 2xl:px-6 2xl:pt-5">
          <QuotationLookupBar
            companyType="GENERALI_CENTRAL"
            onQuotationLoaded={handleQuotationLoaded}
          />
        </div>
      )}

      {/* Form Body */}
      <form
        onSubmit={handleSubmit}
        className="w-full p-3 sm:p-4 2xl:p-6 space-y-3.5 sm:space-y-4 2xl:space-y-5"
      >
        {/* Section 1: Family Type */}
        <FormSectionCard
          title="1. Family Type"
          description="Select whether the policy covers an Individual or a Family Floater sharing total sum insured."
          icon={SlidersHorizontal}
          brandTone="crimson"
        >
          <div data-error-key="family_type">
            <FormFieldLabel
              required
              tooltip="Floater requires at least 2 members (including Self) sharing one Sum Insured. Individual requires a separate Sum Insured per member."
              tooltipLabel="Family type validation rules"
            >
              Coverage Type
            </FormFieldLabel>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3.5">
              {(
                [
                  {
                    id: "FLOATER",
                    title: "Family Floater",
                    desc: "Shared sum insured across all covered family members.",
                  },
                  {
                    id: "INDIVIDUAL",
                    title: "Individual Coverage",
                    desc: "Separate sum insured amount chosen per member.",
                  },
                ] as const
              ).map((opt) => {
                const active = values.family_type === opt.id;
                return (
                  <label
                    key={opt.id}
                    className={cn(
                      "inline-flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 sm:px-4 sm:py-3 bg-[var(--surface)] transition-colors cursor-pointer select-none",
                      active
                        ? "border-[#C83E4D]"
                        : "border-[var(--border)] hover:border-[#CBD5E1]"
                    )}
                  >
                    <input
                      type="radio"
                      name="gc_family_type"
                      checked={active}
                      onChange={() => handleFamilyTypeChange(opt.id)}
                      className="sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={cn(
                        "mt-0.5 flex h-4 w-4 sm:h-5 sm:w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                        active
                          ? "border-[#C83E4D]"
                          : "border-[#CBD5E1] hover:border-[#94A3B8]"
                      )}
                    >
                      {active && (
                        <span className="h-2 w-2 sm:h-2.5 sm:w-2.5 rounded-full bg-[#C83E4D]" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                        {opt.title}
                      </p>
                      <p className="text-[11px] sm:text-xs text-[var(--text-secondary)] mt-0.5 leading-snug">
                        {opt.desc}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
            <FormFieldError message={errors.family_type} />
          </div>
        </FormSectionCard>

        {/* Section 2: Company & Product */}
        <FormSectionCard
          title="2. Company & Product Selection"
          description="Insurance provider, product category, and plan selection."
          icon={Building2}
          brandTone="crimson"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
            <div data-error-key="company_uuid">
              <FormFieldLabel
                required
                tooltip="Required. Automatically resolved to Generali Central Insurance Company for this quote."
                tooltipLabel="Insurance company info"
              >
                Insurance Company
              </FormFieldLabel>
              <Input
                disabled
                value={
                  generaliCompany?.insurance_company_name ||
                  "GENERALI CENTRAL INSURANCE COMPANY"
                }
                className={cn(
                  "h-11 rounded-lg border-[var(--input-border)] bg-[var(--surface-muted)] text-[var(--text-primary)] font-semibold",
                  errors.company_uuid && "border-[var(--error)]"
                )}
              />
              <FormFieldError message={errors.company_uuid} />
            </div>

            <div data-error-key="main_product">
              <FormFieldLabel
                required
                tooltip="Required. Select a product category (e.g., Health) to load available Generali Central plans."
                tooltipLabel="Product category validation rules"
              >
                Product Category Name
              </FormFieldLabel>
              <AppSelect
                options={categoryOptions}
                value={values.main_product}
                onChange={handleCategoryChange}
                placeholder="Select Category"
                isLoading={categoriesQuery.isLoading}
                error={Boolean(errors.main_product)}
              />
              <FormFieldError message={errors.main_product} />
            </div>

            <div data-error-key="product_type">
              <FormFieldLabel
                required
                tooltip="Required. FG Varishtha Bima restricts members to Self (60+ yrs) and Spouse (maximum 2 members)."
                tooltipLabel="Product name validation rules"
              >
                Product Name
              </FormFieldLabel>
              <AppSelect
                options={productOptions}
                value={values.product_type}
                onChange={handleProductChange}
                placeholder={
                  values.main_product
                    ? "Select Product"
                    : "Select Category First"
                }
                disabled={!values.main_product}
                isLoading={productsQuery.isLoading}
                error={Boolean(errors.product_type)}
              />
              <FormFieldError message={errors.product_type} />
            </div>
          </div>
        </FormSectionCard>

        {/* Section 3: Cover Type & Tenure */}
        <FormSectionCard
          title="3. Cover Type & Tenure"
          description="Plan variant, delivery pincode, and policy duration."
          icon={CalendarClock}
          brandTone="crimson"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
            <div data-error-key="cover_type">
              <FormFieldLabel
                required
                tooltip="Required. Select the sub-product / cover variant to load eligible Sum Insured amounts."
                tooltipLabel="Sub product validation rules"
              >
                Sub Product Name
              </FormFieldLabel>
              <AppSelect
                options={subProductOptions}
                value={values.cover_type}
                onChange={handleSubProductChange}
                placeholder={
                  values.product_type
                    ? "Select Sub Product"
                    : "Select Product First"
                }
                disabled={!values.product_type}
                isLoading={subProductsQuery.isLoading}
                error={Boolean(errors.cover_type)}
              />
              <FormFieldError message={errors.cover_type} />
            </div>

            <div data-error-key="pincode">
              <FormFieldLabel
                required
                tooltip="Required. Enter a valid 6-digit Indian postal pincode (cannot start with 0, e.g., 380015)."
                tooltipLabel="Pincode validation rules"
              >
                Pincode
              </FormFieldLabel>
              <Input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={values.pincode}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, "").slice(0, 6);
                  setValues((prev) => ({ ...prev, pincode: digits }));
                  clearError("pincode");
                }}
                placeholder="Enter 6-digit pincode"
                className={cn(
                  "h-11 rounded-lg border-[#CBD5E1]",
                  errors.pincode && "border-[var(--error)]"
                )}
              />
              <FormFieldError message={errors.pincode} />
            </div>

            <div data-error-key="duration">
              <FormFieldLabel
                required
                tooltip="Required. Choose a policy tenure of 1, 2, or 3 years."
                tooltipLabel="Duration validation rules"
              >
                Duration
              </FormFieldLabel>
              <AppSelect
                options={GC_DURATION_OPTIONS}
                value={values.duration}
                onChange={(val) => {
                  setValues((prev) => ({
                    ...prev,
                    duration: val as "1" | "2" | "3",
                  }));
                  clearError("duration");
                }}
                placeholder="Select Duration"
                searchable={false}
                error={Boolean(errors.duration)}
              />
              <FormFieldError message={errors.duration} />
            </div>
          </div>
        </FormSectionCard>

        {/* Section 4: Family Sum Insured (FLOATER Only) */}
        {values.family_type === "FLOATER" && (
          <FormSectionCard
            title="4. Family Sum Insured"
            description="Shared coverage pool applied across all family members."
            icon={Shield}
            brandTone="crimson"
          >
            <div className="w-full sm:max-w-sm" data-error-key="family_sum_insured">
              <FormFieldLabel
                required
                tooltip="Required for Family Floater. The selected Sum Insured is shared across all covered family members."
                tooltipLabel="Family sum insured validation rules"
              >
                Total Coverage Amount (Shared by All Members)
              </FormFieldLabel>
              <AppSelect
                options={sumInsuredOptions}
                value={values.family_sum_insured}
                onChange={handleFamilySumInsuredChange}
                placeholder={
                  values.cover_type
                    ? "Select Coverage Amount"
                    : "Select Sub Product First"
                }
                disabled={!values.cover_type}
                isLoading={sumInsuredQuery.isLoading}
                error={Boolean(errors.family_sum_insured)}
              />
              <FormFieldError message={errors.family_sum_insured} />
            </div>
          </FormSectionCard>
        )}

        {/* Section 5: Varishta Bima Co-Payment & Medical Loading Toggles */}
        {isVarishthaBima && (
          <FormSectionCard
            title="Varishtha Bima Plan Options"
            description="Optional co-payment and pre-existing medical loading preferences for FG Varishtha Bima."
            icon={HeartPulse}
            brandTone="crimson"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 sm:p-4">
                <div className="flex items-center gap-2.5">
                  <Shield className="h-4 w-4 text-[#C83E4D]" />
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      Opt Co-Payment Discount
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Apply deductible / co-payment option (`is_copay`)
                    </p>
                  </div>
                </div>
                <Switch
                  checked={values.is_copay}
                  onCheckedChange={(checked) =>
                    setValues((prev) => ({ ...prev, is_copay: checked }))
                  }
                />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 sm:p-4">
                <div className="flex items-center gap-2.5">
                  <HeartPulse className="h-4 w-4 text-[#C83E4D]" />
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-primary)]">
                      Medical Loading Option
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Include medical loading assessment (`medical_loading`)
                    </p>
                  </div>
                </div>
                <Switch
                  checked={values.medical_loading}
                  onCheckedChange={(checked) =>
                    setValues((prev) => ({ ...prev, medical_loading: checked }))
                  }
                />
              </div>
            </div>
          </FormSectionCard>
        )}

        {/* Section 6: Insured Members */}
        <FormSectionCard
          title="Members Details"
          description="Configure insured member age bands and family relations."
          icon={Users}
          brandTone="crimson"
        >
          <div className="mb-3.5 sm:mb-4 flex flex-nowrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 sm:px-4 py-2.5">
            <div className="inline-flex items-center gap-1.5 min-w-0">
              <label className="inline-flex items-center gap-2 text-[11.5px] sm:text-xs font-semibold text-[var(--text-primary)] cursor-pointer select-none min-w-0">
                <Checkbox
                  checked={values.include_names}
                  onCheckedChange={(checked) => {
                    const nextChecked = Boolean(checked);
                    setValues((prev) => ({
                      ...prev,
                      include_names: nextChecked,
                    }));
                    if (!nextChecked) {
                      setErrors((prev) => {
                        const next = { ...prev };
                        Object.keys(next).forEach((k) => {
                          if (/^members\.\d+\.name$/.test(k)) delete next[k];
                        });
                        return next;
                      });
                    }
                  }}
                  className="border-[#C83E4D]/60 data-[state=checked]:bg-[#C83E4D] data-[state=checked]:border-[#C83E4D] shrink-0"
                />
                <span className="truncate">Include Member Names</span>
              </label>
              <FieldInfoTooltip
                title="Include Member Names"
                content="When checked, every member's name becomes required (minimum 3 characters, letters and spaces only)."
                ariaLabel="Include member names validation info"
                brandTone="crimson"
              />
            </div>

            <div className="inline-flex items-center gap-1.5 shrink-0">
              <FieldInfoTooltip
                title="Adding Members"
                content={
                  isVarishthaBima
                    ? "FG Varishtha Bima supports at most 2 members (Self 60+ yrs & Spouse)."
                    : values.family_type === "FLOATER"
                      ? "Family Floater requires at least 2 members (including Self)."
                      : "Add another insured member. Floater or multi-member quotes require Self."
                }
                ariaLabel="Member limit validation info"
                brandTone="crimson"
              />
              <Button
                type="button"
                variant="crimson"
                size="sm"
                disabled={isVarishthaBima && values.members.length >= 2}
                onClick={handleAddMember}
                className="h-8 px-2.5 sm:px-3 text-[11.5px] sm:text-xs gap-1 sm:gap-1.5 font-semibold shadow-2xs shrink-0 whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5 shrink-0" />
                Add Member
              </Button>
            </div>
          </div>

          {errors.members && (
            <div
              data-error-key="members"
              role="alert"
              className="mb-3.5 flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-[#C83E4D] dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errors.members}</span>
            </div>
          )}

          <div className="relative space-y-4">
            <AnimatePresence mode="popLayout" initial={false}>
              {values.members
                .map((member, idx) => ({ member, idx }))
                .reverse()
                .map(({ member, idx }) => (
                  <motion.div
                    key={member.id}
                    layout
                    initial={{ opacity: 0, y: -12, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{
                      opacity: 0,
                      scale: 0.9,
                      y: 18,
                      transition: {
                        duration: 0.36,
                        ease: [0.4, 0, 0.2, 1],
                      },
                    }}
                    transition={{
                      duration: 0.32,
                      ease: [0.22, 1, 0.36, 1],
                      layout: {
                        duration: 0.36,
                        ease: [0.22, 1, 0.36, 1],
                      },
                    }}
                    style={{ transformOrigin: "center top" }}
                  >
                    <GCQuickMemberCard
                      member={member}
                      index={idx}
                      totalMembers={values.members.length}
                      familyType={values.family_type}
                      includeNames={values.include_names}
                      isVarishthaBima={isVarishthaBima}
                      coverSelected={Boolean(values.cover_type)}
                      sumInsuredOptions={sumInsuredOptions}
                      isLoadingSumInsured={sumInsuredQuery.isLoading}
                      errors={errors}
                      onChange={handleMemberChange}
                      onRemove={handleRemoveMember}
                    />
                  </motion.div>
                ))}
            </AnimatePresence>
          </div>
        </FormSectionCard>

        {/* Bottom Action Bar */}
        <div className="flex flex-row items-center justify-end gap-2.5 sm:gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 sm:px-5 sm:py-3.5 shadow-2xs">
          <Button
            type="button"
            variant="secondary"
            onClick={() => router.push(paths.companySelect)}
            className="flex-1 sm:flex-none sm:min-w-[120px]"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="crimson"
            isLoading={submitMutation.isPending}
            className="flex-1 sm:flex-none gap-2 font-semibold px-4 sm:px-6"
          >
            <Calculator className="h-4 w-4 shrink-0" />
            <span className="sm:hidden">Generate Quote</span>
            <span className="hidden sm:inline">Generate Quick Quotation</span>
          </Button>
        </div>
      </form>
    </div>
  );
}
