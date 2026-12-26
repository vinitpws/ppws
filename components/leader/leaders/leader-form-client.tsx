"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FormLoadingOverlay } from "@/components/ui/form-primitives";
import { StepProgressBar } from "@/components/leader/shared/leader-stepper";
import { ConfirmBackDialog } from "@/components/leader/shared/leader-ui-primitives";
import { LeaderStep1Professional } from "@/components/leader/leaders/steps/step1-professional";
import { LeaderStep2Employee } from "@/components/leader/leaders/steps/step2-employee";
import { LeaderStep3Documents } from "@/components/leader/leaders/steps/step3-documents";
import { LeaderStep4Bank } from "@/components/leader/leaders/steps/step4-bank";
import {
  INITIAL_LEADER_FORM,
  type LeaderFormErrors,
  buildLeaderStepPayload,
  hydrateLeaderForm,
  validateLeaderStep,
} from "@/components/leader/leaders/leader-validation";
import {
  useLeaderDetailQuery,
  useSaveLeaderStepMutation,
} from "@/queries/leader/leader.queries";
import type { LeaderFormValues } from "@/types/leader";
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

export function LeaderFormClient({ mode }: { mode: "create" | "edit" }) {
  const router = useRouter();
  const params = useParams<{ id?: string }>();
  const editId = mode === "edit" && typeof params?.id === "string" ? params.id : "";
  const isEdit = mode === "edit";

  const detailQuery = useLeaderDetailQuery(editId);
  const saveStepMutation = useSaveLeaderStepMutation();

  const [currentStep, setCurrentStep] = useState(1);
  const [maxReachedStep, setMaxReachedStep] = useState(1);
  const [leaderUuid, setLeaderUuid] = useState(editId);
  const [values, setValues] = useState<LeaderFormValues>(INITIAL_LEADER_FORM);
  const [errors, setErrors] = useState<LeaderFormErrors>({});
  const [hydratedId, setHydratedId] = useState("");
  const [busyUploads, setBusyUploads] = useState(0);
  const [confirmBackOpen, setConfirmBackOpen] = useState(false);

  useEffect(() => {
    if (!isEdit || !detailQuery.data) return;
    if (hydratedId === detailQuery.data.uuid) return;
    const item = detailQuery.data;
    setValues(hydrateLeaderForm(item));
    setLeaderUuid(item.uuid);
    const resumeStep = Math.min(
      parseInt(String(item.step ?? "1"), 10) + 1,
      4
    );
    setCurrentStep(resumeStep);
    setMaxReachedStep(4);
    setHydratedId(item.uuid);
  }, [isEdit, detailQuery.data, hydratedId]);

  const updateField = useCallback(
    <K extends keyof LeaderFormValues>(field: K, val: LeaderFormValues[K]) => {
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

    const validationErrors = validateLeaderStep(currentStep, values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      toast.error("Please fix the highlighted validation errors.");
      return;
    }

    const payload = buildLeaderStepPayload(
      currentStep,
      values,
      leaderUuid || undefined
    );

    try {
      const result = await saveStepMutation.mutateAsync(payload);
      if (result.uuid) {
        setLeaderUuid(result.uuid);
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
          isEdit
            ? "Leader updated successfully."
            : "Leader onboarding completed successfully."
        );
        router.push("/admin/leader");
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to save leader details.");
    }
  };

  if (isEdit && detailQuery.isError) {
    return (
      <div className="p-4 sm:p-6 max-w-3xl mx-auto">
        <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-xs">
          <CardContent className="p-6 sm:p-10 text-center space-y-4">
            <AlertCircle className="mx-auto h-10 w-10 text-[var(--error)]" />
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Unable to load leader details
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {(detailQuery.error as Error)?.message ||
                "Could not fetch leader record."}
            </p>
            <div className="flex justify-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => router.push("/admin/leader")}
              >
                Back to Leaders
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

  return (
    <div className="relative flex flex-col min-h-full">
      <FormLoadingOverlay
        visible={(isEdit && detailQuery.isLoading) || saveStepMutation.isPending}
        message={
          isEdit && detailQuery.isLoading
            ? "Loading leader details..."
            : `Saving Step ${currentStep}...`
        }
      />

      <PageHeader
        title={isEdit ? "Edit Leader" : "Create Leader"}
        description="Complete all 4 onboarding steps to register and activate a Leader."
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Leader", href: "/admin/leader" },
          { label: "Leaders", href: "/admin/leader" },
          { label: isEdit ? "Edit" : "Create" },
        ]}
        backButton={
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
          allowJump={isEdit}
          onStepSelect={(step) => {
            setCurrentStep(step);
            setErrors({});
          }}
        />

        {currentStep === 1 && (
          <LeaderStep1Professional
            values={values}
            errors={errors}
            updateField={updateField}
          />
        )}

        {currentStep === 2 && (
          <LeaderStep2Employee
            values={values}
            errors={errors}
            updateField={updateField}
          />
        )}

        {currentStep === 3 && (
          <LeaderStep3Documents
            values={values}
            errors={errors}
            updateField={updateField}
            onBusyCountChange={handleBusyCountChange}
          />
        )}

        {currentStep === 4 && (
          <LeaderStep4Bank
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
            className="gap-2 min-w-[160px] font-semibold"
          >
            {currentStep < 4 ? (
              <>
                Save &amp; Next
                <ArrowRight className="h-4 w-4" />
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" />
                {isEdit ? "Finish & Update" : "Submit Leader"}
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
          router.push("/admin/leader");
        }}
      />
    </div>
  );
}
