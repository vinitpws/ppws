"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { AppSelect, type AppSelectOption } from "@/components/ui/app-select";
import { BrandLoaderOverlay } from "@/components/ui/dual-ring-loader";
import { FormFieldLabel, FormSectionCard } from "@/components/ui/form-primitives";
import { PageHeader } from "@/components/layout/page-header";
import {
  BAJAJ_BUSINESS_TYPES,
  BajajQuickValidation,
  buildQuickQuotationPayload,
  createEmptyBajajMember,
} from "@/components/quotation/quick/bajaj/bajaj-quick-validation";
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
import type {
  BajajFamilyType,
  BajajQuickFormValues,
  BajajQuickMemberForm,
  BajajRiderOption,
} from "@/types/quick-quotation";
import { ArrowLeft, Calculator, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";

function createInitialBajajValues(): BajajQuickFormValues {
  return {
    company_uuid: "",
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
    sum_insured: "",
    members: [createEmptyBajajMember(0)],
    selected_riders: [],
    rider_flags: {},
  };
}

export function BajajQuickQuotationFormClient({
  isPublicMode = false,
}: {
  isPublicMode?: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isEditRestore = searchParams.get("edit") === "1";
  const paths = useQuickQuotePaths(isPublicMode);

  const [values, setValues] = useState<BajajQuickFormValues>(
    createInitialBajajValues
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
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
        setValues(restored);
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
  const pincodeQuery = useBajajPincode(values.pincode);
  const ridersQuery = useBajajRiders(values.sub_product_uuid);
  const submitMutation = useCreateQuickQuotationMutation();

  // Auto-populate city, state, zone from Bajaj pincode lookup
  useEffect(() => {
    if (!pincodeQuery.data) return;
    setValues((prev) => ({
      ...prev,
      city: pincodeQuery.data.city || prev.city,
      state: pincodeQuery.data.state || prev.state,
      zone: pincodeQuery.data.zone || prev.zone,
    }));
  }, [pincodeQuery.data]);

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

  const sumInsuredOptions: AppSelectOption[] = useMemo(
    () =>
      (sumInsuredQuery.data ?? []).map((si) => ({
        label: si.label,
        value: si.value,
      })),
    [sumInsuredQuery.data]
  );

  const clearError = (key: string) => {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleFamilyTypeChange = (nextType: BajajFamilyType) => {
    setValues((prev) => {
      if (nextType === "FAMILY") {
        const si = prev.sum_insured || prev.members[0]?.sum_insured || "";
        return {
          ...prev,
          family_type: nextType,
          sum_insured: si,
          members: prev.members.map((m) => ({ ...m, sum_insured: si })),
        };
      }
      return { ...prev, family_type: nextType };
    });
    clearError("sum_insured");
  };

  const handleProductChange = (uuid: string) => {
    setValues((prev) => ({
      ...prev,
      product_uuid: uuid,
      sub_product_uuid: "",
      sum_insured: "",
      selected_riders: [],
      rider_flags: {},
      members: prev.members.map((m) => ({ ...m, sum_insured: "" })),
    }));
    clearError("product_uuid");
  };

  const handleSubProductChange = (uuid: string) => {
    setValues((prev) => ({
      ...prev,
      sub_product_uuid: uuid,
      sum_insured: "",
      selected_riders: [],
      rider_flags: {},
      members: prev.members.map((m) => ({ ...m, sum_insured: "" })),
    }));
    clearError("sub_product_uuid");
  };

  const handleToggleRider = (rider: BajajRiderOption) => {
    setValues((prev) => {
      const exists = prev.selected_riders.includes(rider.uuid);
      const nextSelected = exists
        ? prev.selected_riders.filter((id) => id !== rider.uuid)
        : [...prev.selected_riders, rider.uuid];

      const nextFlags = { ...(prev.rider_flags || {}) };
      if (exists) {
        nextFlags[rider.flagKey] = "N";
      } else {
        nextFlags[rider.flagKey] = rider.sum_insured || "Y";
      }

      return {
        ...prev,
        selected_riders: nextSelected,
        rider_flags: nextFlags,
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const validationErrors = BajajQuickValidation(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      toast.error("Please complete all highlighted required fields.");
      return;
    }

    const finalValues: BajajQuickFormValues = {
      ...values,
      company_uuid: activeCompanyUuid,
      category_uuid: activeCategoryUuid,
    };

    const payload = buildQuickQuotationPayload(
      finalValues,
      previousPayloadRef.current
    );

    try {
      const rawResponse = await submitMutation.mutateAsync(payload);
      const parsedQuote = parseBajajQuickQuoteResponse(rawResponse);

      if (parsedQuote.errorMessage) {
        toast.error(parsedQuote.errorMessage);
        return;
      }

      const productName =
        (productsQuery.data ?? []).find((p) => p.uuid === values.product_uuid)
          ?.product_name || "BAJAJ HEALTH PLAN";
      const subProductName =
        (subProductsQuery.data ?? []).find(
          (s) => s.uuid === values.sub_product_uuid
        )?.sub_product_name || "PLAN";

      const selectedRiderLabels = (ridersQuery.data ?? [])
        .filter((r) => values.selected_riders.includes(r.uuid))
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
        subProductName,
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
        subtext="Connecting to Bajaj Allianz engine for live base premium & loadings"
      />

      <PageHeader
        title="Bajaj Quick Quotation"
        description="Instant Bajaj Allianz quotation with automated pincode zone & rider calculation."
        breadcrumbs={[
          { label: "Home", href: paths.quotationHome },
          { label: "Quote", href: paths.companySelect },
          { label: "Bajaj Quick Quote" },
        ]}
        badge={
          <span className="inline-flex items-center rounded-md border border-[#BFDBFE] bg-[#EAF3FA] px-2.5 py-0.5 text-xs font-semibold text-[#205F99]">
            BAJAJ ALLIANZ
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

      {/* Form Container */}
      <form
        onSubmit={handleSubmit}
        className="w-full p-6 space-y-6"
      >
        {/* 1. Business Type & Family Type */}
        <FormSectionCard
          title="1. Business & Family Configuration"
          description="Select policy business origin and individual vs family floater plan structure."
          icon={SlidersHorizontal}
        >
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
            <div>
              <FormFieldLabel required>Business Type</FormFieldLabel>
              <AppSelect
                options={BAJAJ_BUSINESS_TYPES}
                value={values.business_type}
                onChange={(val) => {
                  setValues((prev) => ({
                    ...prev,
                    business_type: val as BajajQuickFormValues["business_type"],
                  }));
                  clearError("business_type");
                }}
                searchable={false}
                error={Boolean(errors.business_type)}
              />
            </div>

            <div className="lg:col-span-2 flex flex-wrap items-center gap-8 pt-2">
              {(
                [
                  {
                    id: "FAMILY",
                    title: "Family Floater",
                    desc: "Shared sum insured across family members",
                  },
                  {
                    id: "INDIVIDUAL",
                    title: "Individual Coverage",
                    desc: "Dedicated sum insured per insured member",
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
                      name="bajaj_family_type"
                      checked={active}
                      onChange={() => handleFamilyTypeChange(opt.id)}
                      className="sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className={cn(
                        "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                        active
                          ? "border-[#205F99]"
                          : "border-[#CBD5E1] hover:border-[#94A3B8]"
                      )}
                    >
                      {active && (
                        <span className="h-2.5 w-2.5 rounded-full bg-[#205F99]" />
                      )}
                    </span>
                    <div>
                      <p className="text-xs font-bold text-[#173F5F]">
                        {opt.title}
                      </p>
                      <p className="text-[11px] text-[#64748B] mt-0.5">
                        {opt.desc}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        </FormSectionCard>

        {/* 2. Policy & Location Details */}
        <BajajQuickPolicyDetailsSection
          values={values}
          productOptions={productOptions}
          subProductOptions={subProductOptions}
          sumInsuredOptions={sumInsuredOptions}
          loadingProducts={productsQuery.isLoading}
          loadingSubProducts={subProductsQuery.isLoading}
          loadingSumInsured={sumInsuredQuery.isLoading}
          loadingPincode={pincodeQuery.isFetching}
          errors={errors}
          onProductChange={handleProductChange}
          onSubProductChange={handleSubProductChange}
          onPincodeChange={(pin) => {
            setValues((prev) => ({ ...prev, pincode: pin }));
            clearError("pincode");
          }}
          onDurationChange={(dur) => {
            setValues((prev) => ({ ...prev, duration: dur }));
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
        />

        {/* 3 & 4. Members & Riders */}
        <BajajQuickMemberSection
          familyType={values.family_type}
          members={values.members}
          sumInsuredOptions={sumInsuredOptions}
          loadingSumInsured={sumInsuredQuery.isLoading}
          riders={ridersQuery.data ?? []}
          loadingRiders={ridersQuery.isLoading}
          selectedRiders={values.selected_riders}
          errors={errors}
          onAddMember={() =>
            setValues((prev) => ({
              ...prev,
              members: [
                ...prev.members,
                createEmptyBajajMember(prev.members.length, prev.sum_insured),
              ],
            }))
          }
          onRemoveMember={(idx) =>
            setValues((prev) =>
              prev.members.length <= 1
                ? prev
                : { ...prev, members: prev.members.filter((_, i) => i !== idx) }
            )
          }
          onMemberChange={(idx, patch: Partial<BajajQuickMemberForm>) => {
            setValues((prev) => {
              const next = [...prev.members];
              next[idx] = { ...next[idx], ...patch };
              return { ...prev, members: next };
            });
            Object.keys(patch).forEach((k) => clearError(`members.${idx}.${k}`));
          }}
          onToggleRider={handleToggleRider}
        />

        {/* Footer Submit Row */}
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
            className="gap-2 bg-[#205F99] hover:bg-[#174875] text-white font-semibold px-6"
          >
            <Calculator className="h-4 w-4" />
            Generate Bajaj Quote
          </Button>
        </div>
      </form>
    </div>
  );
}
