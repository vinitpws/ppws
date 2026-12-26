"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  FormLoadingOverlay,
  FormSectionCard,
} from "@/components/ui/form-primitives";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  CommissionPrimarySection,
  FixPercentageSection,
  RangeTypeSection,
  YearWiseSplitSection,
} from "@/components/commission/master/commission-form-sections";
import {
  validateCommissionForm,
  type CommissionFormErrors,
} from "@/components/commission/master/commission-validation";
import { getRateSummaryText } from "@/components/commission/master/commission-columns";
import {
  createEmptyFixRow,
  createEmptyRangeRow,
  DEFAULT_YEAR_SPLIT,
  mapCommissionRuleToFormValues,
  serializeCommissionPayload,
  useCommissionByIdQuery,
  useCommissionsQuery,
  useCreateCommissionMutation,
  useDeleteCommissionMutation,
  useUpdateCommissionMutation,
} from "@/queries/commission/commission.queries";
import { useCompaniesQuery } from "@/queries/master/company.queries";
import { useProductCategoriesQuery } from "@/queries/master/product-category.queries";
import { useProductsQuery } from "@/queries/master/product.queries";
import type {
  CommissionFormValues,
  CommissionPercentageMode,
  CommissionPolicyType,
  CommissionRuleItem,
  CommissionTypeLower,
  YearSplitValues,
} from "@/types/commission";
import {
  ArrowLeft,
  Eye,
  Layers,
  Pencil,
  Percent,
  Save,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

function createInitialValues(
  type: CommissionTypeLower = "receivable"
): CommissionFormValues {
  return {
    commission_type: type,
    company_id: "",
    product_category_id: "",
    product_id: "",
    policy_type: "NEW",
    percentage_type: "fix",
    fix_rows: [createEmptyFixRow()],
    range_rows: [createEmptyRangeRow()],
    is_split_commission: false,
    year_split: { ...DEFAULT_YEAR_SPLIT },
    age_criteria: false,
    max_age: "",
    age_band_percentage: "",
  };
}

const EMPTY_ERRORS: CommissionFormErrors = {
  fix_rows: {},
  range_rows: {},
  year_split: {},
};

interface CommissionFormClientProps {
  mode: "create" | "edit";
  initialType?: CommissionTypeLower;
  commissionId?: string;
}

export function CommissionFormClient({
  mode,
  initialType = "receivable",
  commissionId = "",
}: CommissionFormClientProps) {
  const router = useRouter();
  const isEdit = mode === "edit" && Boolean(commissionId);

  const [values, setValues] = useState<CommissionFormValues>(() =>
    createInitialValues(initialType)
  );
  const [errors, setErrors] = useState<CommissionFormErrors>(EMPTY_ERRORS);
  const [hydratedId, setHydratedId] = useState("");
  const [deleteTarget, setDeleteTarget] =
    useState<CommissionRuleItem | null>(null);

  const detailQuery = useCommissionByIdQuery(isEdit ? commissionId : "");
  const companiesQuery = useCompaniesQuery(
    { page: 1, page_size: 250, status: "ACTIVE" },
    true
  );
  const categoriesQuery = useProductCategoriesQuery(
    { page: 1, per_page: 250, status: "ACTIVE" },
    true
  );
  const productsQuery = useProductsQuery(
    { page: 1, per_page: 300, status: "ACTIVE" },
    true
  );

  const previewRulesQuery = useCommissionsQuery(
    {
      commission_type:
        values.commission_type === "payable" ? "PAYABLE" : "RECEIVABLE",
      company_uuid: values.company_id || undefined,
      product_category_uuid: values.product_category_id || undefined,
      status: "ACTIVE",
    },
    true
  );

  const createMutation = useCreateCommissionMutation();
  const updateMutation = useUpdateCommissionMutation();
  const deleteMutation = useDeleteCommissionMutation();

  // Reset form cleanly when leaving edit mode back to create mode
  useEffect(() => {
    if (!isEdit) {
      setValues(createInitialValues(initialType));
      setErrors(EMPTY_ERRORS);
      setHydratedId("");
    }
  }, [isEdit, initialType]);

  // Hydrate edit record
  useEffect(() => {
    if (!isEdit || !detailQuery.data) return;
    if (hydratedId === detailQuery.data.uuid) return;
    setValues(mapCommissionRuleToFormValues(detailQuery.data));
    setErrors(EMPTY_ERRORS);
    setHydratedId(detailQuery.data.uuid);
  }, [isEdit, detailQuery.data, hydratedId]);

  const companyOptions = useMemo(
    () =>
      (companiesQuery.data?.items ?? []).map((c) => ({
        label: c.insurance_company_name,
        value: c.uuid,
      })),
    [companiesQuery.data?.items]
  );

  const selectedCompanyName = useMemo(() => {
    const found = (companiesQuery.data?.items ?? []).find(
      (c) => c.uuid === values.company_id
    );
    return found?.insurance_company_name || detailQuery.data?.company_name || "";
  }, [companiesQuery.data?.items, values.company_id, detailQuery.data?.company_name]);

  const allProducts = useMemo(
    () => productsQuery.data?.items ?? [],
    [productsQuery.data?.items]
  );

  // Filter categories dynamically by selected company if matching products exist, otherwise show all active categories
  const categoryOptions = useMemo(() => {
    const allCats = categoriesQuery.data?.items ?? [];
    if (!values.company_id || allProducts.length === 0) {
      return allCats.map((c) => ({
        label: c.product_category_name,
        value: c.uuid,
      }));
    }
    const allowedCatUuids = new Set(
      allProducts
        .filter((p) => p.insurance_company_uuid === values.company_id)
        .map((p) => p.product_category_uuid)
        .filter(Boolean)
    );
    const filtered =
      allowedCatUuids.size > 0
        ? allCats.filter((c) => allowedCatUuids.has(c.uuid))
        : allCats;
    return filtered.map((c) => ({
      label: c.product_category_name,
      value: c.uuid,
    }));
  }, [categoriesQuery.data?.items, allProducts, values.company_id]);

  // Filter products by selected company & category
  const productOptions = useMemo(() => {
    const filtered = allProducts.filter((p) => {
      const matchCompany =
        !values.company_id || p.insurance_company_uuid === values.company_id;
      const matchCategory =
        !values.product_category_id ||
        p.product_category_uuid === values.product_category_id;
      return matchCompany && matchCategory;
    });
    return filtered.map((p) => ({
      label: p.product_name,
      value: p.uuid,
    }));
  }, [allProducts, values.company_id, values.product_category_id]);

  const activePreviewRows = useMemo(
    () =>
      (previewRulesQuery.data ?? []).filter(
        (rule) => rule.status === "ACTIVE"
      ),
    [previewRulesQuery.data]
  );

  const isBusy =
    createMutation.isPending ||
    updateMutation.isPending ||
    (isEdit && detailQuery.isLoading);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { isValid, errors: nextErrors } = validateCommissionForm(
      values,
      selectedCompanyName
    );
    setErrors(nextErrors);
    if (!isValid) {
      toast.error("Please fix the highlighted commission validation errors.");
      return;
    }

    const payload = serializeCommissionPayload(values, selectedCompanyName);

    try {
      if (isEdit) {
        await updateMutation.mutateAsync({ uuid: commissionId, payload });
        toast.success("Commission rule updated successfully.");
      } else {
        await createMutation.mutateAsync(payload);
        toast.success("Commission rule created successfully.");
      }
      router.push("/admin/master/commission");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save commission rule."
      );
    }
  };

  const confirmDeletePreview = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.uuid);
      toast.success("Commission rule deleted.");
      setDeleteTarget(null);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to delete commission rule."
      );
    }
  };

  return (
    <div className="relative flex flex-col min-h-full">
      <FormLoadingOverlay
        visible={isEdit && detailQuery.isLoading}
        message="Loading commission rule..."
      />

      <PageHeader
        title={isEdit ? "Edit Commission Rule" : "Create Commission Rule"}
        description={
          isEdit
            ? "Modify percentage slabs, date validity, year-wise splits, or age overrides."
            : "Configure a new insurer receivable or advisor payable commission schedule."
        }
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Commission Master", href: "/admin/master/commission" },
          { label: isEdit ? "Edit" : "Create" },
        ]}
        backButton={
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => router.push("/admin/master/commission")}
            className="gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to List
          </Button>
        }
      />

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="p-3.5 sm:p-5 2xl:p-6 space-y-5"
      >
        {/* Commission Type Switcher + Percentage Mode Selector */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 shadow-2xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Commission Type:
            </span>
            <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--background)] p-1">
              {(["receivable", "payable"] as CommissionTypeLower[]).map(
                (tab) => {
                  const active = values.commission_type === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      disabled={isEdit}
                      onClick={() =>
                        setValues((prev) => ({
                          ...prev,
                          commission_type: tab,
                        }))
                      }
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors",
                        active
                          ? "bg-[var(--teal-dark)] text-white shadow-2xs"
                          : "text-[var(--text-secondary)] hover:bg-[var(--section-teal)] hover:text-[var(--teal-dark)]",
                        isEdit ? "cursor-not-allowed opacity-75" : "cursor-pointer"
                      )}
                    >
                      <Layers className="h-3.5 w-3.5" />
                      {tab}
                    </button>
                  );
                }
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Percentage Mode:
            </span>
            <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--background)] p-1">
              {(
                [
                  { id: "fix", label: "Fix %", icon: Percent },
                  { id: "range", label: "Range %", icon: SlidersHorizontal },
                ] as {
                  id: CommissionPercentageMode;
                  label: string;
                  icon: React.ComponentType<{ className?: string }>;
                }[]
              ).map((m) => {
                const active = values.percentage_type === m.id;
                const Icon = m.icon;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      setValues((prev) => ({
                        ...prev,
                        percentage_type: m.id,
                      }))
                    }
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer",
                      active
                        ? "bg-[var(--teal-dark)] text-white shadow-2xs"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Section 1: Company / Category / Product / Policy Type */}
        <CommissionPrimarySection
          values={values}
          errors={errors}
          companyOptions={companyOptions}
          categoryOptions={categoryOptions}
          productOptions={productOptions}
          isLoadingCompanies={companiesQuery.isLoading}
          isLoadingCategories={categoriesQuery.isLoading}
          isLoadingProducts={productsQuery.isLoading}
          onCompanyChange={(companyId) => {
            setValues((prev) => ({
              ...prev,
              company_id: companyId,
              product_category_id: "",
              product_id: "",
            }));
            setErrors((prev) => ({
              ...prev,
              company_id: undefined,
              product_category_id: undefined,
              product_id: undefined,
            }));
          }}
          onCategoryChange={(catId) => {
            setValues((prev) => ({
              ...prev,
              product_category_id: catId,
              product_id: "",
            }));
            setErrors((prev) => ({
              ...prev,
              product_category_id: undefined,
              product_id: undefined,
            }));
          }}
          onProductChange={(prodId) => {
            setValues((prev) => ({ ...prev, product_id: prodId }));
            setErrors((prev) => ({ ...prev, product_id: undefined }));
          }}
          onPolicyTypeChange={(policyType: CommissionPolicyType) => {
            setValues((prev) => ({ ...prev, policy_type: policyType }));
            setErrors((prev) => ({ ...prev, policy_type: undefined }));
          }}
        />

        {/* Section 2: Fix Percentage OR Range Type */}
        {values.percentage_type === "fix" ? (
          <FixPercentageSection
            values={values}
            errors={errors}
            onAddRow={() =>
              setValues((prev) => ({
                ...prev,
                fix_rows: [...prev.fix_rows, createEmptyFixRow()],
              }))
            }
            onRemoveRow={(localId) =>
              setValues((prev) => ({
                ...prev,
                fix_rows: prev.fix_rows.filter((r) => r.local_id !== localId),
              }))
            }
            onUpdateRow={(localId, field, val) =>
              setValues((prev) => ({
                ...prev,
                fix_rows: prev.fix_rows.map((r) =>
                  r.local_id === localId ? { ...r, [field]: val } : r
                ),
              }))
            }
          />
        ) : (
          <RangeTypeSection
            values={values}
            errors={errors}
            onAddRow={() =>
              setValues((prev) => ({
                ...prev,
                range_rows: [...prev.range_rows, createEmptyRangeRow()],
              }))
            }
            onRemoveRow={(localId) =>
              setValues((prev) => ({
                ...prev,
                range_rows: prev.range_rows.filter(
                  (r) => r.local_id !== localId
                ),
              }))
            }
            onUpdateRow={(localId, field, val) =>
              setValues((prev) => ({
                ...prev,
                range_rows: prev.range_rows.map((r) =>
                  r.local_id === localId ? { ...r, [field]: val } : r
                ),
              }))
            }
          />
        )}

        {/* Section 3: Year-Wise Split & Age Criteria */}
        <YearWiseSplitSection
          values={values}
          errors={errors}
          selectedCompanyName={selectedCompanyName}
          onToggleSplit={(checked) =>
            setValues((prev) => ({
              ...prev,
              is_split_commission: checked,
              year_split: checked ? prev.year_split : { ...DEFAULT_YEAR_SPLIT },
            }))
          }
          onUpdateYearSplit={(key: keyof YearSplitValues, val: string) =>
            setValues((prev) => ({
              ...prev,
              year_split: { ...prev.year_split, [key]: val },
            }))
          }
          onToggleAgeCriteria={(checked) =>
            setValues((prev) => ({
              ...prev,
              age_criteria: checked,
              ...(checked ? {} : { max_age: "", age_band_percentage: "" }),
            }))
          }
          onUpdateAgeField={(field, val) =>
            setValues((prev) => ({ ...prev, [field]: val }))
          }
        />

        {/* Submit Actions */}
        <div className="sticky bottom-2 z-10 flex flex-row items-center justify-end gap-2.5 sm:gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-xs px-3.5 py-3 sm:px-5 sm:py-3.5 shadow-sm">
          <Button
            type="button"
            variant="secondary"
            onClick={() => router.push("/admin/master/commission")}
            disabled={isBusy}
            className="flex-1 sm:flex-none sm:min-w-[130px]"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="teal"
            isLoading={isBusy}
            className="flex-1 sm:flex-none gap-2 sm:min-w-[180px] font-semibold"
          >
            <Save className="h-4 w-4" />
            {isEdit ? "Update Commission Rule" : "Save Commission Rule"}
          </Button>
        </div>

        {/* Inline Active Records Preview Table */}
        <FormSectionCard
          title={`Active ${values.commission_type === "payable" ? "Payable" : "Receivable"} Rules Preview`}
          description="Quick reference of existing active commission rules for the selected scope."
          icon={Layers}
          brandTone="teal"
        >
          {activePreviewRows.length === 0 ? (
            <p className="text-xs text-[var(--text-secondary)] py-3">
              No active rules found for the current filter selection.
            </p>
          ) : (
            <div className="overflow-hidden rounded-xl border border-[var(--border)]">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Sr. No.</TableHead>
                    <TableHead>Company</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Product</TableHead>
                    <TableHead>Policy Type</TableHead>
                    <TableHead>Rate / Mode</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-center">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {activePreviewRows.slice(0, 10).map((row, idx) => (
                    <TableRow key={row.uuid || idx}>
                      <TableCell className="text-xs font-medium text-[var(--text-secondary)] tabular-nums">
                        {idx + 1}
                      </TableCell>
                      <TableCell className="font-medium text-[var(--text-primary)]">
                        {row.company_name || "—"}
                      </TableCell>
                      <TableCell>{row.product_category_name || "—"}</TableCell>
                      <TableCell>{row.product_name || "—"}</TableCell>
                      <TableCell>
                        <TagBadge tone="blue">{row.policy_type}</TagBadge>
                      </TableCell>
                      <TableCell>
                        <span className="text-xs font-medium text-[var(--text-primary)]">
                          {row.percentage_type.toUpperCase()} •{" "}
                          {getRateSummaryText(row)}
                        </span>
                      </TableCell>
                      <TableCell>
                        <TagBadge tone="success" dot>
                          {row.status}
                        </TagBadge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-center gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              router.push(
                                `/admin/master/commission/detail/${row.uuid}`
                              )
                            }
                            className="h-7 px-2 text-xs"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() =>
                              router.push(
                                `/admin/master/commission/${row.uuid}/edit`
                              )
                            }
                            className="h-7 px-2 text-xs"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setDeleteTarget(row)}
                            className="h-7 px-2 text-xs border-rose-200 text-[var(--error)]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </FormSectionCard>
      </form>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title="Delete Commission Rule"
        description={
          deleteTarget
            ? `Are you sure you want to permanently delete the commission rule for "${deleteTarget.product_name || deleteTarget.company_name}"?`
            : ""
        }
        confirmText="Yes, Delete"
        cancelText="No, Cancel"
        variant="danger"
        isLoading={deleteMutation.isPending}
        onConfirm={confirmDeletePreview}
      />
    </div>
  );
}
