"use client";

import React, { useEffect, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { AppSelect, type AppSelectOption } from "@/components/ui/app-select";
import {
  FormFieldError,
  FormFieldLabel,
  FormSectionCard,
} from "@/components/ui/form-primitives";
import {
  AppMultiSelect,
  SegmentedDateInput,
} from "@/components/leader/shared/leader-ui-primitives";
import type { LeaderFormErrors } from "@/components/leader/leaders/leader-validation";
import {
  useLeaderBranchesDropdownQuery,
  useLeadersByRoleQuery,
} from "@/queries/leader/leader.queries";
import type { LeaderFormValues } from "@/types/leader";
import { Briefcase } from "lucide-react";

interface LeaderStep2Props {
  values: LeaderFormValues;
  errors: LeaderFormErrors;
  updateField: <K extends keyof LeaderFormValues>(
    field: K,
    val: LeaderFormValues[K]
  ) => void;
}

export function LeaderStep2Employee({
  values,
  errors,
  updateField,
}: LeaderStep2Props) {
  const branchesQuery = useLeaderBranchesDropdownQuery();
  const leadersDropdownQuery = useLeadersByRoleQuery("LEADER");

  const branchOptions = useMemo(
    () =>
      (branchesQuery.data ?? []).map((b) => ({
        label: b.label,
        value: b.value,
      })),
    [branchesQuery.data]
  );

  const reportingHeadOptions: AppSelectOption[] = useMemo(() => {
    const list = (leadersDropdownQuery.data ?? []).map((l) => ({
      label: l.label,
      value: l.uuid,
    }));
    if (
      values.reporting_head &&
      !list.some((opt) => opt.value === values.reporting_head)
    ) {
      list.unshift({
        label: values.reporting_head,
        value: values.reporting_head,
      });
    }
    return list;
  }, [leadersDropdownQuery.data, values.reporting_head]);

  // Auto-resolve reporting_head name -> UUID on edit when list finishes loading
  useEffect(() => {
    const raw = values.reporting_head?.trim();
    const list = leadersDropdownQuery.data ?? [];
    if (!raw || list.length === 0) return;

    const alreadyUuid = list.some((l) => l.uuid === raw);
    if (alreadyUuid) return;

    const matchByName = list.find(
      (l) => l.name.toLowerCase() === raw.toLowerCase()
    );
    if (matchByName) {
      updateField("reporting_head", matchByName.uuid);
    }
  }, [leadersDropdownQuery.data, values.reporting_head, updateField]);

  return (
    <FormSectionCard
      title="Employment Details"
      description="Configure employee status, assigned branches, joining date, department, and reporting head."
      icon={Briefcase}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <FormFieldLabel htmlFor="leader-employee_status">
              Employee Status
            </FormFieldLabel>
            <AppSelect
              id="leader-employee_status"
              searchable={false}
              value={values.employee_status}
              onChange={(v) =>
                updateField("employee_status", v as "ACTIVE" | "INACTIVE")
              }
              options={[
                { label: "ACTIVE", value: "ACTIVE" },
                { label: "INACTIVE", value: "INACTIVE" },
              ]}
              error={Boolean(errors.employee_status)}
            />
            <FormFieldError message={errors.employee_status} />
          </div>

          <div>
            <FormFieldLabel htmlFor="leader-step2-emp_code">
              Employee Code
            </FormFieldLabel>
            <Input
              id="leader-step2-emp_code"
              type="text"
              placeholder="e.g. LDR-001"
              value={values.emp_code}
              onChange={(e) => updateField("emp_code", e.target.value)}
              error={errors.emp_code}
              className="h-11 font-mono"
            />
            <FormFieldError message={errors.emp_code} />
          </div>

          <div>
            <FormFieldLabel htmlFor="leader-doj_day">
              Date of Joining
            </FormFieldLabel>
            <SegmentedDateInput
              idPrefix="leader-doj"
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
            <FormFieldLabel htmlFor="leader-department">
              Department / Designation
            </FormFieldLabel>
            <Input
              id="leader-department"
              type="text"
              placeholder="e.g. Regional Sales Leadership"
              value={values.department}
              onChange={(e) => updateField("department", e.target.value)}
              error={errors.department}
              className="h-11"
            />
            <FormFieldError message={errors.department} />
          </div>

          <div>
            <FormFieldLabel htmlFor="leader-reporting_head">
              Reporting Head
            </FormFieldLabel>
            <AppSelect
              id="leader-reporting_head"
              options={reportingHeadOptions}
              value={values.reporting_head}
              onChange={(v) => updateField("reporting_head", v)}
              placeholder="Select reporting head..."
              searchPlaceholder="Search reporting head..."
              isLoading={leadersDropdownQuery.isLoading}
              error={Boolean(errors.reporting_head)}
            />
            <FormFieldError message={errors.reporting_head} />
          </div>
        </div>

        <div>
          <FormFieldLabel htmlFor="leader-branch_name">
            Assigned Branches
          </FormFieldLabel>
          <AppMultiSelect
            id="leader-branch_name"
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
      </div>
    </FormSectionCard>
  );
}
