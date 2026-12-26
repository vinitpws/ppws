"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AppSelect } from "@/components/ui/app-select";
import {
  FormFieldError,
  FormFieldLabel,
  FormLoadingOverlay,
  FormSectionCard,
} from "@/components/ui/form-primitives";
import {
  useCreateProductCategoryMutation,
  useProductCategoryByIdQuery,
  useUpdateProductCategoryMutation,
} from "@/queries/master/product-category.queries";
import type {
  MasterStatus,
  ProductCategoryFormValues,
} from "@/types/product-master";
import {
  getProductCategoryAutoFillValues,
  useRegisterAutoFill,
} from "@/helpers/auto-fill.helper";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Layers,
  Save,
} from "lucide-react";
import { toast } from "sonner";

const INITIAL_FORM: ProductCategoryFormValues = {
  product_category_name: "",
  status: "ACTIVE",
};

type FormErrors = Partial<Record<keyof ProductCategoryFormValues, string>>;

export function ProductCategoryFormClient({
  mode,
}: {
  mode: "create" | "edit";
}) {
  const router = useRouter();
  const params = useParams<{ id?: string }>();
  const categoryId =
    mode === "edit" && typeof params?.id === "string" ? params.id : "";
  const isEdit = mode === "edit";

  const categoryQuery = useProductCategoryByIdQuery(categoryId);
  const createMutation = useCreateProductCategoryMutation();
  const updateMutation = useUpdateProductCategoryMutation();

  const [values, setValues] = useState<ProductCategoryFormValues>(INITIAL_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [hydratedId, setHydratedId] = useState("");

  useEffect(() => {
    if (!isEdit || !categoryQuery.data) return;
    const cat = categoryQuery.data;
    if (hydratedId === cat.uuid) return;

    setValues({
      product_category_name: cat.product_category_name || "",
      status: cat.status || "ACTIVE",
    });
    setErrors({});
    setHydratedId(cat.uuid);
  }, [isEdit, categoryQuery.data, hydratedId]);

  const updateField = <K extends keyof ProductCategoryFormValues>(
    field: K,
    nextVal: ProductCategoryFormValues[K]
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
    id: "master-product-category-form",
    label: "Product Category",
    onFill: () => {
      setValues(getProductCategoryAutoFillValues());
      setErrors({});
      toast.success("Product category form auto-filled.");
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: FormErrors = {};
    if (!values.product_category_name.trim()) {
      nextErrors.product_category_name = "Category Name is required.";
    }
    if (!values.status) {
      nextErrors.status = "Status is required.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      toast.error("Please review and fix the highlighted form errors.");
      return;
    }

    const payload = {
      product_category_name: values.product_category_name.trim().toUpperCase(),
      status: values.status,
    };

    try {
      if (isEdit && categoryId) {
        await updateMutation.mutateAsync({ id: categoryId, payload });
        toast.success(
          `Category "${payload.product_category_name}" updated successfully.`
        );
      } else {
        await createMutation.mutateAsync(payload);
        toast.success(
          `Category "${payload.product_category_name}" created successfully.`
        );
      }
      router.push("/admin/master/productcategory");
    } catch (err: any) {
      if (err?.fieldErrors && typeof err.fieldErrors === "object") {
        const mapped: FormErrors = {};
        for (const [k, v] of Object.entries(err.fieldErrors)) {
          if (k === "product_category_name" || k === "status") {
            mapped[k] = Array.isArray(v) ? String(v[0]) : String(v);
          }
        }
        if (Object.keys(mapped).length > 0) setErrors(mapped);
      }
      toast.error(
        err?.message ||
          `Failed to ${isEdit ? "update" : "create"} product category.`
      );
    }
  };

  if (isEdit && categoryQuery.isError) {
    return (
      <div className="p-3.5 sm:p-6 max-w-3xl mx-auto">
        <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-xs">
          <CardContent className="p-6 sm:p-10 text-center space-y-4">
            <AlertCircle className="mx-auto h-10 w-10 text-[var(--error)]" />
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Unable to load product category
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {(categoryQuery.error as Error)?.message ||
                "The requested category record could not be fetched."}
            </p>
            <div className="flex justify-center gap-2.5 pt-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => router.push("/admin/master/productcategory")}
              >
                Back to Categories
              </Button>
              <Button
                type="button"
                variant="teal"
                size="sm"
                onClick={() => void categoryQuery.refetch()}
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
        visible={(isEdit && categoryQuery.isLoading) || isSubmitting}
        message={
          isEdit && categoryQuery.isLoading
            ? "Loading category details..."
            : isEdit
              ? "Updating product category..."
              : "Creating product category..."
        }
      />

      <PageHeader
        title={isEdit ? "UPDATE PRODUCT CATEGORY" : "CREATE PRODUCT CATEGORY"}
        description={
          isEdit ? "Modify category details" : "Add a new product category"
        }
        breadcrumbs={[
          { label: "Master", href: "/dashboard" },
          { label: "Category", href: "/admin/master/productcategory" },
          {
            label: isEdit
              ? "Update Product Category"
              : "Create Product Category",
          },
        ]}
        backButton={
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => router.push("/admin/master/productcategory")}
            className="gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Categories
          </Button>
        }
      />

      <form
        onSubmit={handleSubmit}
        noValidate
        className="flex-1 p-3.5 sm:p-5 2xl:p-6 space-y-4 sm:space-y-5 2xl:space-y-6"
      >
        <FormSectionCard
          title="Category Information"
          description="Define the product category name and operational visibility."
          icon={Layers}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4 2xl:gap-5">
            <div>
              <FormFieldLabel htmlFor="category-product_category_name">
                Category Name
              </FormFieldLabel>
              <Input
                id="category-product_category_name"
                type="text"
                placeholder="ENTER CATEGORY NAME"
                value={values.product_category_name}
                onChange={(e) =>
                  updateField("product_category_name", e.target.value)
                }
                error={errors.product_category_name}
                className="h-11 uppercase"
              />
              <FormFieldError message={errors.product_category_name} />
            </div>

            <div>
              <FormFieldLabel htmlFor="category-status">Status</FormFieldLabel>
              <AppSelect
                id="category-status"
                searchable={false}
                options={[
                  { label: "ACTIVE", value: "ACTIVE" },
                  { label: "DEACTIVE", value: "DEACTIVE" },
                ]}
                value={values.status}
                onChange={(val) => updateField("status", val as MasterStatus)}
                placeholder="Select status..."
                error={Boolean(errors.status)}
              />
              <FormFieldError message={errors.status} />
            </div>
          </div>
        </FormSectionCard>

        <div className="sticky bottom-2 z-10 flex flex-row items-center justify-end gap-2.5 sm:gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-xs px-3.5 py-3 sm:px-5 sm:py-3.5 2xl:px-6 2xl:py-4 shadow-sm">
          <Button
            type="button"
            variant="secondary"
            onClick={() => router.push("/admin/master/productcategory")}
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
                Update Category
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Create Category
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
