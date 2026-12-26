"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AppSelect, type AppSelectOption } from "@/components/ui/app-select";
import {
  FormFieldError,
  FormFieldLabel,
  FormLoadingOverlay,
  FormSectionCard,
} from "@/components/ui/form-primitives";
import { SumInsuredTableSection } from "@/components/master/sub-product/sum-insured-table-section";
import { CopaymentRidersSection } from "@/components/master/sub-product/copayment-riders-section";
import {
  useCreateSubProductMutation,
  useSubProductByIdQuery,
  useUpdateSubProductMutation,
} from "@/queries/master/sub-product.queries";
import { useProductsQuery } from "@/queries/master/product.queries";
import type {
  RiderRow,
  SubProductFormValues,
  SubProductPayload,
  SumInsuredRow,
} from "@/types/product-master";
import {
  getSubProductAutoFillValues,
  useRegisterAutoFill,
} from "@/helpers/auto-fill.helper";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Hospital,
  Layers,
  Save,
} from "lucide-react";
import { toast } from "sonner";

const RENEWAL_YEAR_OPTIONS: AppSelectOption[] = [
  { label: "25", value: "25" },
  { label: "26", value: "26" },
  { label: "27", value: "27" },
  { label: "28", value: "28" },
  { label: "29", value: "29" },
  { label: "30", value: "30" },
];

const INITIAL_FORM: SubProductFormValues = {
  sub_product_name: "",
  product_uuid: "",
  year: "25",
  pre_hospital: "",
  post_hospital: "",
  copayment_enabled: false,
  copayment: "",
  rider_enabled: false,
  status: "ACTIVE",
};

type FormErrors = Partial<
  Record<keyof SubProductFormValues | "sum_insured" | "riders", string>
>;

