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
import { PageHeader } from "@/components/layout/page-header";
import { GCQuickMemberCard } from "@/components/quotation/quick/gc/gc-quick-member-card";
import {
  buildGcQuickPayload,
  createEmptyGcMember,
  GC_DURATION_OPTIONS,
  validateGcQuickForm,
} from "@/components/quotation/quick/gc/gc-quick-validation";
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
import type {
  GCFamilyType,
  GCQuickFormValues,
  GCQuickMemberForm,
} from "@/types/quick-quotation";
import {
  ArrowLeft,
  Building2,
  Calculator,
  CalendarClock,
  HeartPulse,
  Plus,
  Shield,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import { toast } from "sonner";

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

  const [values, setValues] = useState<GCQuickFormValues>(createInitialValues);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [autoFillPending, setAutoFillPending] = useState(false);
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

  const selectedProductName = useMemo(() => {
    const found = (productsQuery.data ?? []).find(
      (p) => p.uuid === values.product_type
    );
    return found?.product_name || "";
  }, [productsQuery.data, values.product_type]);

  const isVarishthaBima = useMemo(() => {
    const upper = selectedProductName.toUpperCase();
    return upper.includes("VARISHTHA") || upper.includes("VARISHTA");
  }, [selectedProductName]);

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
    clearError("family_sum_insured");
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
    setValues((prev) => ({
      ...prev,
      product_type: val,
      cover_type: "",
      family_sum_insured: "",
      members: prev.members.map((m) => ({ ...m, sum_insured: "" })),
    }));
    clearError("product_type");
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
      nextMembers[idx] = { ...nextMembers[idx], ...patch };
      return { ...prev, members: nextMembers };
    });
    Object.keys(patch).forEach((k) => clearError(`members.${idx}.${k}`));
  };

  const handleAddMember = () => {
    setValues((prev) => ({
      ...prev,
      members: [
        ...prev.members,
        createEmptyGcMember(prev.members.length, prev.family_sum_insured),
      ],
    }));
  };

  const handleRemoveMember = (idx: number) => {
    setValues((prev) => {
      if (prev.members.length <= 1) return prev;
      return {
        ...prev,
        members: prev.members.filter((_, i) => i !== idx),
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const validationErrors = validateGcQuickForm(values, sumInsuredOptions);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      toast.error(
        Object.values(validationErrors)[0] ||
          "Please complete all highlighted required fields."
      );
      return;
    }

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

      <PageHeader
        title="Create Quick Quotation"
        description="Generate an instant Generali Central quote across family floater or individual coverage."
        breadcrumbs={[
          { label: "Home", href: paths.quotationHome },
          { label: "Quote", href: paths.companySelect },
          { label: "Generali Central Quick Quote" },
        ]}
        badge={
          <span className="inline-flex items-center rounded-md border border-[#FECDD3] bg-[#FDF2F4] px-2.5 py-0.5 text-xs font-semibold text-[#C83E4D]">
            GENERALI CENTRAL
          </span>
        }
        actions={
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => router.push(paths.companySelect)}
            className="gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
        }
      />

      {/* Form Body */}
      <form
        onSubmit={handleSubmit}
        className="w-full p-6 space-y-6"
      >
        {/* Section 1: Family Type */}
        <FormSectionCard
          title="1. Family Type"
          description="Select whether the policy covers an Individual or a Family Floater sharing total sum insured."
          icon={SlidersHorizontal}
        >
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/70 p-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3.5 shadow-2xs">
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
                    className="inline-flex items-start gap-3 cursor-pointer select-none"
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
                        "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                        active
                          ? "border-[#C83E4D]"
                          : "border-[#CBD5E1] hover:border-[#94A3B8]"
                      )}
                    >
                      {active && (
                        <span className="h-2.5 w-2.5 rounded-full bg-[#C83E4D]" />
                      )}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-[#173F5F]">
                        {opt.title}
                      </p>
                      <p className="text-xs text-[#64748B] mt-0.5">{opt.desc}</p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        </FormSectionCard>

        {/* Section 2: Company & Product */}
        <FormSectionCard
          title="2. Company & Product Selection"
          description="Insurance provider, product category, and plan selection."
          icon={Building2}
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <FormFieldLabel required>Insurance Company</FormFieldLabel>
              <Input
                disabled
                value={
                  generaliCompany?.insurance_company_name ||
                  "GENERALI CENTRAL INSURANCE COMPANY"
                }
                className="h-11 rounded-lg bg-slate-100 text-[#173F5F] font-semibold border-[#CBD5E1]"
              />
            </div>

            <div>
              <FormFieldLabel required>Product Category Name</FormFieldLabel>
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

            <div>
              <FormFieldLabel required>Product Name</FormFieldLabel>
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
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <FormFieldLabel required>Sub Product Name</FormFieldLabel>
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

            <div>
              <FormFieldLabel required>Pincode</FormFieldLabel>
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
                className="h-11 rounded-lg border-[#CBD5E1]"
              />
              <FormFieldError message={errors.pincode} />
            </div>

            <div>
              <FormFieldLabel required>Duration</FormFieldLabel>
              <AppSelect
                options={GC_DURATION_OPTIONS}
                value={values.duration}
                onChange={(val) =>
                  setValues((prev) => ({
                    ...prev,
                    duration: val as "1" | "2" | "3",
                  }))
                }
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
          >
            <div className="w-full sm:max-w-sm">
              <FormFieldLabel required>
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
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <div className="flex items-center gap-2.5">
                  <Shield className="h-4 w-4 text-[#C83E4D]" />
                  <div>
                    <p className="text-sm font-semibold text-[#173F5F]">
                      Opt Co-Payment Discount
                    </p>
                    <p className="text-xs text-[#64748B]">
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

              <div className="flex items-center justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
                <div className="flex items-center gap-2.5">
                  <HeartPulse className="h-4 w-4 text-[#C83E4D]" />
                  <div>
                    <p className="text-sm font-semibold text-[#173F5F]">
                      Medical Loading Option
                    </p>
                    <p className="text-xs text-[#64748B]">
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
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#173F5F] cursor-pointer select-none">
              <Checkbox
                checked={values.include_names}
                onCheckedChange={(checked) =>
                  setValues((prev) => ({
                    ...prev,
                    include_names: Boolean(checked),
                  }))
                }
              />
              Include Member Names
            </label>
            <Button
              type="button"
              variant="teal"
              size="sm"
              onClick={handleAddMember}
              className="gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Member
            </Button>
          </div>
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
          <FormFieldError message={errors.members} />
        </FormSectionCard>

        {/* Bottom Action Bar */}
        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          <Button
            type="button"
            variant="secondary"
            onClick={() => router.push(paths.companySelect)}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            isLoading={submitMutation.isPending}
            className="gap-2 bg-[#C83E4D] hover:bg-[#A32937] text-white font-semibold px-6"
          >
            <Calculator className="h-4 w-4" />
            Generate Quick Quotation
          </Button>
        </div>
      </form>
    </div>
  );
}
