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
} from "@/components/ui/form-primitives";
import { PageHeader } from "@/components/layout/page-header";
import { FullQuotationMemberCard } from "@/components/quotation/full/gc/gc-full-member-card";
import { calculateGcBmiState } from "@/components/quotation/full/gc/gc-full-bmi";
import {
  createEmptyGcFullMember,
  GC_FULL_CHILD_MAX_AGE,
  GC_FULL_DURATION_OPTIONS,
  isGcChildRelation,
  validateGcFullForm,
} from "@/components/quotation/full/gc/gc-full-validation";
import { buildGcFullQuotationPayload } from "@/components/quotation/full/gc/payloads";
import {
  readGcFullFormDraft,
  readGcFullPreviewSession,
  saveGcFullFormDraft,
  saveGcFullPreviewSession,
  useCreateFullQuotationMutation,
} from "@/queries/quotation/quotation.queries";
import {
  parseGcQuickQuoteResponse,
  useQuotationCategoriesQuery,
  useQuotationCompaniesQuery,
  useQuotationProductQuery,
  useQuotationSubProductQuery,
  useQuotationSumInsuredQuery,
} from "@/queries/quotation/quick-quotation.queries";
import { ageFromDob, parseStrictDob } from "@/helpers/quotation.helper";
import {
  getGcFullAutoFillValues,
  pickFirstOptionValue,
  pickPreferredSumInsured,
  useRegisterAutoFill,
} from "@/helpers/auto-fill.helper";
import { cn } from "@/lib/utils";
import type {
  GcBmiState,
  GcFullFamilyType,
  GcFullFormValues,
  GcFullMemberForm,
} from "@/types/full-quotation";
import { ArrowLeft, CheckCircle2, Plus } from "lucide-react";
import { toast } from "sonner";

function SectionTitleBar({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-2.5 border-b border-[var(--border)] pb-2.5">
      <span className="h-5 w-1 rounded-full bg-[#C83E4D]" />
      <h2 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">{title}</h2>
    </div>
  );
}

function createInitialValues(): GcFullFormValues {
  return {
    company_uuid: "",
    family_type: "Floater",
    category_uuid: "",
    product_uuid: "",
    sub_product_uuid: "",
    pincode: "",
    duration: "1",
    family_sum_insured: "",
    isSelfCovered: true,
    is_copay: false,
    medical_loading: false,
    payment_frequency: "FULL",
    zone: "Zone1",
    members: [createEmptyGcFullMember(0)],
  };
}

