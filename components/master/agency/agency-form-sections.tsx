"use client";

import React from "react";
import { Input } from "@/components/ui/input";
import { AppSelect, type AppSelectOption } from "@/components/ui/app-select";
import { DatePicker } from "@/components/ui/date-picker";
import {
  FormFieldError,
  FormFieldLabel,
  FormSectionCard,
} from "@/components/ui/form-primitives";
import type { AgencyFormErrors } from "@/components/master/agency/agency-validation";
import type { AgencyFormValues, AgencyStatus } from "@/types/agency";
import {
  Building2,
  FileBadge2,
  Mail,
  MapPin,
  Percent,
  UserCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";

function IndianPhoneField({
  id,
  value,
  placeholder,
  error,
  onChange,
}: {
  id: string;
  value: string;
  placeholder: string;
  error?: string;
  onChange: (digits: string) => void;
}) {
  return (
    <div className="flex items-stretch">
      <span
        className={cn(
          "inline-flex items-center rounded-l-lg border border-r-0 bg-[var(--surface-secondary)] px-3 text-xs font-semibold text-[var(--text-primary)] select-none",
          error ? "border-[var(--error)]" : "border-[var(--input-border)]"
        )}
      >
        +91
      </span>
      <Input
        id={id}
        type="tel"
        inputMode="numeric"
        maxLength={10}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 10))}
        error={error}
        className="h-11 rounded-l-none"
      />
    </div>
  );
}

interface AgencyFormSectionsProps {
  values: AgencyFormValues;
  errors: AgencyFormErrors;
  companyOptions: AppSelectOption[];
  branchOptions: AppSelectOption[];
  companiesLoading: boolean;
  branchesLoading: boolean;
  stateOptions: AppSelectOption[];
  cityOptions: AppSelectOption[];
  countryOptions: AppSelectOption[];
  updateField: <K extends keyof AgencyFormValues>(
    field: K,
    val: AgencyFormValues[K]
  ) => void;
}