export function SubProductFormClient({ mode }: { mode: "create" | "edit" }) {
  const router = useRouter();
  const params = useParams<{ id?: string }>();
  const subProductId =
    mode === "edit" && typeof params?.id === "string" ? params.id : "";
  const isEdit = mode === "edit";

  const subProductQuery = useSubProductByIdQuery(subProductId);
  const productsQuery = useProductsQuery({
    page: 1,
    per_page: 200,
    status: "ACTIVE",
  });

  const createMutation = useCreateSubProductMutation();
  const updateMutation = useUpdateSubProductMutation();

  const [values, setValues] = useState<SubProductFormValues>(INITIAL_FORM);
  const [sumInsuredRows, setSumInsuredRows] = useState<SumInsuredRow[]>([]);
  const [riderRows, setRiderRows] = useState<RiderRow[]>([]);
  const [errors, setErrors] = useState<FormErrors>({});
  const [hydratedId, setHydratedId] = useState("");

  const [editingSumId, setEditingSumId] = useState<string | null>(null);
  const [editingRiderId, setEditingRiderId] = useState<string | null>(null);

  useEffect(() => {
    if (!isEdit || !subProductQuery.data) return;
    const sp = subProductQuery.data;
    if (hydratedId === sp.uuid) return;

    const copayOn =
      sp.copayment_exist === "TRUE" || Number(sp.is_copayment) === 1;
    const riderOn = sp.is_rider || sp.rider_rows.length > 0;

    setValues({
      sub_product_name: sp.sub_product_name || "",
      product_uuid: sp.product_uuid || "",
      year: sp.year || "25",
      pre_hospital: sp.pre_hospital || "",
      post_hospital: sp.post_hospital || "",
      copayment_enabled: copayOn,
      copayment: sp.copayment || "",
      rider_enabled: riderOn,
      status: sp.status || "ACTIVE",
    });
    setSumInsuredRows(sp.sum_insured_rows || []);
    setRiderRows(sp.rider_rows || []);
    setErrors({});
    setHydratedId(sp.uuid);
  }, [isEdit, subProductQuery.data, hydratedId]);

  const productOptions: AppSelectOption[] = useMemo(() => {
    const list = (productsQuery.data?.items ?? []).map((p) => ({
      label: p.insurance_company_name
        ? `${p.product_name} (${p.insurance_company_name})`
        : p.product_name,
      value: p.uuid,
    }));
    if (
      values.product_uuid &&
      !list.some((o) => o.value === values.product_uuid)
    ) {
      list.unshift({
        label:
          subProductQuery.data?.product_name ||
          `Product (${values.product_uuid})`,
        value: values.product_uuid,
      });
    }
    return list;
  }, [productsQuery.data?.items, values.product_uuid, subProductQuery.data]);

  const yearOptions = useMemo(() => {
    if (
      values.year &&
      !RENEWAL_YEAR_OPTIONS.some((y) => y.value === values.year)
    ) {
      return [{ label: values.year, value: values.year }, ...RENEWAL_YEAR_OPTIONS];
    }
    return RENEWAL_YEAR_OPTIONS;
  }, [values.year]);

  const updateField = <K extends keyof SubProductFormValues>(
    field: K,
    nextVal: SubProductFormValues[K]
  ) => {
    setValues((prev) => ({ ...prev, [field]: nextVal }));
    if (errors[field]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
  };

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  useRegisterAutoFill({
    id: "master-sub-product-form",
    label: "Sub Product",
    onFill: () => {
      const sample = getSubProductAutoFillValues({
        productOptions,
        currentProduct: values.product_uuid,
      });
      setEditingSumId(null);
      setEditingRiderId(null);
      setValues(sample.values);
      setSumInsuredRows(sample.sumInsuredRows);
      setRiderRows(sample.riderRows);
      setErrors({});
      toast.success("Sub Product form auto-filled.");
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingSumId || editingRiderId) {
      toast.error("Please save or cancel the active inline row edit first.");
      return;
    }

    const nextErrors: FormErrors = {};
    if (!values.sub_product_name.trim()) {
      nextErrors.sub_product_name = "Sub Product Name is required.";
    }
    if (!values.product_uuid.trim()) {
      nextErrors.product_uuid = "Product selection is required.";
    }
    if (!values.year.trim()) {
      nextErrors.year = "Renewal Year is required.";
    }
    if (!values.pre_hospital.trim()) {
      nextErrors.pre_hospital = "Pre Hospitalisation is required.";
    }
    if (!values.post_hospital.trim()) {
      nextErrors.post_hospital = "Post Hospitalisation is required.";
    }
    if (sumInsuredRows.length === 0) {
      nextErrors.sum_insured =
        "Please add at least one Sum Insured configuration row.";
    }
    if (values.copayment_enabled) {
      const cNum = Number(values.copayment);
      if (!values.copayment.trim() || isNaN(cNum) || cNum < 0 || cNum > 100) {
        nextErrors.copayment = "Enter a valid Co-Payment % (0–100).";
      }
    }
    if (values.rider_enabled && riderRows.length === 0) {
      nextErrors.riders =
        "Please add at least one rider row or uncheck IS RIDER.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      toast.error("Please review and fix the highlighted form errors.");
      return;
    }

    const payload: SubProductPayload = {
      sub_product_name: values.sub_product_name.trim().toUpperCase(),
      product_uuid: values.product_uuid.trim(),
      year: values.year.trim(),
      pre_hospital: values.pre_hospital.trim(),
      post_hospital: values.post_hospital.trim(),
      copayment_exist: values.copayment_enabled ? "TRUE" : "FALSE",
      is_copayment: values.copayment_enabled ? 1 : 0,
      ...(values.copayment_enabled
        ? { copayment: values.copayment.trim() }
        : {}),
      sum_insured: sumInsuredRows.map((row) => ({
        ...(row.uuid ? { sum_insured_uuid: row.uuid } : {}),
        min_age: Number(row.min_age),
        max_age: Number(row.max_age),
        total_sum: Number(row.total_sum),
      })),
      ...(values.rider_enabled
        ? {
            rider: riderRows.map((r) => ({
              ...(r.uuid ? { rider_uuid: r.uuid } : {}),
              rider_name: r.rider_name.trim().toUpperCase(),
            })),
          }
        : {}),
      status: values.status,
    };

    try {
      if (isEdit && subProductId) {
        await updateMutation.mutateAsync({ id: subProductId, payload });
        toast.success(
          `Sub Product "${payload.sub_product_name}" updated successfully.`
        );
      } else {
        await createMutation.mutateAsync(payload);
        toast.success(
          `Sub Product "${payload.sub_product_name}" created successfully.`
        );
      }
      router.push("/admin/master/sub-product");
    } catch (err: any) {
      toast.error(
        err?.message ||
          `Failed to ${isEdit ? "update" : "create"} sub product.`
      );
    }
  };

  if (isEdit && subProductQuery.isError) {
    return (
      <div className="p-3.5 sm:p-6 max-w-3xl mx-auto">
        <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-xs">
          <CardContent className="p-6 sm:p-10 text-center space-y-4">
            <AlertCircle className="mx-auto h-10 w-10 text-[var(--error)]" />
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Unable to load sub product details
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {(subProductQuery.error as Error)?.message ||
                "The requested sub product record could not be fetched."}
            </p>
            <div className="flex justify-center gap-2.5 pt-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => router.push("/admin/master/sub-product")}
              >
                Back to Sub Products
              </Button>
              <Button
                type="button"
                variant="teal"
                size="sm"
                onClick={() => void subProductQuery.refetch()}
              >
                Retry
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col min-h-full">
      <FormLoadingOverlay
        visible={(isEdit && subProductQuery.isLoading) || isSubmitting}
        message={
          isEdit && subProductQuery.isLoading
            ? "Loading sub product details..."
            : isEdit
              ? "Updating sub product..."
              : "Creating sub product..."
        }
      />

      <PageHeader
        title={isEdit ? "UPDATE SUB PRODUCT" : "CREATE SUB PRODUCT"}
        description={
          isEdit
            ? "Modify sub product benefits, sum insured tiers, and riders."
            : "Configure a new sub product with hospitalisation limits, sum insured, and riders."
        }
        breadcrumbs={[
          { label: "Master", href: "/dashboard" },
          { label: "Product", href: "/admin/master/sub-product" },
          { label: isEdit ? "Update Sub Product" : "Create Sub Product" },
        ]}
        backButton={
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => router.push("/admin/master/sub-product")}
            className="gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Sub Products
          </Button>
        }
      />

      <form
        onSubmit={handleSubmit}
        noValidate
        className="flex-1 p-3.5 sm:p-5 2xl:p-6 space-y-4 sm:space-y-5 2xl:space-y-6"
      >
        <FormSectionCard
          title="Sub Product Details"
          description="Select parent product, renewal year, and sub product name."
          icon={Layers}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4 2xl:gap-5">
            <div>
              <FormFieldLabel htmlFor="subproduct-sub_product_name">
                Sub Product Name
              </FormFieldLabel>
              <Input
                id="subproduct-sub_product_name"
                type="text"
                placeholder="e.g. OPTIMA SECURE PLUS"
                value={values.sub_product_name}
                onChange={(e) =>
                  updateField("sub_product_name", e.target.value)
                }
                error={errors.sub_product_name}
                className="h-11 uppercase"
              />
              <FormFieldError message={errors.sub_product_name} />
            </div>

            <div>
              <FormFieldLabel htmlFor="subproduct-product_uuid">
                Select Product
              </FormFieldLabel>
              <AppSelect
                id="subproduct-product_uuid"
                options={productOptions}
                value={values.product_uuid}
                onChange={(val) => updateField("product_uuid", val)}
                placeholder="Select parent product..."
                searchPlaceholder="Search product..."
                isLoading={productsQuery.isLoading}
                error={Boolean(errors.product_uuid)}
              />
              <FormFieldError message={errors.product_uuid} />
            </div>

            <div>
              <FormFieldLabel htmlFor="subproduct-year">
                Renewal Year
              </FormFieldLabel>
              <AppSelect
                id="subproduct-year"
                searchable={false}
                options={yearOptions}
                value={values.year}
                onChange={(val) => updateField("year", val)}
                placeholder="Select year..."
                error={Boolean(errors.year)}
              />
              <FormFieldError message={errors.year} />
            </div>
          </div>
        </FormSectionCard>

        <FormSectionCard
          title="Hospitalisation Coverage"
          description="Specify pre-hospitalisation and post-hospitalisation coverage days."
          icon={Hospital}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4 2xl:gap-5">
            <div>
              <FormFieldLabel htmlFor="subproduct-pre_hospital">
                Pre Hospitalisation
              </FormFieldLabel>
              <Input
                id="subproduct-pre_hospital"
                type="text"
                placeholder="e.g. 60 DAYS"
                value={values.pre_hospital}
                onChange={(e) => updateField("pre_hospital", e.target.value)}
                error={errors.pre_hospital}
                className="h-11"
              />
              <FormFieldError message={errors.pre_hospital} />
            </div>

            <div>
              <FormFieldLabel htmlFor="subproduct-post_hospital">
                Post Hospitalisation
              </FormFieldLabel>
              <Input
                id="subproduct-post_hospital"
                type="text"
                placeholder="e.g. 180 DAYS"
                value={values.post_hospital}
                onChange={(e) => updateField("post_hospital", e.target.value)}
                error={errors.post_hospital}
                className="h-11"
              />
              <FormFieldError message={errors.post_hospital} />
            </div>
          </div>
        </FormSectionCard>

        <SumInsuredTableSection
          rows={sumInsuredRows}
          onChangeRows={(next) => {
            setSumInsuredRows(next);
            if (errors.sum_insured) {
              setErrors((prev) => ({ ...prev, sum_insured: undefined }));
            }
          }}
          editingRowId={editingSumId}
          onEditingChange={setEditingSumId}
          error={errors.sum_insured}
        />

        <CopaymentRidersSection
          copaymentEnabled={values.copayment_enabled}
          copaymentValue={values.copayment}
          copaymentError={errors.copayment}
          onToggleCopayment={(checked) => {
            updateField("copayment_enabled", checked);
            if (!checked) updateField("copayment", "");
          }}
          onChangeCopayment={(val) => updateField("copayment", val)}
          riderEnabled={values.rider_enabled}
          riders={riderRows}
          ridersError={errors.riders}
          onToggleRider={(checked) => {
            updateField("rider_enabled", checked);
            if (errors.riders) {
              setErrors((prev) => ({ ...prev, riders: undefined }));
            }
          }}
          onChangeRiders={(next) => {
            setRiderRows(next);
            if (errors.riders) {
              setErrors((prev) => ({ ...prev, riders: undefined }));
            }
          }}
          editingRiderId={editingRiderId}
          onEditingRiderChange={setEditingRiderId}
          disableCheckboxes={Boolean(editingSumId || editingRiderId)}
        />

        <div className="sticky bottom-2 z-10 flex flex-row items-center justify-end gap-2.5 sm:gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-xs px-3.5 py-3 sm:px-5 sm:py-3.5 2xl:px-6 2xl:py-4 shadow-sm">
          <Button
            type="button"
            variant="secondary"
            onClick={() => router.push("/admin/master/sub-product")}
            disabled={isSubmitting}
            className="flex-1 sm:flex-none sm:min-w-[130px]"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="teal"
            isLoading={isSubmitting}
            className="flex-1 sm:flex-none gap-2 sm:min-w-[180px] font-semibold"
          >
            {isEdit ? (
              <>
                <Save className="h-4 w-4" />
                Update Sub Product
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Create Sub Product
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
