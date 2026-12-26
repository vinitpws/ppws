"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { AppSelectOption } from "@/components/ui/app-select";
import { FormLoadingOverlay } from "@/components/ui/form-primitives";
import { AgencyFormSections } from "@/components/master/agency/agency-form-sections";
import {
  AGENCY_BACKEND_ERROR_KEY_MAP,
  type AgencyFormErrors,
  buildAgencyPayload,
  INITIAL_AGENCY_FORM,
  matchAgencyCity,
  matchAgencyCountry,
  matchAgencyState,
  validateAgencyForm,
} from "@/components/master/agency/agency-validation";
import {
  AGENCY_CITIES,
  AGENCY_STATES,
  COUNTRIES,
} from "@/lib/constants/india";
import {
  useAgencyByIdQuery,
  useCreateAgencyMutation,
  useUpdateAgencyMutation,
} from "@/queries/master/agency.queries";
import { useCompaniesQuery } from "@/queries/master/company.queries";
import { useBranchesQuery } from "@/queries/master/branch.queries";
import type { AgencyFormValues } from "@/types/agency";
import {
  getAgencyAutoFillValues,
  useRegisterAutoFill,
} from "@/helpers/auto-fill.helper";
import { AlertCircle, ArrowLeft, CheckCircle2, Save } from "lucide-react";
import { toast } from "sonner";