export function AgencyFormSections({
  values,
  errors,
  companyOptions,
  branchOptions,
  companiesLoading,
  branchesLoading,
  stateOptions,
  cityOptions,
  countryOptions,
  updateField,
}: AgencyFormSectionsProps) {
  return (
    <>
      <FormSectionCard
        title="Agency & License Information"
        description="Insurance company mapping, agency identity, and license validity period."
        icon={FileBadge2}
      >
        <div className="space-y-3.5 sm:space-y-4 2xl:space-y-5">
          {/* Row 1 (3-column grid) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4 2xl:gap-5">
            <div>
              <FormFieldLabel htmlFor="agency-select_company">
                Select Company
              </FormFieldLabel>
              <AppSelect
                id="agency-select_company"
                options={companyOptions}
                value={values.select_company}
                onChange={(val) => updateField("select_company", val)}
                placeholder="Select insurance company..."
                searchPlaceholder="Search company..."
                isLoading={companiesLoading}
                error={Boolean(errors.select_company)}
              />
              <FormFieldError message={errors.select_company} />
            </div>

            <div>
              <FormFieldLabel htmlFor="agency-agency_code">
                Agency Code
              </FormFieldLabel>
              <Input
                id="agency-agency_code"
                type="text"
                placeholder="e.g. AGY-001"
                value={values.agency_code}
                onChange={(e) =>
                  updateField("agency_code", e.target.value.toUpperCase())
                }
                error={errors.agency_code}
                className="h-11 font-mono uppercase"
              />
              <FormFieldError message={errors.agency_code} />
            </div>

            <div>
              <FormFieldLabel htmlFor="agency-agency_name">
                Agency Name
              </FormFieldLabel>
              <Input
                id="agency-agency_name"
                type="text"
                placeholder="e.g. PRIME WEALTH AGENCY"
                value={values.agency_name}
                onChange={(e) => updateField("agency_name", e.target.value)}
                error={errors.agency_name}
                className="h-11"
              />
              <FormFieldError message={errors.agency_name} />
            </div>
          </div>

          {/* Row 2 (3-column grid) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4 2xl:gap-5">
            <div>
              <FormFieldLabel htmlFor="agency-license_no">
                License Number
              </FormFieldLabel>
              <Input
                id="agency-license_no"
                type="text"
                placeholder="e.g. LIC-987654"
                value={values.license_no}
                onChange={(e) =>
                  updateField("license_no", e.target.value.toUpperCase())
                }
                error={errors.license_no}
                className="h-11 font-mono uppercase"
              />
              <FormFieldError message={errors.license_no} />
            </div>

            <div>
              <FormFieldLabel htmlFor="agency-license_valid_from">
                License Valid From
              </FormFieldLabel>
              <DatePicker
                id="agency-license_valid_from"
                value={values.license_valid_from}
                onChange={(iso) => {
                  updateField("license_valid_from", iso);
                  if (
                    iso &&
                    values.license_valid_till &&
                    values.license_valid_till < iso
                  ) {
                    updateField("license_valid_till", "");
                  }
                }}
                error={Boolean(errors.license_valid_from)}
              />
              <FormFieldError message={errors.license_valid_from} />
            </div>

            <div>
              <FormFieldLabel htmlFor="agency-license_valid_till">
                License Valid Till
              </FormFieldLabel>
              <DatePicker
                id="agency-license_valid_till"
                value={values.license_valid_till}
                minDate={values.license_valid_from || undefined}
                onChange={(iso) => updateField("license_valid_till", iso)}
                error={Boolean(errors.license_valid_till)}
              />
              <FormFieldError message={errors.license_valid_till} />
            </div>
          </div>
        </div>
      </FormSectionCard>

      <FormSectionCard
        title="Management, Branch & Contact Details"
        description="Assigned branch & sales managers, revenue share percentage, and helpline."
        icon={UserCheck}
      >
        <div className="space-y-3.5 sm:space-y-4 2xl:space-y-5">
          {/* Row 3 (2-column grid) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4 2xl:gap-5">
            <div>
              <FormFieldLabel htmlFor="agency-branch_manager_name">
                Branch Manager Name
              </FormFieldLabel>
              <Input
                id="agency-branch_manager_name"
                type="text"
                placeholder="Enter branch manager name"
                value={values.branch_manager_name}
                onChange={(e) =>
                  updateField("branch_manager_name", e.target.value)
                }
                error={errors.branch_manager_name}
                className="h-11"
              />
              <FormFieldError message={errors.branch_manager_name} />
            </div>

            <div>
              <FormFieldLabel htmlFor="agency-branch_manager_number">
                Branch Manager Number
              </FormFieldLabel>
              <IndianPhoneField
                id="agency-branch_manager_number"
                value={values.branch_manager_number}
                placeholder="10-digit branch manager number"
                error={errors.branch_manager_number}
                onChange={(d) => updateField("branch_manager_number", d)}
              />
              <FormFieldError message={errors.branch_manager_number} />
            </div>
          </div>

          {/* Row 4 (2-column grid) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4 2xl:gap-5">
            <div>
              <FormFieldLabel htmlFor="agency-sales_manager_name">
                Sales Manager Name
              </FormFieldLabel>
              <Input
                id="agency-sales_manager_name"
                type="text"
                placeholder="Enter sales manager name"
                value={values.sales_manager_name}
                onChange={(e) =>
                  updateField("sales_manager_name", e.target.value)
                }
                error={errors.sales_manager_name}
                className="h-11"
              />
              <FormFieldError message={errors.sales_manager_name} />
            </div>

            <div>
              <FormFieldLabel htmlFor="agency-sales_manager_number">
                Sales Manager Number
              </FormFieldLabel>
              <IndianPhoneField
                id="agency-sales_manager_number"
                value={values.sales_manager_number}
                placeholder="10-digit sales manager number"
                error={errors.sales_manager_number}
                onChange={(d) => updateField("sales_manager_number", d)}
              />
              <FormFieldError message={errors.sales_manager_number} />
            </div>
          </div>

          {/* Row 5 (2-column grid) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4 2xl:gap-5">
            <div>
              <FormFieldLabel
                htmlFor="agency-company_percentage"
                required={false}
              >
                Company Percentage %
              </FormFieldLabel>
              <Input
                id="agency-company_percentage"
                type="number"
                min={0}
                max={100}
                step="0.01"
                placeholder="0"
                value={values.company_percentage}
                onChange={(e) =>
                  updateField("company_percentage", e.target.value)
                }
                leftIcon={
                  <Percent className="h-4 w-4 text-[var(--text-muted)]" />
                }
                error={errors.company_percentage}
                className="h-11"
              />
              <FormFieldError message={errors.company_percentage} />
            </div>

            <div>
              <FormFieldLabel htmlFor="agency-select_branch">
                Select Branch
              </FormFieldLabel>
              <AppSelect
                id="agency-select_branch"
                options={branchOptions}
                value={values.select_branch}
                onChange={(val) => updateField("select_branch", val)}
                placeholder="Select PWS branch..."
                searchPlaceholder="Search branch..."
                isLoading={branchesLoading}
                error={Boolean(errors.select_branch)}
              />
              <FormFieldError message={errors.select_branch} />
            </div>
          </div>

          {/* Row 6 (2-column grid) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4 2xl:gap-5">
            <div>
              <FormFieldLabel htmlFor="agency-helpline_number">
                Helpline Number
              </FormFieldLabel>
              <IndianPhoneField
                id="agency-helpline_number"
                value={values.helpline_number}
                placeholder="10-digit helpline number"
                error={errors.helpline_number}
                onChange={(d) => updateField("helpline_number", d)}
              />
              <FormFieldError message={errors.helpline_number} />
            </div>

            <div>
              <FormFieldLabel htmlFor="agency-email">Email</FormFieldLabel>
              <Input
                id="agency-email"
                type="email"
                placeholder="agency@primewealthcare.com"
                value={values.email}
                onChange={(e) => updateField("email", e.target.value)}
                leftIcon={<Mail className="h-4 w-4 text-[var(--text-muted)]" />}
                error={errors.email}
                className="h-11"
              />
              <FormFieldError message={errors.email} />
            </div>
          </div>
        </div>
      </FormSectionCard>

      <FormSectionCard
        title="Address & Operational Status"
        description="Registered office address, state/city/country, pincode, and active status."
        icon={MapPin}
      >
        <div className="space-y-3.5 sm:space-y-4 2xl:space-y-5">
          {/* Row 7 (2-column grid) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4 2xl:gap-5">
            <div>
              <FormFieldLabel htmlFor="agency-address_line1">
                Address Line 1
              </FormFieldLabel>
              <textarea
                id="agency-address_line1"
                rows={3}
                placeholder="Building / Office No., Floor, Complex"
                value={values.address_line1}
                onChange={(e) => updateField("address_line1", e.target.value)}
                className={cn(
                  "w-full rounded-lg border bg-[var(--surface)] px-3 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] !outline-none focus:border-[var(--teal)] focus:ring-2 focus:ring-[var(--teal)]/20",
                  errors.address_line1
                    ? "border-[var(--error)]"
                    : "border-[var(--input-border)]"
                )}
              />
              <FormFieldError message={errors.address_line1} />
            </div>

            <div>
              <FormFieldLabel
                htmlFor="agency-address_line2"
                required={false}
              >
                Address Line 2
              </FormFieldLabel>
              <textarea
                id="agency-address_line2"
                rows={3}
                placeholder="Street, Landmark, Locality (Optional)"
                value={values.address_line2}
                onChange={(e) => updateField("address_line2", e.target.value)}
                className="w-full rounded-lg border border-[var(--input-border)] bg-[var(--surface)] px-3 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] !outline-none focus:border-[var(--teal)] focus:ring-2 focus:ring-[var(--teal)]/20"
              />
            </div>
          </div>

          {/* Row 8 (2-column grid of AppSelect dropdowns) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4 2xl:gap-5">
            <div>
              <FormFieldLabel htmlFor="agency-state">State</FormFieldLabel>
              <AppSelect
                id="agency-state"
                options={stateOptions}
                value={values.state}
                onChange={(val) => updateField("state", val)}
                placeholder="Select state..."
                searchPlaceholder="Search state..."
                error={Boolean(errors.state)}
              />
              <FormFieldError message={errors.state} />
            </div>

            <div>
              <FormFieldLabel htmlFor="agency-city">City</FormFieldLabel>
              <AppSelect
                id="agency-city"
                options={cityOptions}
                value={values.city}
                onChange={(val) => updateField("city", val)}
                placeholder="Select city..."
                searchPlaceholder="Search city..."
                error={Boolean(errors.city)}
              />
              <FormFieldError message={errors.city} />
            </div>

            <div>
              <FormFieldLabel htmlFor="agency-country">Country</FormFieldLabel>
              <AppSelect
                id="agency-country"
                options={countryOptions}
                value={values.country}
                onChange={(val) => updateField("country", val)}
                placeholder="Select country..."
                searchPlaceholder="Search country..."
                error={Boolean(errors.country)}
              />
              <FormFieldError message={errors.country} />
            </div>

            <div>
              <FormFieldLabel htmlFor="agency-status">Status</FormFieldLabel>
              <AppSelect
                id="agency-status"
                searchable={false}
                options={[
                  { label: "ACTIVE", value: "ACTIVE" },
                  { label: "DEACTIVE", value: "DEACTIVE" },
                ]}
                value={values.status}
                onChange={(val) => updateField("status", val as AgencyStatus)}
                placeholder="Select status..."
                error={Boolean(errors.status)}
              />
              <FormFieldError message={errors.status} />
            </div>
          </div>

          {/* Row 9: Pincode */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4 2xl:gap-5">
            <div>
              <FormFieldLabel htmlFor="agency-pincode">Pincode</FormFieldLabel>
              <Input
                id="agency-pincode"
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
                leftIcon={
                  <Building2 className="h-4 w-4 text-[var(--text-muted)]" />
                }
                error={errors.pincode}
                className="h-11 font-mono"
              />
              <FormFieldError message={errors.pincode} />
            </div>
          </div>
        </div>
      </FormSectionCard>
    </>
  );
}
