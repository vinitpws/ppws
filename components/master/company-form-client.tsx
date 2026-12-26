"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  FormFieldError,
  FormLoadingOverlay,
  FormSectionCard,
} from "@/components/ui/form-primitives";
import {
  CompanyAddressLocationSections,
  CompanyBasicSection,
} from "@/components/master/company/company-form-sections";
import { CompanyLogoDropzone } from "@/components/master/company/company-logo-dropzone";
import {
  buildCompanyPayload,
  type CompanyFormErrors,
  INITIAL_COMPANY_FORM,
  matchStateCaseInsensitive,
  validateCompanyForm,
} from "@/components/master/company/company-validation";
import { COMPANY_STATES, INSURANCE_TYPES } from "@/lib/constants/india";
import {
  compressLogoImageForUpload,
  useCompanyByIdQuery,
  useCreateCompanyMutation,
  useUpdateCompanyMutation,
} from "@/queries/master/company.queries";
import {
  deleteUploadedImage,
  useImageUploader,
} from "@/hooks/use-image-uploader";
import type { CompanyFormValues, InsuranceType } from "@/types/company";
import {
  createCompanyLogoSampleFile,
  getCompanyAutoFillValues,
  useRegisterAutoFill,
} from "@/helpers/auto-fill.helper";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ImagePlus,
  Save,
} from "lucide-react";
import { toast } from "sonner";