export function AgencyFormClient({ mode }: { mode: "create" | "edit" }) {
  const router = useRouter();
  const params = useParams<{ id?: string }>();
  const agencyId =
    mode === "edit" && typeof params?.id === "string" ? params.id : "";
  const isEdit = mode === "edit";

  const agencyQuery = useAgencyByIdQuery(agencyId);
  const companiesQuery = useCompaniesQuery({
    page: 1,
    page_size: 200,
    status: "ACTIVE",
  });
  const branchesQuery = useBranchesQuery({
    page: 1,
    per_page: 200,
    status: "ACTIVE",
  });

  const createMutation = useCreateAgencyMutation();
  const updateMutation = useUpdateAgencyMutation();

  const [values, setValues] = useState<AgencyFormValues>(INITIAL_AGENCY_FORM);
  const [errors, setErrors] = useState<AgencyFormErrors>({});
  const [hydratedId, setHydratedId] = useState("");

  // Populate Edit mode form from GetAgencyByIdApi
  useEffect(() => {
    if (!isEdit || !agencyQuery.data) return;
    const ag = agencyQuery.data;
    if (hydratedId === ag.uuid) return;

    setValues({
      select_company: ag.insurance_company_uuid || "",
      select_branch: ag.pws_branch_uuid || "",
      agency_code: ag.agency_code || "",
      agency_name: ag.agency_name || "",
      license_no: ag.license_no || "",
      license_valid_from: ag.license_valid_from || "",
      license_valid_till: ag.license_valid_till || "",
      branch_manager_name: ag.branch_manager_name || "",
      branch_manager_number: ag.branch_manager_number || "",
      sales_manager_name: ag.sales_manager_name || "",
      sales_manager_number: ag.sales_manager_number || "",
      company_percentage: ag.company_percentage || "0",
      helpline_number: ag.helpline_number || "",
      email: ag.email || "",
      address_line1: ag.address_line1 || "",
      address_line2: ag.address_line2 || "",
      state: matchAgencyState(ag.state || ""),
      city: matchAgencyCity(ag.city || ""),
      country: matchAgencyCountry(ag.country || "INDIA"),
      status: ag.status || "ACTIVE",
      pincode: ag.pincode || "",
    });
    setErrors({});
    setHydratedId(ag.uuid);
  }, [isEdit, agencyQuery.data, hydratedId]);

  const companyOptions: AppSelectOption[] = useMemo(() => {
    const list = (companiesQuery.data?.items ?? []).map((c) => ({
      label: c.insurance_company_name,
      value: c.uuid,
    }));
    if (
      values.select_company &&
      !list.some((o) => o.value === values.select_company)
    ) {
      list.unshift({
        label:
          agencyQuery.data?.company_name || `Company (${values.select_company})`,
        value: values.select_company,
      });
    }
    return list;
  }, [companiesQuery.data?.items, values.select_company, agencyQuery.data]);

  const branchOptions: AppSelectOption[] = useMemo(() => {
    const list = (branchesQuery.data?.items ?? []).map((b) => ({
      label: b.name,
      value: b.uuid,
    }));
    if (
      values.select_branch &&
      !list.some((o) => o.value === values.select_branch)
    ) {
      list.unshift({
        label:
          agencyQuery.data?.branch_name || `Branch (${values.select_branch})`,
        value: values.select_branch,
      });
    }
    return list;
  }, [branchesQuery.data?.items, values.select_branch, agencyQuery.data]);

  const stateOptions: AppSelectOption[] = useMemo(() => {
    const base =
      values.state &&
      !AGENCY_STATES.some(
        (s) => s.toLowerCase() === values.state.toLowerCase()
      )
        ? [values.state, ...AGENCY_STATES]
        : AGENCY_STATES;
    return base.map((s) => ({ label: s, value: s }));
  }, [values.state]);

  const cityOptions: AppSelectOption[] = useMemo(() => {
    const base =
      values.city &&
      !AGENCY_CITIES.some((c) => c.toLowerCase() === values.city.toLowerCase())
        ? [values.city, ...AGENCY_CITIES]
        : AGENCY_CITIES;
    return base.map((c) => ({ label: c, value: c }));
  }, [values.city]);

  const countryOptions: AppSelectOption[] = useMemo(() => {
    const base =
      values.country &&
      !COUNTRIES.some((c) => c.toLowerCase() === values.country.toLowerCase())
        ? [...COUNTRIES, values.country]
        : COUNTRIES;
    return base.map((c) => ({ label: c, value: c }));
  }, [values.country]);

  const updateField = <K extends keyof AgencyFormValues>(
    field: K,
    nextVal: AgencyFormValues[K]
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
    id: "master-agency-form",
    label: "Agency",
    onFill: () => {
      setValues(
        getAgencyAutoFillValues({
          companyOptions,
          branchOptions,
          currentCompany: values.select_company,
          currentBranch: values.select_branch,
        })
      );
      setErrors({});
      toast.success("Agency form auto-filled.");
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateAgencyForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      toast.error("Please review and fix the highlighted form errors.");
      const firstKey = Object.keys(validationErrors)[0];
      const firstEl = document.getElementById(`agency-${firstKey}`);
      firstEl?.focus();
      firstEl?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    const payload = buildAgencyPayload(values);
    try {
      if (isEdit && agencyId) {
        await updateMutation.mutateAsync({ id: agencyId, payload });
        toast.success(`Agency "${payload.agency_name}" updated successfully.`);
      } else {
        await createMutation.mutateAsync(payload);
        toast.success(`Agency "${payload.agency_name}" created successfully.`);
      }
      router.push("/admin/master/agency");
    } catch (err: any) {
      if (err?.fieldErrors && typeof err.fieldErrors === "object") {
        const mapped: AgencyFormErrors = {};
        for (const [k, v] of Object.entries(err.fieldErrors)) {
          const targetKey = AGENCY_BACKEND_ERROR_KEY_MAP[k];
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
          `Failed to ${isEdit ? "update" : "create"} agency. Please try again.`
      );
    }
  };

  if (isEdit && agencyQuery.isError) {
    return (
      <div className="p-3.5 sm:p-6 max-w-3xl mx-auto">
        <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-xs">
          <CardContent className="p-6 sm:p-10 text-center space-y-4">
            <AlertCircle className="mx-auto h-10 w-10 text-[var(--error)]" />
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Unable to load agency details
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {(agencyQuery.error as Error)?.message ||
                "The requested agency record could not be fetched."}
            </p>
            <div className="flex justify-center gap-2.5 pt-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => router.push("/admin/master/agency")}
              >
                Back to Agencies
              </Button>
              <Button
                type="button"
                variant="teal"
                size="sm"
                onClick={() => void agencyQuery.refetch()}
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
        visible={(isEdit && agencyQuery.isLoading) || isSubmitting}
        message={
          isEdit && agencyQuery.isLoading
            ? "Loading agency details..."
            : isEdit
              ? "Updating agency details..."
              : "Creating new agency..."
        }
      />

      <PageHeader
        title={isEdit ? "Update Agency" : "Create Agency"}
        description={isEdit ? "Update details" : "Register new agency"}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Master Entry", href: "/admin/master/agency" },
          { label: "Agency", href: "/admin/master/agency" },
          { label: isEdit ? "Update" : "Create" },
        ]}
        badge={
          isEdit && values.agency_code ? (
            <span className="inline-flex items-center rounded-md border border-[var(--teal)]/30 bg-[var(--section-teal)] px-2.5 py-0.5 font-mono text-xs font-bold text-[var(--teal-dark)]">
              {values.agency_code}
            </span>
          ) : undefined
        }
        backButton={
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => router.push("/admin/master/agency")}
            className="gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Agencies
          </Button>
        }
      />

      <form
        onSubmit={handleSubmit}
        noValidate
        className="flex-1 p-3.5 sm:p-5 2xl:p-6 space-y-4 sm:space-y-5 2xl:space-y-6"
      >
        <AgencyFormSections
          values={values}
          errors={errors}
          companyOptions={companyOptions}
          branchOptions={branchOptions}
          companiesLoading={companiesQuery.isLoading}
          branchesLoading={branchesQuery.isLoading}
          stateOptions={stateOptions}
          cityOptions={cityOptions}
          countryOptions={countryOptions}
          updateField={updateField}
        />

        <div className="sticky bottom-2 z-10 flex flex-row items-center justify-end gap-2.5 sm:gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-xs px-3.5 py-3 sm:px-5 sm:py-3.5 2xl:px-6 2xl:py-4 shadow-sm">
          <Button
            type="button"
            variant="secondary"
            onClick={() => router.push("/admin/master/agency")}
            disabled={isSubmitting}
            className="flex-1 sm:flex-none sm:min-w-[130px]"
          >
            CANCEL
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
                Update Agency
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Create Agency
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
