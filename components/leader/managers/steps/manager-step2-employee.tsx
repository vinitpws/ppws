"use client";

import React, { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { AppSelect, type AppSelectOption } from "@/components/ui/app-select";
import {
  FormFieldError,
  FormFieldLabel,
  FormSectionCard,
} from "@/components/ui/form-primitives";
import {
  AppMultiSelect,
  DocumentLightboxDialog,
  S3UploadField,
  SegmentedDateInput,
} from "@/components/leader/shared/leader-ui-primitives";
import type { ManagerFormErrors } from "@/components/leader/managers/manager-validation";
import {
  useLeaderBranchesDropdownQuery,
  useLeaderRolesQuery,
  useLeadersByRoleQuery,
  useReportingHeadDropdownQuery,
} from "@/queries/leader/leader.queries";
import type {
  ManagerFormValues,
  ManagerSupervisorType,
  ManagerVariant,
} from "@/types/leader";
import { Briefcase } from "lucide-react";
import { cn } from "@/lib/utils";

interface ManagerStep2Props {
  variant?: ManagerVariant;
  values: ManagerFormValues;
  errors: ManagerFormErrors;
  updateField: <K extends keyof ManagerFormValues>(
    field: K,
    val: ManagerFormValues[K]
  ) => void;
  onBusyCountChange: (delta: number) => void;
}

export function ManagerStep2Employee({
  variant,
  values,
  errors,
  updateField,
  onBusyCountChange,
}: ManagerStep2Props) {
  const branchesQuery = useLeaderBranchesDropdownQuery();
  const rolesQuery = useLeaderRolesQuery();
  const reportingHeadQuery = useReportingHeadDropdownQuery();
  const supervisorRole: ManagerSupervisorType =
    values.leader_role ||
    (values.role_type === "SALES-MANAGER" ? "SALES-MANAGER" : "LEADER");
  const supervisorsQuery = useLeadersByRoleQuery(supervisorRole);

  const [preview, setPreview] = useState<{ url: string; title: string } | null>(
    null
  );

  const branchOptions = useMemo(
    () =>
      (branchesQuery.data ?? []).map((b) => ({
        label: b.label,
        value: b.value,
      })),
    [branchesQuery.data]
  );

  const roleOptions = useMemo(
    () =>
      (rolesQuery.data ?? []).map((r) => ({
        label: r.name,
        value: r.value,
      })),
    [rolesQuery.data]
  );

  const reportingHeadOptions: AppSelectOption[] = useMemo(() => {
    const list = (reportingHeadQuery.data ?? []).map((r) => ({
      label: r.label,
      value: r.uuid,
    }));
    if (
      values.reporting_head &&
      !list.some((o) => o.value === values.reporting_head)
    ) {
      list.unshift({
        label: values.reporting_head,
        value: values.reporting_head,
      });
    }
    return list;
  }, [reportingHeadQuery.data, values.reporting_head]);

  const supervisorOptions: AppSelectOption[] = useMemo(() => {
    const list = (supervisorsQuery.data ?? []).map((s) => ({
      label: s.label,
      value: s.uuid,
    }));
    if (
      values.leader_uuid &&
      values.leader_name &&
      !list.some((o) => o.value === values.leader_uuid)
    ) {
      list.unshift({
        label: values.leader_name,
        value: values.leader_uuid,
      });
    }
    return list;
  }, [supervisorsQuery.data, values.leader_uuid, values.leader_name]);

  const handleSupervisorTypeChange = (nextRole: ManagerSupervisorType) => {
    if (nextRole === supervisorRole) return;
    updateField("leader_role", nextRole);
    if (variant !== "employee") {
      updateField("role_type", nextRole);
    }
    updateField("leader_uuid", "");
    updateField("leader_name", "");
  };

  return (
    <div className="space-y-4">
      <FormSectionCard
        title="Employee & Hierarchy Details"
        description="Assign employee status, roles, branches, reporting head, supervisor, and agreement file."
        icon={Briefcase}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <FormFieldLabel htmlFor="mgr-emp_status">
                Employee Status
              </FormFieldLabel>
              <AppSelect
                id="mgr-emp_status"
                searchable={false}
                value={values.emp_status}
                onChange={(v) =>
                  updateField("emp_status", v as "ACTIVE" | "DEACTIVE")
                }
                options={[
                  { label: "ACTIVE", value: "ACTIVE" },
                  { label: "DEACTIVE", value: "DEACTIVE" },
                ]}
                error={Boolean(errors.emp_status)}
              />
              <FormFieldError message={errors.emp_status} />
            </div>

            <div>
              <FormFieldLabel htmlFor="mgr-emp_code">
                Employee Code
              </FormFieldLabel>
              <Input
                id="mgr-emp_code"
                type="text"
                placeholder="e.g. RM-001"
                value={values.emp_code}
                onChange={(e) =>
                  updateField("emp_code", e.target.value.toUpperCase())
                }
                error={errors.emp_code}
                className="h-11 font-mono uppercase"
              />
              <FormFieldError message={errors.emp_code} />
            </div>

            <div>
              <FormFieldLabel htmlFor="mgr-doj_day">
                Date of Joining
              </FormFieldLabel>
              <SegmentedDateInput
                idPrefix="mgr-doj"
                day={values.doj_day}
                month={values.doj_month}
                year={values.doj_year}
                onChangeDay={(v) => updateField("doj_day", v)}
                onChangeMonth={(v) => updateField("doj_month", v)}
                onChangeYear={(v) => updateField("doj_year", v)}
                error={Boolean(
                  errors.doj_day || errors.doj_month || errors.doj_year
                )}
              />
              <FormFieldError
                message={errors.doj_day || errors.doj_month || errors.doj_year}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <FormFieldLabel htmlFor="mgr-department">
                Department / Designation
              </FormFieldLabel>
              <Input
                id="mgr-department"
                type="text"
                placeholder="e.g. RISK ADVISORY"
                value={values.department}
                onChange={(e) =>
                  updateField("department", e.target.value.toUpperCase())
                }
                error={errors.department}
                className="h-11 uppercase"
              />
              <FormFieldError message={errors.department} />
            </div>

            <div>
              <FormFieldLabel htmlFor="mgr-reporting_head">
                Reporting Head
              </FormFieldLabel>
              <AppSelect
                id="mgr-reporting_head"
                options={reportingHeadOptions}
                value={values.reporting_head}
                onChange={(v) => updateField("reporting_head", v)}
                placeholder="Select reporting head..."
                searchPlaceholder="Search reporting head..."
                isLoading={reportingHeadQuery.isLoading}
                error={Boolean(errors.reporting_head)}
              />
              <FormFieldError message={errors.reporting_head} />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <FormFieldLabel htmlFor="mgr-branch_name">
                Assigned Branches
              </FormFieldLabel>
              <AppMultiSelect
                id="mgr-branch_name"
                options={branchOptions}
                value={values.branch_name}
                onChange={(next) => updateField("branch_name", next)}
                placeholder="Select one or more branches..."
                searchPlaceholder="Search branches..."
                isLoading={branchesQuery.isLoading}
                error={Boolean(errors.branch_name)}
              />
              <FormFieldError message={errors.branch_name} />
            </div>

            <div>
              <FormFieldLabel htmlFor="mgr-role">Role(s)</FormFieldLabel>
              <AppMultiSelect
                id="mgr-role"
                options={roleOptions}
                value={values.role}
                onChange={(next) => updateField("role", next)}
                placeholder="Select role(s)..."
                searchPlaceholder="Search roles..."
                isLoading={rolesQuery.isLoading}
                error={Boolean(errors.role)}
              />
              <FormFieldError message={errors.role} />
            </div>
          </div>

          {/* Supervisor Radio Selector: LEADER vs SALES-MANAGER */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--background)]/60 p-4 space-y-3">
            <FormFieldLabel>Reporting Supervisor Type</FormFieldLabel>
            <div className="flex flex-wrap gap-3">
              {(["LEADER", "SALES-MANAGER"] as const).map((option) => {
                const active = supervisorRole === option;
                return (
                  <label
                    key={option}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold cursor-pointer transition-colors",
                      active
                        ? "border-[var(--teal)] bg-[var(--section-teal)] text-[var(--teal-dark)]"
                        : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:border-[var(--teal)]/50"
                    )}
                  >
                    <input
                      type="radio"
                      name="leader_role"
                      value={option}
                      checked={active}
                      onChange={() => handleSupervisorTypeChange(option)}
                      className="accent-[var(--teal-dark)]"
                    />
                    <span>
                      {option === "LEADER" ? "Leader" : "Sales Manager"}
                    </span>
                  </label>
                );
              })}
            </div>

            <div>
              <FormFieldLabel htmlFor="mgr-leader_uuid">
                {supervisorRole === "SALES-MANAGER"
                  ? "Select Sales Manager"
                  : "Select Leader"}
              </FormFieldLabel>
              <AppSelect
                id="mgr-leader_uuid"
                options={supervisorOptions}
                value={values.leader_uuid}
                onChange={(uuid) => {
                  const found = (supervisorsQuery.data ?? []).find(
                    (s) => s.uuid === uuid
                  );
                  updateField("leader_uuid", uuid);
                  updateField("leader_name", found?.name || "");
                }}
                placeholder={
                  supervisorRole === "SALES-MANAGER"
                    ? "Select sales manager..."
                    : "Select leader..."
                }
                searchPlaceholder="Search supervisor..."
                isLoading={supervisorsQuery.isLoading}
                error={Boolean(errors.leader_uuid)}
              />
              <FormFieldError message={errors.leader_uuid} />
            </div>
          </div>

          <div className="max-w-md">
            <S3UploadField
              label="Agreement File (Optional)"
              uploadType="document"
              url={values.agreement_file_url}
              uuid={values.agreement_file_uuid}
              onUploaded={(res) => {
                updateField("agreement_file_url", res.url);
                updateField("agreement_file_uuid", res.uuid);
              }}
              onCleared={() => {
                updateField("agreement_file_url", "");
                updateField("agreement_file_uuid", "");
              }}
              onBusyChange={(b) => onBusyCountChange(b ? 1 : -1)}
              onPreview={(url, title) => setPreview({ url, title })}
            />
          </div>
        </div>
      </FormSectionCard>

      <DocumentLightboxDialog
        preview={preview}
        onClose={() => setPreview(null)}
      />
    </div>
  );
}
