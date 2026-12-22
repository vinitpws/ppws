"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FormLoadingOverlay } from "@/components/ui/form-primitives";
import { StepProgressBar } from "@/components/leader/shared/leader-stepper";
import { ConfirmBackDialog } from "@/components/leader/shared/leader-ui-primitives";
import { ManagerStep1Professional } from "@/components/leader/managers/steps/manager-step1-professional";
import { ManagerStep2Employee } from "@/components/leader/managers/steps/manager-step2-employee";
import { ManagerStep3Documents } from "@/components/leader/managers/steps/manager-step3-documents";
import { ManagerStep4Bank } from "@/components/leader/managers/steps/manager-step4-bank";
import {
  type ManagerFormErrors,
  buildManagerStepPayload,
  createInitialManagerForm,
  hydrateManagerForm,
  validateManagerStep,
} from "@/components/leader/managers/manager-validation";
import {
  useManagerDetailQuery,
  useSaveManagerStepMutation,
} from "@/queries/leader/leader.queries";
import type { ManagerFormValues, ManagerVariant } from "@/types/leader";
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

interface ManagerFormClientProps {
  variant: ManagerVariant;
  mode: "create" | "resume" | "update";
}

export function ManagerFormClient({ variant, mode }: ManagerFormClientProps) {
  const router = useRouter();
  const params = useParams<{ id?: string }>();
  const recordId =
    mode !== "create" && typeof params?.id === "string" ? params.id : "";

  const isSalesManager = variant === "sales_manager";
  const basePath = isSalesManager ? "/admin/sale_manager" : "/admin/risk-manager";
  const entityTitle = isSalesManager ? "Sales Manager" : "Risk Manager";

  const detailQuery = useManagerDetailQuery(recordId, variant);
  const saveStepMutation = useSaveManagerStepMutation(variant);

  const [currentStep, setCurrentStep] = useState(1);
  const [maxReachedStep, setMaxReachedStep] = useState(1);
  const [entityUuid, setEntityUuid] = useState(recordId);
  const [values, setValues] = useState<ManagerFormValues>(() =>
    createInitialManagerForm(variant)
  );
  const [errors, setErrors] = useState<ManagerFormErrors>({});
  const [hydratedId, setHydratedId] = useState("");
  const [busyUploads, setBusyUploads] = useState(0);
  const [confirmBackOpen, setConfirmBackOpen] = useState(false);

  useEffect(() => {
    if (mode === "create" || !detailQuery.data) return;
    if (hydratedId === detailQuery.data.uuid) return;
    const item = detailQuery.data;
    setValues(hydrateManagerForm(item, variant));
    setEntityUuid(item.uuid);

    const savedStep = Math.min(4, Math.max(1, item.step || 1));
    if (mode === "resume") {
      const nextStep = Math.min(savedStep + 1, 4);
      setCurrentStep(nextStep);
      setMaxReachedStep(nextStep);
    } else {
      setCurrentStep(savedStep);
      setMaxReachedStep(4);
    }
    setHydratedId(item.uuid);
  }, [mode, detailQuery.data, hydratedId, variant]);

  const updateField = useCallback(
    <K extends keyof ManagerFormValues>(field: K, val: ManagerFormValues[K]) => {
      setValues((prev) => ({ ...prev, [field]: val }));
      setErrors((prev) => {
        if (!prev[field]) return prev;
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    },
    []
  );

  const handleBusyCountChange = useCallback((delta: number) => {
    setBusyUploads((c) => Math.max(0, c + delta));
  }, []);

  const handleNextOrSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busyUploads > 0) {
      toast.info("Please wait until file upload/deletion completes.");
      return;
    }

    const validationErrors = validateManagerStep(currentStep, values, variant);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      toast.error("Please fix the highlighted validation errors.");
      return;
    }

    const payload = buildManagerStepPayload(
      currentStep,
      values,
      variant,
      entityUuid || undefined
    );

    try {
      const result = await saveStepMutation.mutateAsync(payload);
      if (result.uuid) {
        setEntityUuid(result.uuid);
      }

      if (currentStep < 4) {
        const nextStep = currentStep + 1;
        setCurrentStep(nextStep);
        setMaxReachedStep((prev) => Math.max(prev, nextStep));
        setErrors({});
        toast.success(`Step ${currentStep} saved successfully.`);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        toast.success(
          mode === "update"
            ? `${entityTitle} updated successfully.`
            : `${entityTitle} onboarding completed successfully.`
        );
        router.push(basePath);
      }
    } catch (err: any) {
      toast.error(err?.message || `Failed to save ${entityTitle} details.`);
    }
  };

  if (mode !== "create" && detailQuery.isError) {
    return (
      <div className="p-4 sm:p-6 max-w-3xl mx-auto">
        <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-xs">
          <CardContent className="p-6 sm:p-10 text-center space-y-4">
            <AlertCircle className="mx-auto h-10 w-10 text-[var(--error)]" />
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Unable to load {entityTitle} details
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {(detailQuery.error as Error)?.message ||
                "Could not fetch record."}
            </p>
            <div className="flex justify-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => router.push(basePath)}
              >
                Back to List
              </Button>
              <Button
                type="button"
                variant="teal"
                size="sm"
                onClick={() => void detailQuery.refetch()}
              >
                Retry
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const pageTitle =
    mode === "update"
      ? `Update ${entityTitle}`
      : mode === "resume"
        ? `Resume ${entityTitle} Onboarding`
        : `Create ${entityTitle}`;

  return (
    <div className="relative flex flex-col min-h-full">
      <FormLoadingOverlay
        visible={
          (mode !== "create" && detailQuery.isLoading) ||
          saveStepMutation.isPending
        }
        message={
          mode !== "create" && detailQuery.isLoading
            ? `Loading ${entityTitle} details...`
            : `Saving Step ${currentStep}...`
        }
      />

      <PageHeader
        title={pageTitle}
        description={`Complete all 4 onboarding steps for ${entityTitle}.`}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Leader", href: "/admin/leader" },
          { label: entityTitle, href: basePath },
          {
            label:
              mode === "update"
                ? "Update"
                : mode === "resume"
                  ? "Resume"
                  : "Create",
          },
        ]}
        actions={
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setConfirmBackOpen(true)}
            className="gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
        }
      />

      <form
        onSubmit={handleNextOrSubmit}
        noValidate
        className="flex-1 p-3.5 sm:p-5 2xl:p-6 space-y-4 sm:space-y-5"
      >
        <StepProgressBar
          currentStep={currentStep}
          maxReachedStep={maxReachedStep}
          allowJump={mode === "update"}
          onStepSelect={(step) => {
            setCurrentStep(step);
            setErrors({});
          }}
        />

        {currentStep === 1 && (
          <ManagerStep1Professional
            variant={variant}
            values={values}
            errors={errors}
            updateField={updateField}
          />
        )}

        {currentStep === 2 && (
          <ManagerStep2Employee
            values={values}
            errors={errors}
            updateField={updateField}
            onBusyCountChange={handleBusyCountChange}
          />
        )}

        {currentStep === 3 && (
          <ManagerStep3Documents
            values={values}
            errors={errors}
            updateField={updateField}
            onBusyCountChange={handleBusyCountChange}
          />
        )}

        {currentStep === 4 && (
          <ManagerStep4Bank
            values={values}
            errors={errors}
            updateField={updateField}
            onBusyCountChange={handleBusyCountChange}
          />
        )}

        <div className="sticky bottom-2 z-10 flex items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-xs px-4 py-3 shadow-sm">
          <Button
            type="button"
            variant="secondary"
            disabled={currentStep === 1 || saveStepMutation.isPending}
            onClick={() => {
              setCurrentStep((s) => Math.max(1, s - 1));
              setErrors({});
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="gap-1.5"
          >
            <ArrowLeft className="h-4 w-4" />
            Previous
          </Button>

          <Button
            type="submit"
            variant="teal"
            disabled={busyUploads > 0 || saveStepMutation.isPending}
            isLoading={saveStepMutation.isPending}
            className="gap-2 min-w-[170px] font-semibold"
          >
            {currentStep < 4 ? (
              <>
                Save &amp; Next
                <ArrowRight className="h-4 w-4" />
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                {mode === "update" ? "Finish & Update" : `Submit ${entityTitle}`}
              </>
            )}
          </Button>
        </div>
      </form>

      <ConfirmBackDialog
        open={confirmBackOpen}
        onOpenChange={setConfirmBackOpen}
        onConfirm={() => {
          setConfirmBackOpen(false);
          router.push(basePath);
        }}
      />
    </div>
  );
}
