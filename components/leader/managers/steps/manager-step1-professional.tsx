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
import { SegmentedDateInput } from "@/components/leader/shared/leader-ui-primitives";
import type { ManagerFormErrors } from "@/components/leader/managers/manager-validation";
import {
  useCitiesByStateQuery,
  useStatesDropdownQuery,
} from "@/queries/leader/leader.queries";
import type { ManagerFormValues, ManagerVariant } from "@/types/leader";
import { Mail, MapPin, User } from "lucide-react";

interface ManagerStep1Props {
  variant: ManagerVariant;
  values: ManagerFormValues;
  errors: ManagerFormErrors;
  updateField: <K extends keyof ManagerFormValues>(
    field: K,
    val: ManagerFormValues[K]
  ) => void;
}

export function ManagerStep1Professional({
  variant,
  values,
  errors,
  updateField,
}: ManagerStep1Props) {
  const statesQuery = useStatesDropdownQuery();

  const resolvedStateId = useMemo(() => {
    const list = statesQuery.data ?? [];
    const byId = list.find((s) => s.id === values.state);
    if (byId) return byId.id;
    const byName = list.find(
      (s) => s.name.toLowerCase() === values.state.toLowerCase()
    );
    return byName?.id || values.state;
  }, [statesQuery.data, values.state]);

  const citiesQuery = useCitiesByStateQuery(resolvedStateId);

  const stateOptions: AppSelectOption[] = useMemo(() => {
    const list = (statesQuery.data ?? []).map((s) => ({
      label: s.name,
      value: s.id,
    }));
    if (
      values.state &&
      !list.some(
        (s) =>
          s.value === values.state ||
          s.label.toLowerCase() === values.state.toLowerCase()
      )
    ) {
      list.unshift({ label: values.state, value: values.state });
    }
    return list;
  }, [statesQuery.data, values.state]);

  const cityOptions: AppSelectOption[] = useMemo(() => {
    const list = (citiesQuery.data ?? []).map((c) => ({
      label: c.name,
      value: c.name,
    }));
    if (
      values.city &&
      !list.some(
        (c) =>
          c.value.toLowerCase() === values.city.toLowerCase() ||
          c.label.toLowerCase() === values.city.toLowerCase()
      )
    ) {
      list.unshift({ label: values.city, value: values.city });
    }
    return list;
  }, [citiesQuery.data, values.city]);

  const isSalesManager = variant === "sales_manager";
  const isEmployee = variant === "employee";

  return (
    <div className="space-y-4">
      <FormSectionCard
        title="Professional & Personal Information"
        description="Enter personal identity, contact numbers, emails, and birth details."
        icon={User}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <FormFieldLabel htmlFor="mgr-first_name">
                First Name
              </FormFieldLabel>
              <Input
                id="mgr-first_name"
                type="text"
                placeholder="FIRST NAME"
                value={values.first_name}
                onChange={(e) =>
                  updateField("first_name", e.target.value.toUpperCase())
                }
                error={errors.first_name}
                className="h-11 uppercase"
              />
              <FormFieldError message={errors.first_name} />
            </div>

            <div>
              <FormFieldLabel htmlFor="mgr-middle_name" required={false}>
                Middle Name
              </FormFieldLabel>
              <Input
                id="mgr-middle_name"
                type="text"
                placeholder="MIDDLE NAME (OPTIONAL)"
                value={values.middle_name}
                onChange={(e) =>
                  updateField("middle_name", e.target.value.toUpperCase())
                }
                className="h-11 uppercase"
              />
            </div>

            <div>
              <FormFieldLabel htmlFor="mgr-last_name">
                Last Name
              </FormFieldLabel>
              <Input
                id="mgr-last_name"
                type="text"
                placeholder="LAST NAME"
                value={values.last_name}
                onChange={(e) =>
                  updateField("last_name", e.target.value.toUpperCase())
                }
                error={errors.last_name}
                className="h-11 uppercase"
              />
              <FormFieldError message={errors.last_name} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <FormFieldLabel htmlFor="mgr-office_mobile">
                Office Mobile
              </FormFieldLabel>
              <MobileNumberInput
                id="mgr-office_mobile"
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
              <FormFieldLabel
                htmlFor="mgr-initial_mobile"
                required={isSalesManager}
              >
                Personal Mobile
              </FormFieldLabel>
              <MobileNumberInput
                id="mgr-initial_mobile"
                value={values.initial_mobile}
                placeholder={
                  isSalesManager ? "10-digit mobile" : "Optional 10-digit"
                }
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
              <FormFieldLabel htmlFor="mgr-office_email">
                Office Email
              </FormFieldLabel>
              <Input
                id="mgr-office_email"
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
              <FormFieldLabel htmlFor="mgr-initial_email">
                Personal Email
              </FormFieldLabel>
              <Input
                id="mgr-initial_email"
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <FormFieldLabel htmlFor="mgr-dob_day">
                Date of Birth
              </FormFieldLabel>
              <SegmentedDateInput
                idPrefix="mgr-dob"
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
              <FormFieldLabel
                htmlFor="mgr-marital_status"
                required={isEmployee}
              >
                Marital Status
              </FormFieldLabel>
              <AppSelect
                id="mgr-marital_status"
                searchable={false}
                value={values.marital_status}
                onChange={(v) =>
                  updateField("marital_status", v as "M" | "U")
                }
                placeholder="Select marital status..."
                options={[
                  { label: "Married (M)", value: "M" },
                  { label: "Unmarried (U)", value: "U" },
                ]}
                error={Boolean(errors.marital_status)}
              />
              <FormFieldError message={errors.marital_status} />
            </div>

            <div>
              <FormFieldLabel htmlFor="mgr-gender">Gender</FormFieldLabel>
              <AppSelect
                id="mgr-gender"
                searchable={false}
                value={values.gender}
                onChange={(v) =>
                  updateField("gender", v as "M" | "F" | "O")
                }
                placeholder="Select gender..."
                options={[
                  { label: "Male (M)", value: "M" },
                  { label: "Female (F)", value: "F" },
                  { label: "Other (O)", value: "O" },
                ]}
                error={Boolean(errors.gender)}
              />
              <FormFieldError message={errors.gender} />
            </div>
          </div>
        </div>
      </FormSectionCard>

      <FormSectionCard
        title="Residential Address"
        description="Address, cascading state/city lookup, and pincode."
        icon={MapPin}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <FormFieldLabel htmlFor="mgr-address">Address</FormFieldLabel>
              <Input
                id="mgr-address"
                type="text"
                placeholder="HOUSE / FLAT / BUILDING"
                value={values.address}
                onChange={(e) =>
                  updateField("address", e.target.value.toUpperCase())
                }
                error={errors.address}
                className="h-11 uppercase"
              />
              <FormFieldError message={errors.address} />
            </div>

            <div>
              <FormFieldLabel htmlFor="mgr-area">Area</FormFieldLabel>
              <Input
                id="mgr-area"
                type="text"
                placeholder="AREA / LOCALITY"
                value={values.area}
                onChange={(e) =>
                  updateField("area", e.target.value.toUpperCase())
                }
                error={errors.area}
                className="h-11 uppercase"
              />
              <FormFieldError message={errors.area} />
            </div>

            <div>
              <FormFieldLabel htmlFor="mgr-landmark" required={false}>
                Landmark
              </FormFieldLabel>
              <Input
                id="mgr-landmark"
                type="text"
                placeholder="LANDMARK (OPTIONAL)"
                value={values.landmark}
                onChange={(e) =>
                  updateField("landmark", e.target.value.toUpperCase())
                }
                className="h-11 uppercase"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <FormFieldLabel htmlFor="mgr-state">State</FormFieldLabel>
              <AppSelect
                id="mgr-state"
                options={stateOptions}
                value={resolvedStateId}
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
              <FormFieldLabel htmlFor="mgr-city">City</FormFieldLabel>
              <AppSelect
                id="mgr-city"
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
              <FormFieldLabel htmlFor="mgr-pincode">Pincode</FormFieldLabel>
              <Input
                id="mgr-pincode"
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
