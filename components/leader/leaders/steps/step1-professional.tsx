"use client";

import React, { useMemo } from "react";
import { Input } from "@/components/ui/input";
import { MobileNumberInput } from "@/components/ui/mobile-number-input";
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
import {
  BLOOD_GROUP_OPTIONS,
  type LeaderFormErrors,
} from "@/components/leader/leaders/leader-validation";
import {
  useCitiesByStateQuery,
  useLeaderRolesQuery,
  useStatesDropdownQuery,
} from "@/queries/leader/leader.queries";
import type { LeaderFormValues } from "@/types/leader";
import { Mail, MapPin, User } from "lucide-react";

interface LeaderStep1Props {
  values: LeaderFormValues;
  errors: LeaderFormErrors;
  updateField: <K extends keyof LeaderFormValues>(
    field: K,
    val: LeaderFormValues[K]
  ) => void;
}

export function LeaderStep1Professional({
  values,
  errors,
  updateField,
}: LeaderStep1Props) {
  const rolesQuery = useLeaderRolesQuery();
  const statesQuery = useStatesDropdownQuery();

  const stateOptions: AppSelectOption[] = useMemo(() => {
    const list = (statesQuery.data ?? []).map((s) => ({
      label: s.name,
      value: s.name,
    }));
    if (values.state && !list.some((s) => s.value === values.state)) {
      list.unshift({ label: values.state, value: values.state });
    }
    return list;
  }, [statesQuery.data, values.state]);

  const selectedStateId = useMemo(() => {
    const found = (statesQuery.data ?? []).find(
      (s) =>
        s.name.toLowerCase() === values.state.toLowerCase() ||
        s.id === values.state
    );
    return found?.id || "";
  }, [statesQuery.data, values.state]);

  const citiesQuery = useCitiesByStateQuery(selectedStateId);

  const cityOptions: AppSelectOption[] = useMemo(() => {
    const list = (citiesQuery.data ?? []).map((c) => ({
      label: c.name,
      value: c.name,
    }));
    if (values.city && !list.some((c) => c.value === values.city)) {
      list.unshift({ label: values.city, value: values.city });
    }
    return list;
  }, [citiesQuery.data, values.city]);

  const roleOptions = useMemo(
    () =>
      (rolesQuery.data ?? []).map((r) => ({
        label: r.name,
        value: r.value,
      })),
    [rolesQuery.data]
  );

  return (
    <div className="space-y-4">
      <FormSectionCard
        title="Personal & Role Information"
        description="Assign leader role(s), full name, contact numbers, emails, and personal attributes."
        icon={User}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <FormFieldLabel htmlFor="leader-role" required>
                Role(s)
              </FormFieldLabel>
              <AppMultiSelect
                id="leader-role"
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

            <div>
              <FormFieldLabel htmlFor="leader-emp_code" required={false}>
                Employee Code
              </FormFieldLabel>
              <Input
                id="leader-emp_code"
                type="text"
                placeholder="e.g. LDR-001"
                value={values.emp_code}
                onChange={(e) => updateField("emp_code", e.target.value)}
                error={errors.emp_code}
                className="h-11 font-mono"
              />
              <FormFieldError message={errors.emp_code} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <FormFieldLabel htmlFor="leader-first_name">
                First Name
              </FormFieldLabel>
              <Input
                id="leader-first_name"
                type="text"
                placeholder="Enter first name"
                value={values.first_name}
                onChange={(e) => updateField("first_name", e.target.value)}
                error={errors.first_name}
                className="h-11"
              />
              <FormFieldError message={errors.first_name} />
            </div>

            <div>
              <FormFieldLabel htmlFor="leader-middle_name" required={false}>
                Middle Name
              </FormFieldLabel>
              <Input
                id="leader-middle_name"
                type="text"
                placeholder="Enter middle name (Optional)"
                value={values.middle_name}
                onChange={(e) => updateField("middle_name", e.target.value)}
                className="h-11"
              />
            </div>

            <div>
              <FormFieldLabel htmlFor="leader-last_name">
                Last Name
              </FormFieldLabel>
              <Input
                id="leader-last_name"
                type="text"
                placeholder="Enter last name"
                value={values.last_name}
                onChange={(e) => updateField("last_name", e.target.value)}
                error={errors.last_name}
                className="h-11"
              />
              <FormFieldError message={errors.last_name} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <FormFieldLabel htmlFor="leader-office_mobile">
                Office Mobile
              </FormFieldLabel>
              <MobileNumberInput
                id="leader-office_mobile"
                value={values.office_mobile}
                placeholder="10-digit mobile"
                error={errors.office_mobile}
                onChange={(e) =>
                  updateField(
                    "office_mobile",
                    e.target.value.replace(/\D/g, "").slice(0, 10)
                  )
                }
                className="h-11"
              />
              <FormFieldError message={errors.office_mobile} />
            </div>

            <div>
              <FormFieldLabel htmlFor="leader-initial_mobile">
                Personal Mobile
              </FormFieldLabel>
              <MobileNumberInput
                id="leader-initial_mobile"
                value={values.initial_mobile}
                placeholder="10-digit mobile"
                error={errors.initial_mobile}
                onChange={(e) =>
                  updateField(
                    "initial_mobile",
                    e.target.value.replace(/\D/g, "").slice(0, 10)
                  )
                }
                className="h-11"
              />
              <FormFieldError message={errors.initial_mobile} />
            </div>

            <div>
              <FormFieldLabel htmlFor="leader-office_email">
                Office Email
              </FormFieldLabel>
              <Input
                id="leader-office_email"
                type="email"
                placeholder="office@primewealthcare.com"
                value={values.office_email}
                onChange={(e) => updateField("office_email", e.target.value)}
                leftIcon={<Mail className="h-4 w-4 text-[var(--text-muted)]" />}
                error={errors.office_email}
                className="h-11"
              />
              <FormFieldError message={errors.office_email} />
            </div>

            <div>
              <FormFieldLabel htmlFor="leader-initial_email">
                Personal Email
              </FormFieldLabel>
              <Input
                id="leader-initial_email"
                type="email"
                placeholder="personal@example.com"
                value={values.initial_email}
                onChange={(e) => updateField("initial_email", e.target.value)}
                leftIcon={<Mail className="h-4 w-4 text-[var(--text-muted)]" />}
                error={errors.initial_email}
                className="h-11"
              />
              <FormFieldError message={errors.initial_email} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <FormFieldLabel htmlFor="leader-dob_day">
                Date of Birth
              </FormFieldLabel>
              <SegmentedDateInput
                idPrefix="leader-dob"
                day={values.dob_day}
                month={values.dob_month}
                year={values.dob_year}
                onChangeDay={(v) => updateField("dob_day", v)}
                onChangeMonth={(v) => updateField("dob_month", v)}
                onChangeYear={(v) => updateField("dob_year", v)}
                error={Boolean(
                  errors.dob_day || errors.dob_month || errors.dob_year
                )}
              />
              <FormFieldError
                message={errors.dob_day || errors.dob_month || errors.dob_year}
              />
            </div>

            <div>
              <FormFieldLabel htmlFor="leader-marital_status">
                Marital Status
              </FormFieldLabel>
              <AppSelect
                id="leader-marital_status"
                searchable={false}
                value={values.marital_status}
                onChange={(v) =>
                  updateField("marital_status", v as "married" | "unmarried")
                }
                placeholder="Select status..."
                options={[
                  { label: "Married", value: "married" },
                  { label: "Unmarried", value: "unmarried" },
                ]}
                error={Boolean(errors.marital_status)}
              />
              <FormFieldError message={errors.marital_status} />
            </div>

            <div>
              <FormFieldLabel htmlFor="leader-gender">Gender</FormFieldLabel>
              <AppSelect
                id="leader-gender"
                searchable={false}
                value={values.gender}
                onChange={(v) =>
                  updateField("gender", v as "MALE" | "FEMALE" | "OTHER")
                }
                placeholder="Select gender..."
                options={[
                  { label: "Male", value: "MALE" },
                  { label: "Female", value: "FEMALE" },
                  { label: "Other", value: "OTHER" },
                ]}
                error={Boolean(errors.gender)}
              />
              <FormFieldError message={errors.gender} />
            </div>

            <div>
              <FormFieldLabel htmlFor="leader-blood_group" required={false}>
                Blood Group
              </FormFieldLabel>
              <AppSelect
                id="leader-blood_group"
                searchable={false}
                value={values.blood_group}
                onChange={(v) => updateField("blood_group", v)}
                placeholder="Select blood group..."
                options={BLOOD_GROUP_OPTIONS.map((bg) => ({
                  label: bg,
                  value: bg,
                }))}
              />
            </div>
          </div>
        </div>
      </FormSectionCard>

      <FormSectionCard
        title="Residential Address"
        description="Current residential address and cascading state/city selection."
        icon={MapPin}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-1">
              <FormFieldLabel htmlFor="leader-address">Address</FormFieldLabel>
              <Input
                id="leader-address"
                type="text"
                placeholder="House / Flat / Building"
                value={values.address}
                onChange={(e) => updateField("address", e.target.value)}
                error={errors.address}
                className="h-11"
              />
              <FormFieldError message={errors.address} />
            </div>

            <div>
              <FormFieldLabel htmlFor="leader-area">Area</FormFieldLabel>
              <Input
                id="leader-area"
                type="text"
                placeholder="Area / Locality"
                value={values.area}
                onChange={(e) => updateField("area", e.target.value)}
                error={errors.area}
                className="h-11"
              />
              <FormFieldError message={errors.area} />
            </div>

            <div>
              <FormFieldLabel htmlFor="leader-landmark" required={false}>
                Landmark
              </FormFieldLabel>
              <Input
                id="leader-landmark"
                type="text"
                placeholder="Nearby landmark (Optional)"
                value={values.landmark}
                onChange={(e) => updateField("landmark", e.target.value)}
                className="h-11"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <FormFieldLabel htmlFor="leader-state">State</FormFieldLabel>
              <AppSelect
                id="leader-state"
                options={stateOptions}
                value={values.state}
                onChange={(val) => {
                  updateField("state", val);
                  updateField("city", "");
                }}
                placeholder="Select state..."
                searchPlaceholder="Search state..."
                isLoading={statesQuery.isLoading}
                error={Boolean(errors.state)}
              />
              <FormFieldError message={errors.state} />
            </div>

            <div>
              <FormFieldLabel htmlFor="leader-city">City</FormFieldLabel>
              <AppSelect
                id="leader-city"
                options={cityOptions}
                value={values.city}
                onChange={(val) => updateField("city", val)}
                placeholder={
                  values.state ? "Select city..." : "Select state first"
                }
                searchPlaceholder="Search city..."
                disabled={!values.state}
                isLoading={citiesQuery.isLoading}
                error={Boolean(errors.city)}
              />
              <FormFieldError message={errors.city} />
            </div>

            <div>
              <FormFieldLabel htmlFor="leader-pincode">Pincode</FormFieldLabel>
              <Input
                id="leader-pincode"
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="6-digit pincode"
                value={values.pincode}
                onChange={(e) =>
                  updateField(
                    "pincode",
                    e.target.value.replace(/\D/g, "").slice(0, 6)
                  )
                }
                error={errors.pincode}
                className="h-11 font-mono"
              />
              <FormFieldError message={errors.pincode} />
            </div>
          </div>
        </div>
      </FormSectionCard>
    </div>
  );
}