export function GCFullQuotationFormClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isEditRestore = searchParams.get("edit") === "1";
  const didRestoreRef = useRef(false);

  const [values, setValues] = useState<GcFullFormValues>(createInitialValues);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [autoFillPending, setAutoFillPending] = useState(false);
  const [expandedMap, setExpandedMap] = useState<Record<number, boolean>>({
    1: true,
  });

  useEffect(() => {
    if (didRestoreRef.current) return;
    didRestoreRef.current = true;

    const draft = readGcFullFormDraft();
    const preview = readGcFullPreviewSession();
    if (isEditRestore && (draft?.formData || preview?.formData)) {
      const restored = draft?.formData || preview?.formData;
      if (restored) {
        setValues(restored);
        const nextExpanded: Record<number, boolean> = {};
        restored.members.forEach((m) => {
          nextExpanded[m.id] = true;
        });
        setExpandedMap(nextExpanded);
      }
    }
  }, [isEditRestore]);

  const companiesQuery = useQuotationCompaniesQuery();
  const categoriesQuery = useQuotationCategoriesQuery();
  const createFullMutation = useCreateFullQuotationMutation();

  const generaliCompany = useMemo(
    () =>
      (companiesQuery.data ?? []).find((c) => c.isGenerali) ||
      (companiesQuery.data ?? [])[0] ||
      null,
    [companiesQuery.data]
  );

  useEffect(() => {
    if (!generaliCompany) return;
    setValues((prev) =>
      prev.company_uuid ? prev : { ...prev, company_uuid: generaliCompany.uuid }
    );
  }, [generaliCompany]);

  const productsQuery = useQuotationProductQuery(
    values.category_uuid,
    values.company_uuid
  );
  const subProductsQuery = useQuotationSubProductQuery(values.product_uuid);
  const sumInsuredQuery = useQuotationSumInsuredQuery(values.sub_product_uuid);

  const selectedProduct = useMemo(
    () =>
      (productsQuery.data ?? []).find((p) => p.uuid === values.product_uuid) ||
      null,
    [productsQuery.data, values.product_uuid]
  );

  const selectedSubProduct = useMemo(
    () =>
      (subProductsQuery.data ?? []).find(
        (s) => s.uuid === values.sub_product_uuid
      ) || null,
    [subProductsQuery.data, values.sub_product_uuid]
  );

  const showCopay = useMemo(() => {
    const prod = (selectedProduct?.product_name || "").toUpperCase();
    const sub = (selectedSubProduct?.sub_product_name || "").toUpperCase();
    return prod.includes("VARISHTHA") || sub.includes("VARISHTHA");
  }, [selectedProduct, selectedSubProduct]);

  const companyOptions: AppSelectOption[] = useMemo(
    () =>
      (companiesQuery.data ?? []).map((c) => ({
        label: c.insurance_company_name,
        value: c.uuid,
      })),
    [companiesQuery.data]
  );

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
    id: "full-quotation-gc",
    label: "Generali Central Full Quotation",
    onFill: () => {
      setValues((prev) =>
        getGcFullAutoFillValues({
          current: prev,
          categoryOptions,
          productOptions,
          subProductOptions,
          sumInsuredOptions,
        })
      );
      setExpandedMap({ 1: true, 2: true });
      setErrors({});
      setAutoFillPending(true);
      toast.success("Generali Central full quotation auto-filled.");
    },
  });

  useEffect(() => {
    if (!autoFillPending) return;

    if (!values.category_uuid) {
      const nextCat = pickFirstOptionValue(categoryOptions, ["HEALTH"]);
      if (nextCat) {
        setValues((prev) => ({ ...prev, category_uuid: nextCat }));
      }
      return;
    }

    if (!values.product_uuid) {
      const nextProd = pickFirstOptionValue(productOptions, [
        "FG HEALTH ABSOLUTE",
        "HEALTH ABSOLUTE",
      ]);
      if (nextProd) {
        setValues((prev) => ({ ...prev, product_uuid: nextProd }));
      }
      return;
    }

    if (!values.sub_product_uuid) {
      const nextSub = pickFirstOptionValue(subProductOptions, ["PLATINUM"]);
      if (nextSub) {
        setValues((prev) => ({ ...prev, sub_product_uuid: nextSub }));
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
    values.category_uuid,
    values.product_uuid,
    values.sub_product_uuid,
    values.family_sum_insured,
  ]);

  // Live BMI computation per member (keyed by member id)
  const bmiState = useMemo(() => {
    const next: Record<number, GcBmiState> = {};
    values.members.forEach((member) => {
      const result = calculateGcBmiState(member);
      if (result) next[member.id] = result;
    });
    return next;
  }, [values.members]);

  const clearError = (key: string) => {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleFamilyTypeChange = (nextType: GcFullFamilyType) => {
    setValues((prev) => {
      if (nextType === "Floater") {
        const si =
          prev.family_sum_insured || prev.members[0]?.sum_insured || "";
        return {
          ...prev,
          family_type: nextType,
          family_sum_insured: si,
          members: prev.members.map((m) => ({ ...m, sum_insured: si })),
        };
      }
      return { ...prev, family_type: nextType };
    });
    clearError("family_sum_insured");
    clearError("members");
  };

  const handleProposerToggle = (checked: boolean) => {
    setValues((prev) => {
      const nextMembers = prev.members.map((m, idx) => {
        if (!checked) {
          // Switching Self Covered OFF: mark first/head member as proposer if relation is SELF/empty
          if (idx === 0 || m.is_head) {
            return {
              ...m,
              relation:
                m.relation === "SELF" || !m.relation
                  ? ("PROPOSER" as const)
                  : m.relation,
              is_proposer: true,
              is_head: true,
            };
          }
          return { ...m, is_proposer: false };
        }
        // Switching Self Covered ON: convert PROPOSER back to SELF cleanly
        return {
          ...m,
          relation:
            m.relation === "PROPOSER" ? ("SELF" as const) : m.relation,
          is_proposer: false,
        };
      });

      return {
        ...prev,
        isSelfCovered: checked,
        members: nextMembers,
      };
    });
    clearError("members");
  };

  const handleMemberChange = (
    index: number,
    patch: Partial<GcFullMemberForm>
  ) => {
    setValues((prev) => {
      const next = [...prev.members];
      let updated: GcFullMemberForm = { ...next[index], ...patch };

      if (patch.relation !== undefined) {
        const rel = patch.relation;
        if (rel === "PROPOSER") {
          updated = { ...updated, is_proposer: true };
          for (let i = 0; i < next.length; i++) {
            if (i !== index) next[i] = { ...next[i], is_proposer: false };
          }
        } else if (updated.is_proposer && rel !== "SELF") {
          updated = { ...updated, is_proposer: false };
        }

        if (rel === "SPOU") {
          if (!updated.marital_status) {
            updated.marital_status = "M";
          }
          const selfIdx = next.findIndex(
            (m, i) => i !== index && m.relation === "SELF"
          );
          if (selfIdx >= 0) {
            const selfMember = next[selfIdx];
            if (!selfMember.marital_status) {
              next[selfIdx] = { ...selfMember, marital_status: "M" };
            }
            if (!patch.gender && !updated.gender && selfMember.gender) {
              updated.gender = selfMember.gender === "M" ? "F" : "M";
            }
          }
        } else if (rel === "SON" || rel === "DAUG") {
          updated.gender = rel === "SON" ? "M" : "F";
          if (!updated.marital_status) {
            updated.marital_status = "S";
          }
          if (updated.birth_date.trim().length === 10 && isGcChildRelation(rel)) {
            const dob = parseStrictDob(updated.birth_date);
            const ageNum = Number(ageFromDob(updated.birth_date));
            if (!dob || ageNum > GC_FULL_CHILD_MAX_AGE) {
              toast.warning("Child age must be 30 years or less.");
            }
          }
        }
      }

      next[index] = updated;
      return { ...prev, members: next };
    });

    clearError("members");
    Object.keys(patch).forEach((k) => clearError(`members.${index}.${k}`));
  };

  const handleSetHead = (targetIndex: number) => {
    setValues((prev) => ({
      ...prev,
      members: prev.members.map((m, idx) => ({
        ...m,
        is_head: idx === targetIndex,
      })),
    }));
  };

  const handleAddMember = () => {
    const nextId =
      values.members.reduce((max, m) => Math.max(max, m.id), 0) + 1;
    setValues((prev) => {
      const nextIdx = prev.members.length;
      const computedId =
        prev.members.reduce((max, m) => Math.max(max, m.id), 0) + 1;
      const newMember = createEmptyGcFullMember(
        nextIdx,
        prev.family_type === "Floater" ? prev.family_sum_insured : "",
        {
          id: computedId,
          relation: showCopay ? "SPOU" : nextIdx === 1 ? "SPOU" : "SON",
        }
      );
      return {
        ...prev,
        members: [...prev.members, newMember],
      };
    });
    setExpandedMap((prev) => {
      const nextState: Record<number, boolean> = { ...prev, [nextId]: true };
      values.members.forEach((m) => {
        nextState[m.id] = true;
      });
      return nextState;
    });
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateGcFullForm(values, sumInsuredOptions);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setExpandedMap((prev) => {
        const nextState = { ...prev };
        values.members.forEach((m, idx) => {
          const hasMemberErr = Object.keys(validationErrors).some((k) =>
            k.startsWith(`members.${idx}.`)
          );
          if (hasMemberErr) nextState[m.id] = true;
        });
        return nextState;
      });
      const firstErr =
        Object.values(validationErrors)[0] ||
        "Please fix highlighted validation errors.";
      toast.error(firstErr);
      return;
    }

    const payload = buildGcFullQuotationPayload(values, {
      coverTypeName: selectedSubProduct?.sub_product_name || "",
      isVarishthaBima: showCopay,
      sumInsuredOptions,
    });

    try {
      const result = await createFullMutation.mutateAsync(payload);
      const parsedQuote = parseGcQuickQuoteResponse(result.raw);

      if (parsedQuote.errorMsg) {
        toast.error(parsedQuote.errorMsg);
        return;
      }

      saveGcFullFormDraft({
        formData: values,
        originalPayload: payload,
      });

      saveGcFullPreviewSession({
        formData: values,
        originalPayload: payload,
        quotationData: result.raw,
        parsedQuote,
        quotationUuid: result.uuid,
        quotationFile: result.quotationFile,
        sumInsuredOptions: sumInsuredQuery.data ?? [],
        subProducts: subProductsQuery.data ?? [],
        coverType: selectedSubProduct?.sub_product_name || "",
        productName: selectedProduct?.product_name || "GENERALI CENTRAL",
        companyName:
          generaliCompany?.insurance_company_name ||
          "GENERALI CENTRAL INSURANCE COMPANY",
        companyLogo: generaliCompany?.company_logo,
        isVarishthaBima: showCopay,
        updatedAt: new Date().toISOString(),
      });

      toast.success("Generali Central Full Quotation generated successfully!");
      router.push("/admin/quotation/full-quotations/preview");
    } catch (err: any) {
      toast.error(
        err?.message || "Failed to create Generali Central full quotation."
      );
    }
  };

  return (
    <div className="flex flex-col w-full">
      <BrandLoaderOverlay
        open={createFullMutation.isPending}
        text="Creating Full Quotation..."
        subtext="Submitting underwriting details & member metrics to Generali Central"
      />

      <PageHeader
        title="Create Full Quotation"
        description="Full quotation for insurance products"
        breadcrumbs={[
          { label: "Home", href: "/admin/quotations" },
          { label: "Quote", href: "/admin/quotations/full-quotations/create" },
          { label: "Generali Central" },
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
            onClick={() => router.push("/admin/quotations/full-quotations/create")}
            className="gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
        }
      />

      <form onSubmit={handleSubmit} className="w-full p-6 space-y-6">
        <div className="rounded-2xl border border-[var(--input-border)] bg-[var(--surface)] p-5 sm:p-6 shadow-2xs space-y-7">
          {/* 1. Family Type */}
          <div className="space-y-3.5">
            <SectionTitleBar title="Family Type" />
            <div className="flex flex-wrap items-center gap-6">
              {(["Individual", "Floater"] as const).map((mode) => {
                const active = values.family_type === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => handleFamilyTypeChange(mode)}
                    className="inline-flex items-center gap-2.5 text-sm font-semibold cursor-pointer"
                  >
                    <span
                      className={cn(
                        "flex h-4 w-4 items-center justify-center rounded-full border-2 transition-colors",
                        active ? "border-[#C83E4D]" : "border-[#94A3B8]"
                      )}
                    >
                      {active && (
                        <span className="h-2 w-2 rounded-full bg-[#C83E4D]" />
                      )}
                    </span>
                    <span
                      className={cn(
                        active ? "text-[#C83E4D] dark:text-rose-400" : "text-[var(--text-body)]"
                      )}
                    >
                      {mode}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Company Details */}
          <div className="space-y-3.5">
            <SectionTitleBar title="Company Details" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <FormFieldLabel required>Insurance Company</FormFieldLabel>
                <AppSelect
                  options={companyOptions}
                  value={values.company_uuid}
                  onChange={() => { }}
                  placeholder="GENERALI CENTRAL INSURANCE COMPANY"
                  disabled
                  isLoading={companiesQuery.isLoading}
                />
              </div>

              <div>
                <FormFieldLabel required>PRODUCT CATEGORY NAME</FormFieldLabel>
                <AppSelect
                  options={categoryOptions}
                  value={values.category_uuid}
                  onChange={(val) => {
                    setValues((prev) => ({
                      ...prev,
                      category_uuid: val,
                      product_uuid: "",
                      sub_product_uuid: "",
                      family_sum_insured: "",
                    }));
                    clearError("category_uuid");
                  }}
                  placeholder="Select Main Product"
                  isLoading={categoriesQuery.isLoading}
                  error={Boolean(errors.category_uuid)}
                />
                <FormFieldError message={errors.category_uuid} />
              </div>

              <div>
                <FormFieldLabel required>PRODUCT NAME</FormFieldLabel>
                <AppSelect
                  options={productOptions}
                  value={values.product_uuid}
                  onChange={(val) => {
                    setValues((prev) => ({
                      ...prev,
                      product_uuid: val,
                      sub_product_uuid: "",
                      family_sum_insured: "",
                    }));
                    clearError("product_uuid");
                  }}
                  placeholder={
                    values.category_uuid
                      ? "Select Product Name"
                      : "Select company and category first"
                  }
                  disabled={!values.category_uuid}
                  isLoading={productsQuery.isLoading}
                  error={Boolean(errors.product_uuid)}
                />
                <FormFieldError message={errors.product_uuid} />
              </div>
            </div>
          </div>

          {/* 3. Cover Type */}
          <div className="space-y-3.5">
            <SectionTitleBar title="Cover Type" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <FormFieldLabel required>SUB PRODUCT NAME</FormFieldLabel>
                <AppSelect
                  options={subProductOptions}
                  value={values.sub_product_uuid}
                  onChange={(val) => {
                    setValues((prev) => ({
                      ...prev,
                      sub_product_uuid: val,
                      family_sum_insured: "",
                      members: prev.members.map((m) => ({
                        ...m,
                        sum_insured: "",
                      })),
                    }));
                    clearError("sub_product_uuid");
                  }}
                  placeholder={
                    values.product_uuid
                      ? "Select Sub Product Name"
                      : "Select product first"
                  }
                  disabled={!values.product_uuid}
                  isLoading={subProductsQuery.isLoading}
                  error={Boolean(errors.sub_product_uuid)}
                />
                <FormFieldError message={errors.sub_product_uuid} />
              </div>

              <div>
                <FormFieldLabel required>Pincode</FormFieldLabel>
                <Input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={values.pincode}
                  onChange={(e) => {
                    setValues((prev) => ({
                      ...prev,
                      pincode: e.target.value.replace(/\D/g, "").slice(0, 6),
                    }));
                    clearError("pincode");
                  }}
                  placeholder="Enter Pincode"
                  className={cn(
                    "h-11 rounded-lg border-[#CBD5E1]",
                    errors.pincode && "border-[#C83E4D]"
                  )}
                />
                <FormFieldError message={errors.pincode} />
              </div>

              <div>
                <FormFieldLabel required>Duration</FormFieldLabel>
                <AppSelect
                  options={GC_FULL_DURATION_OPTIONS}
                  value={values.duration}
                  onChange={(val) => {
                    setValues((prev) => ({
                      ...prev,
                      duration: val as GcFullFormValues["duration"],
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

            {showCopay && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="flex items-center justify-between rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-3">
                  <div>
                    <p className="text-xs font-bold text-[#173F5F]">
                      Opt Co-Payment (Varishtha Bima)
                    </p>
                    <p className="text-[11px] text-[#64748B]">
                      Apply senior citizen co-pay terms
                    </p>
                  </div>
                  <Switch
                    checked={values.is_copay}
                    onCheckedChange={(checked) =>
                      setValues((prev) => ({ ...prev, is_copay: checked }))
                    }
                  />
                </div>

                <div className="flex items-center justify-between rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] px-4 py-3">
                  <div>
                    <p className="text-xs font-bold text-[#173F5F]">
                      Medical Loading Waiver
                    </p>
                    <p className="text-[11px] text-[#64748B]">
                      Toggle medical loading flag for eligibility
                    </p>
                  </div>
                  <Switch
                    checked={values.medical_loading}
                    onCheckedChange={(checked) =>
                      setValues((prev) => ({
                        ...prev,
                        medical_loading: checked,
                      }))
                    }
                  />
                </div>
              </div>
            )}
          </div>

          {/* 4. Family Sum Insured (Floater only) */}
          {values.family_type === "Floater" && (
            <div className="space-y-3.5">
              <SectionTitleBar title="Family Sum Insured" />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <FormFieldLabel required>
                    Total Coverage Amount (Shared by All Members)
                  </FormFieldLabel>
                  <AppSelect
                    options={sumInsuredOptions}
                    value={values.family_sum_insured}
                    onChange={(val) => {
                      setValues((prev) => ({
                        ...prev,
                        family_sum_insured: val,
                        members: prev.members.map((m) => ({
                          ...m,
                          sum_insured: val,
                        })),
                      }));
                      clearError("family_sum_insured");
                    }}
                    placeholder={
                      values.sub_product_uuid
                        ? "Select Coverage Amount"
                        : "Select sub-product first"
                    }
                    disabled={!values.sub_product_uuid}
                    isLoading={sumInsuredQuery.isLoading}
                    error={Boolean(errors.family_sum_insured)}
                  />
                  <FormFieldError message={errors.family_sum_insured} />
                </div>
              </div>
            </div>
          )}

          {/* 5. Family Members */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
              <div className="flex flex-wrap items-center gap-3">
                <span className="h-5 w-1 rounded-full bg-[#C83E4D]" />
                <h2 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                  Family Members
                </h2>

                <label className="inline-flex items-center gap-2 rounded-lg border border-[#FECDD3] dark:border-rose-900/50 bg-[#FDF2F4] dark:bg-rose-950/40 px-3 py-1.5 text-xs font-semibold text-[#C83E4D] dark:text-rose-400 cursor-pointer select-none">
                  <Checkbox
                    checked={values.isSelfCovered}
                    onCheckedChange={(checked) =>
                      handleProposerToggle(Boolean(checked))
                    }
                    className="data-[state=checked]:border-[#C83E4D] data-[state=checked]:bg-[#C83E4D]"
                  />
                  <span>Self Covered</span>
                </label>
              </div>

              <Button
                type="button"
                size="sm"
                onClick={handleAddMember}
                className="gap-1.5 bg-[#C83E4D] text-white hover:bg-[#A32937] font-semibold"
              >
                <Plus className="h-4 w-4" />
                Add Member
              </Button>
            </div>

            {errors.members ? (
              <div className="rounded-lg border border-[#FECDD3] bg-[#FDF2F4] px-3.5 py-2.5 text-xs font-semibold text-[#C83E4D]">
                {errors.members}
              </div>
            ) : (
              values.family_type === "Floater" &&
              values.members.length < 2 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-medium text-amber-800">
                  Floater plan requires at least 2 members. Click{" "}
                  <strong>Add Member</strong> to add another member.
                </div>
              )
            )}

            <AnimatePresence mode="popLayout" initial={false}>
              {values.members
                .map((member, index) => ({ member, index }))
                .reverse()
                .map(({ member, index }) => (
                  <motion.div
                    key={member.id}
                    layout="position"
                    initial={{ opacity: 0, y: -10, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{
                      opacity: 0,
                      scale: 0.92,
                      y: 12,
                      transition: { duration: 0.35, ease: [0.4, 0, 0.2, 1] },
                    }}
                    transition={{
                      layout: { duration: 0.32, ease: [0.4, 0, 0.2, 1] },
                    }}
                  >
                    <FullQuotationMemberCard
                      member={member}
                      index={index}
                      totalMembers={values.members.length}
                      familyType={values.family_type}
                      isSelfCovered={values.isSelfCovered}
                      showCopay={showCopay}
                      sumInsuredOptions={sumInsuredOptions}
                      loadingSumInsured={sumInsuredQuery.isLoading}
                      bmiInfo={bmiState[member.id]}
                      errors={errors}
                      expanded={expandedMap[member.id] ?? true}
                      onToggleExpand={() =>
                        setExpandedMap((prev) => ({
                          ...prev,
                          [member.id]: !(prev[member.id] ?? true),
                        }))
                      }
                      onMemberChange={handleMemberChange}
                      onSetHead={handleSetHead}
                      onRemoveMember={handleRemoveMember}
                    />
                  </motion.div>
                ))}
            </AnimatePresence>
          </div>

          {/* Submit Footer */}
          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#E2E8F0] pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() =>
                router.push("/admin/quotations/full-quotations/create")
              }
            >
              Cancel
            </Button>
            <Button
              type="submit"
              isLoading={createFullMutation.isPending}
              className="gap-1.5 bg-[#C83E4D] text-white hover:bg-[#A32937] font-semibold px-6"
            >
              <CheckCircle2 className="h-4 w-4" />
              Submit
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
