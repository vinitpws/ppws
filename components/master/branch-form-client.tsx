"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FormLoadingOverlay } from "@/components/ui/form-primitives";
import {
  BranchAddressSection,
  BranchBasicSection,
} from "@/components/master/branch/branch-form-sections";
import {
  BRANCH_BACKEND_ERROR_KEY_MAP,
  buildBranchPayload,
  type BranchFormErrors,
  INITIAL_BRANCH_FORM,
  validateBranchForm,
} from "@/components/master/branch/branch-validation";
import { COUNTRIES, INDIAN_STATES } from "@/lib/constants/india";
import {
  useBranchByIdQuery,
  useCreateBranchMutation,
  useUpdateBranchMutation,
} from "@/queries/master/branch.queries";
import type { BranchFormValues } from "@/types/branch";
import {
  getBranchAutoFillValues,
  useRegisterAutoFill,
} from "@/helpers/auto-fill.helper";
import { AlertCircle, ArrowLeft, CheckCircle2, Save } from "lucide-react";
import { toast } from "sonner";

export function BranchFormClient({ mode }: { mode: "create" | "edit" }) {
  const router = useRouter();
  const params = useParams<{ id?: string }>();
  const branchId =
    mode === "edit" && typeof params?.id === "string" ? params.id : "";
  const isEdit = mode === "edit";

  const branchQuery = useBranchByIdQuery(branchId);
  const createMutation = useCreateBranchMutation();
  const updateMutation = useUpdateBranchMutation();

  const [values, setValues] = useState<BranchFormValues>(INITIAL_BRANCH_FORM);
  const [errors, setErrors] = useState<BranchFormErrors>({});
  const [hydratedId, setHydratedId] = useState("");

  useEffect(() => {
    if (!isEdit || !branchQuery.data) return;
    const branch = branchQuery.data;
    if (hydratedId === branch.uuid) return;

    setValues({
      name: branch.name || "",
      branch_code: branch.branch_code || "",
      helpline_number: branch.helpline_number || "",
      email: branch.email || "",
      branch_manager_name: branch.branch_manager_name || "",
      branch_manager_email: branch.branch_manager_email || "",
      branch_manager_number: branch.branch_manager_number || "",
      country: branch.country || "INDIA",
      address_line_1: branch.address_line_1 || "",
      address_line_2: branch.address_line_2 || "",
      state: branch.state || "",
      city: branch.city || "",
      pincode: branch.pincode || "",
      status: branch.status || "ACTIVE",
      location_link: branch.location_link || "",
    });
    setErrors({});
    setHydratedId(branch.uuid);
  }, [isEdit, branchQuery.data, hydratedId]);

  const stateOptions = useMemo(
    () =>
      values.state && !INDIAN_STATES.includes(values.state)
        ? [values.state, ...INDIAN_STATES]
        : INDIAN_STATES,
    [values.state]
  );

  const countryOptions = useMemo(
    () =>
      values.country && !COUNTRIES.includes(values.country)
        ? [...COUNTRIES, values.country]
        : COUNTRIES,
    [values.country]
  );

  const updateField = <K extends keyof BranchFormValues>(
    field: K,
    nextVal: BranchFormValues[K]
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

  const handleDigits = (
    field: "helpline_number" | "branch_manager_number" | "pincode",
    raw: string,
    maxLen: number
  ) => updateField(field, raw.replace(/\D/g, "").slice(0, maxLen));

  useRegisterAutoFill({
    id: "master-branch-form",
    label: "Branch",
    onFill: () => {
      setValues(getBranchAutoFillValues());
      setErrors({});
      toast.success("Branch form auto-filled.");
    },
  });

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateBranchForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      toast.error("Please review and fix the highlighted form errors.");
      const firstKey = Object.keys(validationErrors)[0];
      const firstEl = document.getElementById(`branch-${firstKey}`);
      firstEl?.focus();
      firstEl?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    const payload = buildBranchPayload(values);
    try {
      if (isEdit && branchId) {
        await updateMutation.mutateAsync({ id: branchId, payload });
        toast.success(`Branch "${payload.name}" updated successfully.`);
      } else {
        await createMutation.mutateAsync(payload);
        toast.success(`Branch "${payload.name}" created successfully.`);
      }
      router.push("/admin/master/branch");
    } catch (err: any) {
      if (err?.fieldErrors && typeof err.fieldErrors === "object") {
        const mapped: BranchFormErrors = {};
        for (const [k, v] of Object.entries(err.fieldErrors)) {
          const targetKey = BRANCH_BACKEND_ERROR_KEY_MAP[k];
          if (targetKey) {
            mapped[targetKey] = Array.isArray(v) ? String(v[0]) : String(v);
          }
        }
        if (Object.keys(mapped).length > 0) {
          setErrors((prev) => ({ ...prev, ...mapped }));
        }
      }
      toast.error(
        err?.message ||
          `Failed to ${isEdit ? "update" : "create"} branch. Please try again.`
      );
    }
  };

  if (isEdit && branchQuery.isError) {
    return (
      <div className="p-3.5 sm:p-6 max-w-3xl mx-auto">
        <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-xs">
          <CardContent className="p-6 sm:p-10 text-center space-y-4">
            <AlertCircle className="mx-auto h-10 w-10 text-[var(--error)]" />
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Unable to load branch details
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {(branchQuery.error as Error)?.message ||
                "The requested branch record could not be fetched."}
            </p>
            <div className="flex justify-center gap-2.5 pt-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => router.push("/admin/master/branch")}
              >
                Back to Branches
              </Button>
              <Button
                type="button"
                variant="teal"
                size="sm"
                onClick={() => void branchQuery.refetch()}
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
        visible={(isEdit && branchQuery.isLoading) || isSubmitting}
        message={
          isEdit && branchQuery.isLoading
            ? "Loading branch details..."
            : isEdit
              ? "Updating branch office..."
              : "Creating branch office..."
        }
      />

      <PageHeader
        title={isEdit ? "Update Branch" : "Create Branch"}
        description={
          isEdit
            ? "Modify branch details, manager contacts, and office location."
            : "Register a new Prime Wealth Care branch office with manager and address details."
        }
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Master Entry", href: "/admin/master/branch" },
          { label: "Branch", href: "/admin/master/branch" },
          { label: isEdit ? "Update" : "Create" },
        ]}
        badge={
          isEdit && values.branch_code ? (
            <span className="inline-flex items-center rounded-md border border-[var(--teal)]/30 bg-[var(--section-teal)] px-2.5 py-0.5 font-mono text-xs font-bold text-[var(--teal-dark)]">
              {values.branch_code}
            </span>
          ) : undefined
        }
        backButton={
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => router.push("/admin/master/branch")}
            className="gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Branches
          </Button>
        }
      />

      <form
        onSubmit={handleSubmit}
        noValidate
        className="flex-1 p-3.5 sm:p-5 2xl:p-6 space-y-4 sm:space-y-5 2xl:space-y-6"
      >
        <BranchBasicSection
          values={values}
          errors={errors}
          countryOptions={countryOptions}
          updateField={updateField}
          handleDigits={handleDigits}
        />

        <BranchAddressSection
          values={values}
          errors={errors}
          stateOptions={stateOptions}
          updateField={updateField}
          handleDigits={handleDigits}
        />

        <div className="sticky bottom-2 z-10 flex flex-row items-center justify-end gap-2.5 sm:gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-xs px-3.5 py-3 sm:px-5 sm:py-3.5 2xl:px-6 2xl:py-4 shadow-sm">
          <Button
            type="button"
            variant="secondary"
            onClick={() => router.push("/admin/master/branch")}
            disabled={isSubmitting}
            className="flex-1 sm:flex-none sm:min-w-[130px]"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="teal"
            isLoading={isSubmitting}
            className="flex-1 sm:flex-none gap-2 sm:min-w-[160px] font-semibold"
          >
            {isEdit ? (
              <>
                <Save className="h-4 w-4" />
                Update Branch
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Create Branch
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
