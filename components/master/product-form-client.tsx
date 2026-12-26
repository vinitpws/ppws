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
import {
  useCreateProductMutation,
  useProductByIdQuery,
  useUpdateProductMutation,
} from "@/queries/master/product.queries";
import { useCompaniesQuery } from "@/queries/master/company.queries";
import { useProductCategoriesQuery } from "@/queries/master/product-category.queries";
import type { MasterStatus, ProductFormValues } from "@/types/product-master";
import {
  getProductAutoFillValues,
  useRegisterAutoFill,
} from "@/helpers/auto-fill.helper";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  PackageCheck,
  Save,
} from "lucide-react";
import { toast } from "sonner";

const INITIAL_FORM: ProductFormValues = {
  product_name: "",
  insurance_company_uuid: "",
  product_category_uuid: "",
  status: "ACTIVE",
};

type FormErrors = Partial<Record<keyof ProductFormValues, string>>;

export function ProductFormClient({ mode }: { mode: "create" | "edit" }) {
  const router = useRouter();
  const params = useParams<{ id?: string }>();
  const productId =
    mode === "edit" && typeof params?.id === "string" ? params.id : "";
  const isEdit = mode === "edit";

  const productQuery = useProductByIdQuery(productId);
  const companiesQuery = useCompaniesQuery({
    page: 1,
    page_size: 200,
    status: "ACTIVE",
  });
  const categoriesQuery = useProductCategoriesQuery({
    page: 1,
    per_page: 200,
    status: "ACTIVE",
  });

  const createMutation = useCreateProductMutation();
  const updateMutation = useUpdateProductMutation();

  const [values, setValues] = useState<ProductFormValues>(INITIAL_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [hydratedId, setHydratedId] = useState("");

  useEffect(() => {
    if (!isEdit || !productQuery.data) return;
    const p = productQuery.data;
    if (hydratedId === p.uuid) return;

    setValues({
      product_name: p.product_name || "",
      insurance_company_uuid: p.insurance_company_uuid || "",
      product_category_uuid: p.product_category_uuid || "",
      status: p.status || "ACTIVE",
    });
    setErrors({});
    setHydratedId(p.uuid);
  }, [isEdit, productQuery.data, hydratedId]);

  const companyOptions: AppSelectOption[] = useMemo(() => {
    const list = (companiesQuery.data?.items ?? []).map((c) => ({
      label: c.insurance_company_name,
      value: c.uuid,
    }));
    if (
      values.insurance_company_uuid &&
      !list.some((o) => o.value === values.insurance_company_uuid)
    ) {
      list.unshift({
        label:
          productQuery.data?.insurance_company_name ||
          `Company (${values.insurance_company_uuid})`,
        value: values.insurance_company_uuid,
      });
    }
    return list;
  }, [
    companiesQuery.data?.items,
    values.insurance_company_uuid,
    productQuery.data,
  ]);

  const categoryOptions: AppSelectOption[] = useMemo(() => {
    const list = (categoriesQuery.data?.items ?? []).map((c) => ({
      label: c.product_category_name,
      value: c.uuid,
    }));
    if (
      values.product_category_uuid &&
      !list.some((o) => o.value === values.product_category_uuid)
    ) {
      list.unshift({
        label:
          productQuery.data?.product_category_name ||
          `Category (${values.product_category_uuid})`,
        value: values.product_category_uuid,
      });
    }
    return list;
  }, [
    categoriesQuery.data?.items,
    values.product_category_uuid,
    productQuery.data,
  ]);

  const updateField = <K extends keyof ProductFormValues>(
    field: K,
    nextVal: ProductFormValues[K]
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
    id: "master-product-form",
    label: "Product",
    onFill: () => {
      setValues(
        getProductAutoFillValues({
          companyOptions,
          categoryOptions,
          currentCompany: values.insurance_company_uuid,
          currentCategory: values.product_category_uuid,
        })
      );
      setErrors({});
      toast.success("Product form auto-filled.");
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: FormErrors = {};
    if (!values.product_name.trim()) {
      nextErrors.product_name = "Product Name is required.";
    }
    if (!values.insurance_company_uuid.trim()) {
      nextErrors.insurance_company_uuid = "Company Name is required.";
    }
    if (!values.product_category_uuid.trim()) {
      nextErrors.product_category_uuid = "Product Category is required.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      toast.error("Please review and fix the highlighted form errors.");
      return;
    }

    const payload = {
      product_name: values.product_name.trim().toUpperCase(),
      insurance_company_uuid: values.insurance_company_uuid.trim(),
      product_category_uuid: values.product_category_uuid.trim(),
      status: values.status,
    };

    try {
      if (isEdit && productId) {
        await updateMutation.mutateAsync({ id: productId, payload });
        toast.success(
          `Product "${payload.product_name}" updated successfully.`
        );
      } else {
        await createMutation.mutateAsync(payload);
        toast.success(
          `Product "${payload.product_name}" created successfully.`
        );
      }
      router.push("/admin/master/product");
    } catch (err: any) {
      if (err?.fieldErrors && typeof err.fieldErrors === "object") {
        const mapped: FormErrors = {};
        for (const [k, v] of Object.entries(err.fieldErrors)) {
          if (k in INITIAL_FORM) {
            mapped[k as keyof ProductFormValues] = Array.isArray(v)
              ? String(v[0])
              : String(v);
          }
        }
        if (Object.keys(mapped).length > 0) setErrors(mapped);
      }
      toast.error(
        err?.message || `Failed to ${isEdit ? "update" : "create"} product.`
      );
    }
  };

  if (isEdit && productQuery.isError) {
    return (
      <div className="p-3.5 sm:p-6 max-w-3xl mx-auto">
        <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-xs">
          <CardContent className="p-6 sm:p-10 text-center space-y-4">
            <AlertCircle className="mx-auto h-10 w-10 text-[var(--error)]" />
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Unable to load product details
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {(productQuery.error as Error)?.message ||
                "The requested product record could not be fetched."}
            </p>
            <div className="flex justify-center gap-2.5 pt-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => router.push("/admin/master/product")}
              >
                Back to Products
              </Button>
              <Button
                type="button"
                variant="teal"
                size="sm"
                onClick={() => void productQuery.refetch()}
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
        visible={(isEdit && productQuery.isLoading) || isSubmitting}
        message={
          isEdit && productQuery.isLoading
            ? "Loading product details..."
            : isEdit
              ? "Updating product..."
              : "Creating product..."
        }
      />

      <PageHeader
        title={isEdit ? "Update Product" : "Create Product"}
        description={
          isEdit ? "Modify product details" : "Add a new product to the system"
        }
        breadcrumbs={[
          { label: "Master", href: "/dashboard" },
          { label: "Product", href: "/admin/master/product" },
          { label: isEdit ? "Update" : "Create" },
        ]}
        backButton={
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => router.push("/admin/master/product")}
            className="gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Products
          </Button>
        }
      />

      <form
        onSubmit={handleSubmit}
        noValidate
        className="flex-1 p-3.5 sm:p-5 2xl:p-6 space-y-4 sm:space-y-5 2xl:space-y-6"
      >
        <FormSectionCard
          title="Product Information"
          description="Specify product name, partner insurance company, category, and status."
          icon={PackageCheck}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4 2xl:gap-5">
            <div>
              <FormFieldLabel htmlFor="product-product_name">
                Product Name
              </FormFieldLabel>
              <Input
                id="product-product_name"
                type="text"
                placeholder="e.g. OPTIMA SECURE"
                value={values.product_name}
                onChange={(e) => updateField("product_name", e.target.value)}
                error={errors.product_name}
                className="h-11 uppercase"
              />
              <FormFieldError message={errors.product_name} />
            </div>

            <div>
              <FormFieldLabel htmlFor="product-insurance_company_uuid">
                Company Name
              </FormFieldLabel>
              <AppSelect
                id="product-insurance_company_uuid"
                options={companyOptions}
                value={values.insurance_company_uuid}
                onChange={(val) => updateField("insurance_company_uuid", val)}
                placeholder="Select insurance company..."
                searchPlaceholder="Search company..."
                isLoading={companiesQuery.isLoading}
                error={Boolean(errors.insurance_company_uuid)}
              />
              <FormFieldError message={errors.insurance_company_uuid} />
            </div>

            <div>
              <FormFieldLabel htmlFor="product-product_category_uuid">
                Product Category
              </FormFieldLabel>
              <AppSelect
                id="product-product_category_uuid"
                options={categoryOptions}
                value={values.product_category_uuid}
                onChange={(val) => updateField("product_category_uuid", val)}
                placeholder="Select product category..."
                searchPlaceholder="Search category..."
                isLoading={categoriesQuery.isLoading}
                error={Boolean(errors.product_category_uuid)}
              />
              <FormFieldError message={errors.product_category_uuid} />
            </div>

            <div>
              <FormFieldLabel htmlFor="product-status">Status</FormFieldLabel>
              <AppSelect
                id="product-status"
                searchable={false}
                options={[
                  { label: "ACTIVE", value: "ACTIVE" },
                  { label: "DEACTIVE", value: "DEACTIVE" },
                ]}
                value={values.status}
                onChange={(val) => updateField("status", val as MasterStatus)}
                placeholder="Select status..."
              />
            </div>
          </div>
        </FormSectionCard>

        <div className="sticky bottom-2 z-10 flex flex-row items-center justify-end gap-2.5 sm:gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-xs px-3.5 py-3 sm:px-5 sm:py-3.5 2xl:px-6 2xl:py-4 shadow-sm">
          <Button
            type="button"
            variant="secondary"
            onClick={() => router.push("/admin/master/product")}
            disabled={isSubmitting}
            className="flex-1 sm:flex-none sm:min-w-[130px]"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="teal"
            isLoading={isSubmitting}
            className="flex-1 sm:flex-none gap-2 sm:min-w-[170px] font-semibold"
          >
            {isEdit ? (
              <>
                <Save className="h-4 w-4" />
                Update Product
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Create Product
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
