"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import {
  blurActiveTextInput,
  preventMobilePopoverOpenAutoFocus,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MobileNumberInput } from "@/components/ui/mobile-number-input";
import { AppSelect } from "@/components/ui/app-select";
import {
  FormFieldError,
  FormFieldLabel,
} from "@/components/ui/form-primitives";
import { BajajSegmentedDateInput } from "@/components/policy/bajaj/steps/bajaj-segmented-date-input";
import {
  BAJAJ_BUSINESS_TYPE_OPTIONS,
  BAJAJ_CLIENT_STATUS_OPTIONS,
  BAJAJ_GENDER_OPTIONS,
  BAJAJ_MARITAL_STATUS_OPTIONS,
  BAJAJ_PLAN_TYPE_OPTIONS,
} from "@/components/policy/bajaj/bajaj-proposal.utils";
import {
  validateBajajStep1,
  type FieldErrors,
} from "@/components/policy/bajaj/bajaj-proposal.validation";
import {
  isValidEmail,
  isValidPhone10,
  isValidPincode,
  sanitizeDigits,
} from "@/lib/regex";
import { useDebounce } from "@/hooks/use-debounce";
import { getStoredUser } from "@/lib/auth/session";
import {
  useBajajGroupsQuery,
  useBajajRiskManagersQuery,
  type BajajGroupOption,
} from "@/queries/policy/bajaj-proposal.queries";
import {
  getBajajStep1AutoFillValues,
  useRegisterAutoFill,
} from "@/helpers/auto-fill.helper";
import type { BajajStep1Values } from "@/types/bajaj-proposal";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Loader2,
  Lock,
  PlusCircle,
  Search,
  UserCheck,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const GROUP_TYPE_OPTIONS = [
  { label: "New Group", value: "new" },
  { label: "Existing Group", value: "existing" },
] as const;

interface BajajStep1ProposerDetailProps {
  values: BajajStep1Values;
  onChange: (next: BajajStep1Values) => void;
  onBusinessTypeChange?: (nextBusinessType: string) => void;
  onSaveAndNext: (values: BajajStep1Values) => Promise<void>;
  isSaving: boolean;
}

