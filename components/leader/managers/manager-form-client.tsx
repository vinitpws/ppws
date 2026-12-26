"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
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
  createSampleManagerDocFile,
  getManagerStep1AutoFillValues,
  getManagerStep2AutoFillValues,
  getManagerStep3AutoFillTextValues,
  getManagerStep4AutoFillTextValues,
  useRegisterAutoFill,
} from "@/helpers/auto-fill.helper";
import {
  getCitiesByStateApi,
  getLeaderRolesApi,
  getLeadersByRoleApi,
  getReportingHeadDropdownApi,
  getStatesDropdownApi,
  uploadLeaderS3File,
  useManagerDetailQuery,
  useSaveManagerStepMutation,
} from "@/queries/leader/leader.queries";
import { getBranchApi } from "@/queries/master/branch.queries";
import { QUERY_KEYS } from "@/queries/query-keys";
import type { ManagerFormValues, ManagerVariant } from "@/types/leader";
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

interface ManagerFormClientProps {
  variant: ManagerVariant;
  mode: "create" | "resume" | "update";
}

export function ManagerFormClient({ variant, mode }: ManagerFormClientProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useParams<{ id?: string }>();
  const recordId =
    mode !== "create" && typeof params?.id === "string" ? params.id : "";

  const isSalesManager = variant === "sales_manager";
  const isEmployee = variant === "employee";
  const basePath = isEmployee
    ? "/employee"
    : isSalesManager
      ? "/admin/sale_manager"
      : "/admin/risk-manager";
  const entityTitle = isEmployee
    ? "Employee"
    : isSalesManager
      ? "Sales Manager"
      : "Risk Manager";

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
    const hydrated = hydrateManagerForm(item, variant);
    const savedStep = Math.min(4, Math.max(1, item.step || 1));

    // When resuming onboarding before Step 2 is completed, avoid prefilling
    // backend default role so the user explicitly chooses roles in Step 2.
    if (mode === "resume" && savedStep < 2) {
      hydrated.role = [];
    }

    setValues(hydrated);
    setEntityUuid(item.uuid);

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

  useRegisterAutoFill({
    id: `manager-form-${variant}-step-${currentStep}`,
    label: `${entityTitle} Step ${currentStep}`,
    onFill: async () => {
      if (currentStep === 1) {
        const states = await queryClient.fetchQuery({
          queryKey: QUERY_KEYS.LEADER.STATES,
          queryFn: getStatesDropdownApi,
          staleTime: 10 * 60 * 1000,
        });
        const preferredStateId =
          states.find((s) => s.name.toUpperCase().includes("GUJARAT"))?.id ||
          states[0]?.id ||
          values.state;
        const cities = preferredStateId
          ? await queryClient.fetchQuery({
              queryKey: QUERY_KEYS.LEADER.CITIES(preferredStateId),
              queryFn: () => getCitiesByStateApi(preferredStateId),
              staleTime: 10 * 60 * 1000,
            })
          : [];

        setValues((prev) =>
          getManagerStep1AutoFillValues({
            current: prev,
            variant,
            states,
            cities,
            preferredStateId,
          })
        );
        setErrors({});
        toast.success(`${entityTitle} Step 1 details auto-filled.`);
        return;
      }

      if (currentStep === 2) {
        const supRole =
          values.leader_role ||
          (variant === "sales_manager" ? "SALES-MANAGER" : "LEADER");
        const [branches, roles, reportingHeads, supervisors] =
          await Promise.all([
            queryClient.fetchQuery({
              queryKey: ["leader", "branches-dropdown"],
              staleTime: 10 * 60 * 1000,
              queryFn: async () => {
                const res = await getBranchApi(1, 500, "ACTIVE");
                return res.items.map((b) => ({
                  uuid: b.uuid,
                  name: b.name,
                  code: b.branch_code,
                  label: b.branch_code
                    ? `${b.name} (${b.branch_code})`
                    : b.name,
                  value: b.uuid,
                }));
              },
            }),
            queryClient.fetchQuery({
              queryKey: QUERY_KEYS.LEADER.ROLES,
              queryFn: getLeaderRolesApi,
              staleTime: 10 * 60 * 1000,
            }),
            queryClient.fetchQuery({
              queryKey: QUERY_KEYS.LEADER.REPORTING_HEADS,
              queryFn: getReportingHeadDropdownApi,
              staleTime: 10 * 60 * 1000,
            }),
            queryClient.fetchQuery({
              queryKey: QUERY_KEYS.LEADER.GLOBAL_DROPDOWN(supRole),
              queryFn: () => getLeadersByRoleApi(supRole),
              staleTime: 5 * 60 * 1000,
            }),
          ]);

        setValues((prev) =>
          getManagerStep2AutoFillValues({
            current: prev,
            variant,
            branches,
            roles,
            reportingHeads,
            supervisors,
            supervisorRole: supRole,
          })
        );
        setErrors({});
        toast.success(`${entityTitle} Step 2 details auto-filled.`);
        return;
      }

      if (currentStep === 3) {
        let nextValues = getManagerStep3AutoFillTextValues(values);
        try {
          handleBusyCountChange(1);
          const [profileRes, frontRes, backRes, panRes] = await Promise.all([
            nextValues.profile_photo_uuid
              ? Promise.resolve({
                  uuid: nextValues.profile_photo_uuid,
                  url: nextValues.profile_photo_url,
                })
              : uploadLeaderS3File(
                  createSampleManagerDocFile("sample-profile.png"),
                  "document"
                ),
            nextValues.aadhar_front_uuid
              ? Promise.resolve({
                  uuid: nextValues.aadhar_front_uuid,
                  url: nextValues.aadhar_front_url,
                })
              : uploadLeaderS3File(
                  createSampleManagerDocFile("sample-aadhaar-front.png"),
                  "document"
                ),
            nextValues.aadhar_back_uuid
              ? Promise.resolve({
                  uuid: nextValues.aadhar_back_uuid,
                  url: nextValues.aadhar_back_url,
                })
              : uploadLeaderS3File(
                  createSampleManagerDocFile("sample-aadhaar-back.png"),
                  "document"
                ),
            nextValues.pancard_uuid
              ? Promise.resolve({
                  uuid: nextValues.pancard_uuid,
                  url: nextValues.pancard_url,
                })
              : uploadLeaderS3File(
                  createSampleManagerDocFile("sample-pan-card.png"),
                  "document"
                ),
          ]);
          nextValues = {
            ...nextValues,
            profile_photo_uuid: profileRes.uuid,
            profile_photo_url: profileRes.url,
            aadhar_front_uuid: frontRes.uuid,
            aadhar_front_url: frontRes.url,
            aadhar_back_uuid: backRes.uuid,
            aadhar_back_url: backRes.url,
            pancard_uuid: panRes.uuid,
            pancard_url: panRes.url,
          };
        } catch {
          // Keep text KYC fields even if sample upload fails
        } finally {
          handleBusyCountChange(-1);
        }

        setValues(nextValues);
        setErrors({});
        toast.success(`${entityTitle} Step 3 KYC documents auto-filled.`);
        return;
      }

      if (currentStep === 4) {
        let nextValues = getManagerStep4AutoFillTextValues(values);
        if (!nextValues.cancel_cheque_uuid) {
          try {
            handleBusyCountChange(1);
            const chequeRes = await uploadLeaderS3File(
              createSampleManagerDocFile("sample-cancel-cheque.png"),
              "document"
            );
            nextValues = {
              ...nextValues,
              cancel_cheque_uuid: chequeRes.uuid,
              cancel_cheque_url: chequeRes.url,
            };
          } catch {
            // Keep text bank fields even if sample upload fails
          } finally {
            handleBusyCountChange(-1);
          }
        }

        setValues(nextValues);
        setErrors({});
        toast.success(`${entityTitle} Step 4 bank details auto-filled.`);
      }
    },
  });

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
          {
            label: isEmployee ? "Employee Mgmt." : "Leader",
            href: isEmployee ? "/employee" : "/admin/leader",
          },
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
        backButton={
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              if (mode === "update") {
                router.push(basePath);
              } else {
                setConfirmBackOpen(true);
              }
            }}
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
            variant={variant}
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