export function CompanyFormClient({ mode }: { mode: "create" | "edit" }) {
  const router = useRouter();
  const params = useParams<{ id?: string }>();
  const companyId =
    mode === "edit" && typeof params?.id === "string" ? params.id : "";
  const isEdit = mode === "edit";

  const companyQuery = useCompanyByIdQuery(companyId);
  const createMutation = useCreateCompanyMutation();
  const updateMutation = useUpdateCompanyMutation();
  const uploadLogoMutation = useImageUploader();

  const [values, setValues] = useState<CompanyFormValues>(INITIAL_COMPANY_FORM);
  const [errors, setErrors] = useState<CompanyFormErrors>({});
  const [hydratedId, setHydratedId] = useState("");
  const [confirmRemoveLogoOpen, setConfirmRemoveLogoOpen] = useState(false);
  const [isDeletingLogo, setIsDeletingLogo] = useState(false);

  useEffect(() => {
    if (!isEdit || !companyQuery.data) return;
    const c = companyQuery.data;
    if (hydratedId === c.uuid) return;

    const matchedType = INSURANCE_TYPES.find(
      (t) => t.toLowerCase() === String(c.insurance_type || "").toLowerCase()
    );

    setValues({
      insurance_company_name: c.insurance_company_name || "",
      ado_code: c.ado_code || "",
      short_name: c.short_name || "",
      helpline_no: c.helpline_no || "",
      email: c.email || "",
      zone_head: c.zone_head || "",
      zone_head_mobile: c.zone_head_mobile || "",
      zone_head_email: c.zone_head_email || "",
      company_logo:
        c.company_logo_uuid ||
        (!c.company_logo?.startsWith("http") ? c.company_logo : "") ||
        "",
      company_logo_preview: c.company_logo || "",
      insurance_type: (matchedType || "") as InsuranceType | "",
      address_line1: c.address_line1 || "",
      address_line2: c.address_line2 || "",
      city: c.city || "",
      state: matchStateCaseInsensitive(c.state || ""),
      pincode: c.pincode || "",
      status: c.status || "ACTIVE",
    });
    setErrors({});
    setHydratedId(c.uuid);
  }, [isEdit, companyQuery.data, hydratedId]);

  const stateOptions = useMemo(
    () =>
      values.state &&
      !COMPANY_STATES.some(
        (s) => s.toLowerCase() === values.state.toLowerCase()
      )
        ? [values.state, ...COMPANY_STATES]
        : COMPANY_STATES,
    [values.state]
  );

  const updateField = <K extends keyof CompanyFormValues>(
    field: K,
    nextVal: CompanyFormValues[K]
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
    field: "zone_head_mobile" | "pincode",
    raw: string,
    maxLen: number
  ) => updateField(field, raw.replace(/\D/g, "").slice(0, maxLen));

  const handleLogoUpload = async (file: File) => {
    try {
      const optimizedFile = await compressLogoImageForUpload(file);
      const formData = new FormData();
      formData.append("files", optimizedFile);

      const uploaded = await uploadLogoMutation.mutateAsync({
        type: "company_logo",
        formData,
      });
      setValues((prev) => ({
        ...prev,
        company_logo: uploaded.uuid || uploaded.url,
        company_logo_preview: uploaded.url,
      }));
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy.company_logo;
        return copy;
      });
    } catch {
      // Handled by useImageUploader onError toast
    }
  };

  const handleConfirmRemoveLogo = async () => {
    try {
      setIsDeletingLogo(true);
      if (values.company_logo && !values.company_logo.startsWith("http")) {
        await deleteUploadedImage(values.company_logo).catch(() => undefined);
      }
      setValues((prev) => ({
        ...prev,
        company_logo: "",
        company_logo_preview: "",
      }));
      setConfirmRemoveLogoOpen(false);
    } finally {
      setIsDeletingLogo(false);
    }
  };

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  useRegisterAutoFill({
    id: "master-company-form",
    label: "Company",
    onFill: async () => {
      const sample = getCompanyAutoFillValues({
        company_logo: values.company_logo,
        company_logo_preview: values.company_logo_preview,
      });
      setValues(sample);
      setErrors({});
      if (!values.company_logo) {
        await handleLogoUpload(createCompanyLogoSampleFile());
      }
      toast.success("Company form auto-filled.");
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateCompanyForm(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      toast.error("Please review and fix the highlighted form errors.");
      const firstKey = Object.keys(validationErrors)[0];
      const firstEl = document.getElementById(`company-${firstKey}`);
      firstEl?.focus();
      firstEl?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    const payload = buildCompanyPayload(values);
    try {
      if (isEdit && companyId) {
        await updateMutation.mutateAsync({ id: companyId, payload });
        toast.success(
          `Company "${payload.insurance_company_name}" updated successfully.`
        );
      } else {
        await createMutation.mutateAsync(payload);
        toast.success(
          `Company "${payload.insurance_company_name}" created successfully.`
        );
      }
      router.push("/admin/master/company");
    } catch (err: any) {
      if (err?.fieldErrors && typeof err.fieldErrors === "object") {
        const mapped: CompanyFormErrors = {};
        for (const [k, v] of Object.entries(err.fieldErrors)) {
          if (k in INITIAL_COMPANY_FORM) {
            mapped[k as keyof CompanyFormValues] = Array.isArray(v)
              ? String(v[0])
              : String(v);
          }
        }
        if (Object.keys(mapped).length > 0) {
          setErrors((prev) => ({ ...prev, ...mapped }));
        }
      }
      toast.error(
        err?.message ||
          `Failed to ${isEdit ? "update" : "create"} company. Please try again.`
      );
    }
  };

  if (isEdit && companyQuery.isError) {
    return (
      <div className="p-3.5 sm:p-6 max-w-3xl mx-auto">
        <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-xs">
          <CardContent className="p-6 sm:p-10 text-center space-y-4">
            <AlertCircle className="mx-auto h-10 w-10 text-[var(--error)]" />
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Unable to load company details
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {(companyQuery.error as Error)?.message ||
                "The requested company record could not be fetched."}
            </p>
            <div className="flex justify-center gap-2.5 pt-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => router.push("/admin/master/company")}
              >
                Back to Companies
              </Button>
              <Button
                type="button"
                variant="teal"
                size="sm"
                onClick={() => void companyQuery.refetch()}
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
        visible={(isEdit && companyQuery.isLoading) || isSubmitting}
        message={
          isEdit && companyQuery.isLoading
            ? "Loading company details..."
            : isEdit
              ? "Updating insurance company..."
              : "Creating insurance company..."
        }
      />

      <PageHeader
        title={isEdit ? "Update Company" : "Create Company"}
        description={
          isEdit
            ? "Modify insurance company profile, zone head contacts, location, and logo."
            : "Register a new insurance partner company with zone head details and logo."
        }
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Master Entry", href: "/admin/master/company" },
          { label: "Companies", href: "/admin/master/company" },
          { label: isEdit ? "Update" : "Create" },
        ]}
        badge={
          isEdit && values.short_name ? (
            <span className="inline-flex items-center rounded-md border border-[var(--teal)]/30 bg-[var(--section-teal)] px-2.5 py-0.5 font-mono text-xs font-bold text-[var(--teal-dark)]">
              {values.short_name}
            </span>
          ) : undefined
        }
        backButton={
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => router.push("/admin/master/company")}
            className="gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Companies
          </Button>
        }
      />

      <form
        onSubmit={handleSubmit}
        noValidate
        className="flex-1 p-3.5 sm:p-5 2xl:p-6 space-y-4 sm:space-y-5 2xl:space-y-6"
      >
        <CompanyBasicSection
          values={values}
          errors={errors}
          updateField={updateField}
        />

        <CompanyAddressLocationSections
          values={values}
          errors={errors}
          stateOptions={stateOptions}
          updateField={updateField}
          handleDigits={handleDigits}
          renderRightColumn={
            <FormSectionCard
              title="Company Logo Upload"
              description="Upload the official company logo (PNG, JPG, SVG, or WEBP)."
              icon={ImagePlus}
              className="h-full"
            >
              <CompanyLogoDropzone
                logoUuid={values.company_logo}
                previewUrl={values.company_logo_preview}
                isUploading={uploadLogoMutation.isPending}
                hasError={Boolean(errors.company_logo)}
                onUploadFile={handleLogoUpload}
                onRemove={() => setConfirmRemoveLogoOpen(true)}
              />
              <FormFieldError message={errors.company_logo} />
            </FormSectionCard>
          }
        />

        <ConfirmDialog
          open={confirmRemoveLogoOpen}
          onOpenChange={setConfirmRemoveLogoOpen}
          title="Remove Company Logo?"
          description="Are you sure you want to remove the uploaded company logo?"
          confirmText="Yes, Remove"
          cancelText="No, Cancel"
          variant="danger"
          isLoading={isDeletingLogo}
          onConfirm={handleConfirmRemoveLogo}
        />

        <div className="sticky bottom-2 z-10 flex flex-row items-center justify-end gap-2.5 sm:gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-xs px-3.5 py-3 sm:px-5 sm:py-3.5 2xl:px-6 2xl:py-4 shadow-sm">
          <Button
            type="button"
            variant="secondary"
            onClick={() => router.push("/admin/master/company")}
            disabled={isSubmitting || uploadLogoMutation.isPending}
            className="flex-1 sm:flex-none sm:min-w-[130px]"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="teal"
            isLoading={isSubmitting}
            disabled={uploadLogoMutation.isPending}
            className="flex-1 sm:flex-none gap-2 sm:min-w-[170px] font-semibold"
          >
            {isEdit ? (
              <>
                <Save className="h-4 w-4" />
                Update Company
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                Create Company
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