function BajajGroupCombobox({
  groups,
  isLoading,
  searchValue,
  onSearchChange,
  groupUuid,
  groupName,
  groupCode,
  onSelectGroup,
  onSelectCustomCode,
  onClear,
}: {
  groups: BajajGroupOption[];
  isLoading: boolean;
  searchValue: string;
  onSearchChange: (val: string) => void;
  groupUuid: string;
  groupName: string;
  groupCode: string;
  onSelectGroup: (g: BajajGroupOption) => void;
  onSelectCustomCode: (code: string) => void;
  onClear: () => void;
}) {
  const [open, setOpen] = useState(false);
  const selectedLabel = groupUuid
    ? `${groupName} (${groupCode})`
    : groupCode || "";
  const normalizedSearch = searchValue.trim().toUpperCase();
  const hasExactMatch =
    Boolean(normalizedSearch) &&
    groups.some(
      (g) =>
        g.group_code.toUpperCase() === normalizedSearch ||
        g.group_name.toUpperCase() === normalizedSearch
    );

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
      <PopoverPrimitive.Trigger asChild>
        <div
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setOpen((o) => !o);
            }
          }}
          className={cn(
            "flex h-11 w-full items-center justify-between rounded-lg border border-[var(--input-border)] bg-[var(--surface)] px-3.5 text-sm transition-all cursor-pointer select-none",
            "hover:border-[#0277BD]/60 focus:outline-none focus:ring-2 focus:ring-[#0277BD]/20 focus:border-[#0277BD]",
            open && "ring-2 ring-[#0277BD]/20 border-[#0277BD]"
          )}
        >
          <span
            className={cn(
              "truncate text-left",
              selectedLabel
                ? "font-medium text-[var(--text-primary)]"
                : "text-[var(--text-muted)]"
            )}
          >
            {selectedLabel || "Search or type group code..."}
          </span>

          <div className="flex items-center gap-1.5 shrink-0 ml-2">
            {selectedLabel && (
              <button
                type="button"
                aria-label="Clear selected group"
                onClick={(e) => {
                  e.stopPropagation();
                  onClear();
                }}
                className="rounded p-0.5 text-[var(--text-muted)] hover:bg-[#EAF3FA] hover:text-[#0277BD] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            <ChevronDown
              className={cn(
                "h-4 w-4 text-[var(--text-muted)] transition-transform duration-200",
                open && "rotate-180 text-[#0277BD]"
              )}
            />
          </div>
        </div>
      </PopoverPrimitive.Trigger>

      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="start"
          sideOffset={6}
          tabIndex={-1}
          onOpenAutoFocus={(e) =>
            preventMobilePopoverOpenAutoFocus(e, e.currentTarget as HTMLElement)
          }
          className="z-[99999] w-[var(--radix-popover-trigger-width)] max-w-[calc(100vw-2rem)] rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2 shadow-xl outline-none"
        >
          <div className="relative flex items-center pb-2 border-b border-[var(--border-light)] mb-1.5">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[var(--text-muted)]" />
            <input
              type="text"
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search group name or code..."
              className="h-8 w-full rounded-lg border border-[var(--input-border)] bg-[var(--background)] pl-8 pr-7 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-[#0277BD] focus:ring-2 focus:ring-[#0277BD]/20"
            />
            {searchValue && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                className="absolute right-2 top-2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="max-h-56 overflow-y-auto space-y-0.5">
            {normalizedSearch && !hasExactMatch && (
              <button
                type="button"
                onClick={() => {
                  onSelectCustomCode(normalizedSearch);
                  setOpen(false);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-[#0277BD] hover:bg-[#EAF3FA] cursor-pointer"
              >
                <PlusCircle className="h-3.5 w-3.5 shrink-0" />
                <span>Use custom code &ldquo;{normalizedSearch}&rdquo;</span>
              </button>
            )}

            {isLoading ? (
              <div className="flex items-center justify-center gap-2 py-5 text-xs text-[var(--text-secondary)]">
                <Loader2 className="h-4 w-4 animate-spin text-[#0277BD]" />
                Searching groups...
              </div>
            ) : groups.length === 0 ? (
              <div className="py-5 text-center text-xs text-[var(--text-muted)]">
                {normalizedSearch
                  ? "No matching groups found."
                  : "No groups available."}
              </div>
            ) : (
              groups.map((grp) => {
                const isSelected = groupUuid === grp.uuid;
                return (
                  <button
                    key={grp.uuid}
                    type="button"
                    onClick={() => {
                      blurActiveTextInput();
                      onSelectGroup(grp);
                      setOpen(false);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition-colors cursor-pointer",
                      isSelected
                        ? "bg-[#EAF3FA] text-[#0277BD] font-semibold dark:bg-sky-950/40 dark:text-sky-300"
                        : "text-[var(--text-primary)] hover:bg-[#EAF3FA]/70 hover:text-[#0277BD]"
                    )}
                  >
                    <span className="truncate">
                      {grp.group_name} ({grp.group_code})
                    </span>
                    {isSelected && (
                      <Check className="h-3.5 w-3.5 shrink-0 text-[var(--success)]" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}

export function BajajStep1ProposerDetail({
  values,
  onChange,
  onBusinessTypeChange,
  onSaveAndNext,
  isSaving,
}: BajajStep1ProposerDetailProps) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [groupSearch, setGroupSearch] = useState("");
  const debouncedGroupSearch = useDebounce(groupSearch.trim(), 400);
  const groupNameEditedRef = useRef(false);
  const rmDefaultedRef = useRef(false);

  const rmQuery = useBajajRiskManagersQuery(true);
  const groupsQuery = useBajajGroupsQuery(
    debouncedGroupSearch,
    "",
    !values.disable_group && values.group_type === "existing"
  );

  const rmOptions = useMemo(
    () =>
      (rmQuery.data ?? []).map((rm) => ({
        label: rm.branch ? `${rm.name} (${rm.branch})` : rm.name,
        value: rm.uuid,
      })),
    [rmQuery.data]
  );

  useRegisterAutoFill({
    id: "bajaj-policy-step-1",
    label: "Bajaj Step 1 Proposer",
    onFill: () => {
      onChange(getBajajStep1AutoFillValues({ current: values, rmOptions }));
      setErrors({});
      toast.success("Bajaj Step 1 proposer details auto-filled.");
    },
  });

  // Auto-default Risk Manager to logged-in currentUser.uuid if present in RM list
  useEffect(() => {
    if (rmDefaultedRef.current || values.risk_manager_uuid) return;
    const list = rmQuery.data ?? [];
    if (list.length === 0) return;

    const currentUser = getStoredUser();
    const userUuid = String(currentUser?.uuid || currentUser?.id || "").trim();
    if (!userUuid) return;

    const matched = list.find((rm) => rm.uuid === userUuid);
    if (matched) {
      rmDefaultedRef.current = true;
      onChange({
        ...values,
        risk_manager_uuid: matched.uuid,
        risk_manager_name: matched.name,
      });
    }
  }, [rmQuery.data, values, onChange]);

  // Auto-combine first + middle + last name for new group when group_uuid is empty
  useEffect(() => {
    if (
      values.disable_group ||
      values.group_uuid ||
      values.group_type !== "new" ||
      groupNameEditedRef.current
    ) {
      return;
    }

    const autoName = [values.first_name, values.middle_name, values.last_name]
      .filter(Boolean)
      .join(" ")
      .trim()
      .toUpperCase();

    if (autoName !== values.group_name) {
      onChange({ ...values, group_name: autoName });
    }
  }, [values, onChange]);

  const clearError = (key: string) => {
    if (!errors[key]) return;
    setErrors((prev) => {
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  };

  const updateField = <K extends keyof BajajStep1Values>(
    field: K,
    rawVal: BajajStep1Values[K]
  ) => {
    const nextVal =
      typeof rawVal === "string" &&
      field !== "company_email" &&
      field !== "business_type"
        ? (rawVal.toUpperCase() as BajajStep1Values[K])
        : rawVal;

    onChange({ ...values, [field]: nextVal });
    clearError(field);
  };

  const handleGroupTypeSwitch = (nextType: "new" | "existing") => {
    if (values.disable_group || values.group_type === nextType) return;
    groupNameEditedRef.current = false;
    setGroupSearch("");

    const autoName =
      nextType === "new"
        ? [values.first_name, values.middle_name, values.last_name]
            .filter(Boolean)
            .join(" ")
            .trim()
            .toUpperCase()
        : "";

    onChange({
      ...values,
      group_type: nextType,
      group_uuid: "",
      group_name: autoName,
      group_code: "",
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateBajajStep1(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      toast.error("Please fix the highlighted proposer details.");
      return;
    }
    await onSaveAndNext(values);
    setErrors({});
  };

  const lockedGroupDisplay =
    values.group_code && values.group_name
      ? `${values.group_code}-${values.group_name}`
      : values.group_name || values.group_code || "";

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="space-y-4 sm:space-y-5"
    >
      <Card className="border-[var(--border)] border-t-4 border-t-[#0277BD] bg-[var(--surface)] shadow-2xs">
        <CardHeader className="border-b border-[var(--border)] bg-gradient-to-r from-[#EAF3FA]/70 to-transparent px-4 py-3 sm:px-5 sm:py-3.5 2xl:px-6 2xl:py-4 dark:from-sky-950/30">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-[#0277BD] dark:text-sky-300">
            <span className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAF3FA] text-[#0277BD] border border-[#BFDBFE] dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-300">
              <UserCheck className="h-4 w-4" />
            </span>
            Step 1 — Proposer Detail
          </CardTitle>
        </CardHeader>

        <CardContent className="p-3.5 sm:p-5 2xl:p-6 space-y-4 sm:space-y-5">
          {/* Row 1: Client Status, Business Type, Plan Type */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
            <div>
              <FormFieldLabel required>Client Status</FormFieldLabel>
              <AppSelect
                options={BAJAJ_CLIENT_STATUS_OPTIONS}
                value={values.client_status}
                onChange={(val) => updateField("client_status", val)}
                placeholder="Select Client Status"
                searchable={false}
                error={Boolean(errors.client_status)}
              />
              <FormFieldError message={errors.client_status} />
            </div>

            <div>
              <FormFieldLabel required>Business Type</FormFieldLabel>
              <AppSelect
                options={BAJAJ_BUSINESS_TYPE_OPTIONS}
                value={values.business_type}
                onChange={(val) => {
                  updateField("business_type", val);
                  onBusinessTypeChange?.(val);
                }}
                placeholder="Select Business Type"
                searchable={false}
                error={Boolean(errors.business_type)}
              />
              <FormFieldError message={errors.business_type} />
            </div>

            <div>
              <FormFieldLabel required>Plan Type</FormFieldLabel>
              <AppSelect
                options={BAJAJ_PLAN_TYPE_OPTIONS}
                value={values.plan_type}
                onChange={(val) => updateField("plan_type", val)}
                placeholder="Select Plan Type"
                searchable={false}
                error={Boolean(errors.plan_type)}
              />
              <FormFieldError message={errors.plan_type} />
            </div>
          </div>

          {/* Row 2: First / Middle / Last Name */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
            <div>
              <FormFieldLabel required>First Name</FormFieldLabel>
              <Input
                value={values.first_name}
                onChange={(e) => updateField("first_name", e.target.value)}
                placeholder="FIRST NAME"
                error={errors.first_name}
              />
              <FormFieldError message={errors.first_name} />
            </div>

            <div>
              <FormFieldLabel required={false}>Middle Name</FormFieldLabel>
              <Input
                value={values.middle_name}
                onChange={(e) => updateField("middle_name", e.target.value)}
                placeholder="MIDDLE NAME (OPTIONAL)"
                error={errors.middle_name}
              />
              <FormFieldError message={errors.middle_name} />
            </div>

            <div>
              <FormFieldLabel required>Last Name</FormFieldLabel>
              <Input
                value={values.last_name}
                onChange={(e) => updateField("last_name", e.target.value)}
                placeholder="LAST NAME"
                error={errors.last_name}
              />
              <FormFieldError message={errors.last_name} />
            </div>
          </div>

          {/* Row 3: Mobile, Email, Risk Manager */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
            <div>
              <FormFieldLabel required>Mobile Number</FormFieldLabel>
              <MobileNumberInput
                maxLength={10}
                value={values.mobile}
                onChange={(e) =>
                  updateField("mobile", sanitizeDigits(e.target.value, 10))
                }
                placeholder="10-digit mobile number"
                error={errors.mobile}
                rightIcon={
                  isValidPhone10(values.mobile) ? (
                    <CheckCircle2 className="h-4 w-4 text-[var(--success)]" />
                  ) : null
                }
              />
              <FormFieldError message={errors.mobile} />
            </div>

            <div>
              <FormFieldLabel required>Email Address</FormFieldLabel>
              <Input
                type="email"
                value={values.company_email}
                onChange={(e) =>
                  updateField("company_email", e.target.value.trim())
                }
                placeholder="name@example.com"
                error={errors.company_email}
                rightIcon={
                  isValidEmail(values.company_email) ? (
                    <CheckCircle2 className="h-4 w-4 text-[var(--success)]" />
                  ) : null
                }
              />
              <FormFieldError message={errors.company_email} />
            </div>

            <div>
              <FormFieldLabel required>Risk Manager</FormFieldLabel>
              <AppSelect
                options={rmOptions}
                value={values.risk_manager_uuid}
                onChange={(val) => {
                  const found = (rmQuery.data ?? []).find(
                    (r) => r.uuid === val
                  );
                  onChange({
                    ...values,
                    risk_manager_uuid: val,
                    risk_manager_name:
                      found?.name || values.risk_manager_name,
                  });
                  clearError("risk_manager_uuid");
                }}
                placeholder="Select Risk Manager"
                searchPlaceholder="Search Risk Manager..."
                isLoading={rmQuery.isLoading}
                error={Boolean(errors.risk_manager_uuid)}
              />
              <FormFieldError message={errors.risk_manager_uuid} />
            </div>
          </div>

          {/* Row 4: Pincode, Gender, Marital Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
            <div>
              <FormFieldLabel required={false}>Pincode</FormFieldLabel>
              <Input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={values.pincode}
                onChange={(e) =>
                  updateField("pincode", sanitizeDigits(e.target.value, 6))
                }
                placeholder="6-digit pincode"
                rightIcon={
                  isValidPincode(values.pincode) ? (
                    <CheckCircle2 className="h-4 w-4 text-[var(--success)]" />
                  ) : null
                }
              />
            </div>

            <div>
              <FormFieldLabel required>Gender</FormFieldLabel>
              <AppSelect
                options={BAJAJ_GENDER_OPTIONS}
                value={values.gender}
                onChange={(val) => updateField("gender", val)}
                placeholder="Select Gender"
                searchable={false}
                error={Boolean(errors.gender)}
              />
              <FormFieldError message={errors.gender} />
            </div>

            <div>
              <FormFieldLabel required>Marital Status</FormFieldLabel>
              <AppSelect
                options={BAJAJ_MARITAL_STATUS_OPTIONS}
                value={values.marital_status}
                onChange={(val) => updateField("marital_status", val)}
                placeholder="Select Marital Status"
                searchable={false}
                error={Boolean(errors.marital_status)}
              />
              <FormFieldError message={errors.marital_status} />
            </div>
          </div>

          {/* Row 5: DOB & Anniversary Date */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-4">
            <div className="min-w-0">
              <FormFieldLabel required>Date of Birth</FormFieldLabel>
              <BajajSegmentedDateInput
                idPrefix="bajaj-proposer-dob"
                value={values.dob}
                onChange={(dob) => {
                  onChange({ ...values, dob });
                  clearError("dob");
                }}
                error={Boolean(errors.dob)}
              />
              <FormFieldError message={errors.dob} />
            </div>

            <div className="min-w-0">
              <FormFieldLabel required={false}>
                Anniversary Date (Optional)
              </FormFieldLabel>
              <BajajSegmentedDateInput
                idPrefix="bajaj-proposer-anniversary"
                value={values.anniversary_date}
                onChange={(anniversary_date) => {
                  onChange({ ...values, anniversary_date });
                  clearError("anniversary_date");
                }}
                error={Boolean(errors.anniversary_date)}
              />
              <FormFieldError message={errors.anniversary_date} />
            </div>
          </div>

          {/* Row 6: Group Type Radio Toggle & Auto-Generation / Existing Selection */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 sm:gap-4 pt-3 border-t border-[var(--border-light)] items-start">
            <div className="lg:col-span-5">
              <FormFieldLabel required={false}>Group Type</FormFieldLabel>
              <div
                role="radiogroup"
                aria-label="Group Type"
                className="mt-1 grid grid-cols-2 gap-2.5"
              >
                {GROUP_TYPE_OPTIONS.map((opt) => {
                  const isChecked = values.group_type === opt.value;
                  const optVal = opt.value;
                  return (
                    <label
                      key={opt.value}
                      className={cn(
                        "flex h-11 items-center gap-2.5 rounded-lg border px-3.5 text-xs font-semibold transition-all select-none",
                        values.disable_group
                          ? "cursor-not-allowed opacity-60 bg-[var(--background)] border-[var(--border)]"
                          : "cursor-pointer",
                        isChecked && !values.disable_group
                          ? "border-[#0277BD] bg-[#EAF3FA] text-[#0277BD] dark:border-sky-500/70 dark:bg-sky-950/35 dark:text-sky-300"
                          : "border-[var(--input-border)] bg-[var(--surface)] text-[var(--text-primary)] hover:border-[#0277BD]/50"
                      )}
                    >
                      <input
                        type="radio"
                        name="bajaj_group_type"
                        value={optVal}
                        checked={isChecked}
                        disabled={values.disable_group}
                        onChange={() => handleGroupTypeSwitch(optVal)}
                        className="h-3.5 w-3.5 accent-[#0277BD]"
                      />
                      <span>{opt.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-7">
              {values.disable_group ? (
                <div>
                  <FormFieldLabel required={false}>
                    <span className="inline-flex items-center gap-1.5">
                      <Lock className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                      Linked Group
                    </span>
                  </FormFieldLabel>
                  <Input
                    readOnly
                    disabled
                    value={lockedGroupDisplay}
                    className="bg-[var(--background)] font-semibold"
                  />
                  <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                    Group is already linked to this proposal and cannot be modified.
                  </p>
                </div>
              ) : values.group_type === "existing" ? (
                <div>
                  <FormFieldLabel required={false}>
                    Existing Group (Name / Code)
                  </FormFieldLabel>
                  <BajajGroupCombobox
                    groups={groupsQuery.data ?? []}
                    isLoading={groupsQuery.isLoading || groupsQuery.isFetching}
                    searchValue={groupSearch}
                    onSearchChange={setGroupSearch}
                    groupUuid={values.group_uuid}
                    groupName={values.group_name}
                    groupCode={values.group_code}
                    onSelectGroup={(grp) =>
                      onChange({
                        ...values,
                        group_uuid: grp.uuid,
                        group_name: grp.group_name,
                        group_code: grp.group_code,
                      })
                    }
                    onSelectCustomCode={(customCode) =>
                      onChange({
                        ...values,
                        group_uuid: "",
                        group_name: "",
                        group_code: customCode,
                      })
                    }
                    onClear={() => {
                      setGroupSearch("");
                      onChange({
                        ...values,
                        group_uuid: "",
                        group_name: "",
                        group_code: "",
                      });
                    }}
                  />
                </div>
              ) : (
                <div>
                  <FormFieldLabel required={false}>
                    Group Name (Auto-generated Code on Save)
                  </FormFieldLabel>
                  <Input
                    value={values.group_name}
                    onChange={(e) => {
                      groupNameEditedRef.current = true;
                      updateField("group_name", e.target.value);
                    }}
                    placeholder="GROUP NAME"
                  />
                  <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                    Prefilled from proposer name; group code is auto-generated on save.
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end pt-3 border-t border-[var(--border)]">
            <Button
              type="submit"
              disabled={isSaving}
              className="w-full sm:w-auto gap-2 bg-gradient-to-r from-[#0277BD] to-[#01579B] text-white hover:from-[#0266A4] hover:to-[#014C86] shadow-xs"
            >
              Save &amp; Continue to Address
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
