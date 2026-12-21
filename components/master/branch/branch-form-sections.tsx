"use client";

import React from "react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  FormFieldError,
  FormFieldLabel,
  FormSectionCard,
} from "@/components/ui/form-primitives";
import type { BranchFormErrors } from "@/components/master/branch/branch-validation";
import type { BranchFormValues, BranchStatus } from "@/types/branch";
import { Building2, Globe, Mail, MapPin, Phone, UserCheck } from "lucide-react";
import { cn } from "@/lib/utils";

interface BranchSectionProps {
  values: BranchFormValues;
  errors: BranchFormErrors;
  countryOptions: readonly string[];
  stateOptions: readonly string[];
  updateField: <K extends keyof BranchFormValues>(
    field: K,
    val: BranchFormValues[K]
  ) => void;
  handleDigits: (
    field: "helpline_number" | "branch_manager_number" | "pincode",
    raw: string,
    maxLen: number
  ) => void;
}

export function BranchBasicSection({
  values,
  errors,
  countryOptions,
  updateField,
  handleDigits,
}: Omit<BranchSectionProps, "stateOptions">) {
  return (
    <FormSectionCard
      title="Basic Information"
      description="Core branch identity, official contact details, and assigned branch manager."
      icon={Building2}
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4 2xl:gap-5">
        <div>
          <FormFieldLabel htmlFor="branch-name">Branch Name</FormFieldLabel>
          <Input
            id="branch-name"
            type="text"
            placeholder="e.g. AHMEDABAD HEAD OFFICE"
            value={values.name}
            onChange={(e) => updateField("name", e.target.value)}
            error={errors.name}
            className="h-11"
          />
          <FormFieldError message={errors.name} />
        </div>

        <div>
          <FormFieldLabel htmlFor="branch-branch_code">Branch Code</FormFieldLabel>
          <Input
            id="branch-branch_code"
            type="text"
            placeholder="e.g. AMD-01"
            value={values.branch_code}
            onChange={(e) =>
              updateField("branch_code", e.target.value.toUpperCase())
            }
            error={errors.branch_code}
            className="h-11 font-mono uppercase"
          />
          <FormFieldError message={errors.branch_code} />
        </div>

        <div>
          <FormFieldLabel htmlFor="branch-helpline_number">
            Helpline Number
          </FormFieldLabel>
          <div className="flex items-stretch">
            <span
              className={cn(
                "inline-flex items-center rounded-l-lg border border-r-0 bg-[var(--surface-secondary)] px-3 text-xs font-bold text-[var(--text-primary)] select-none",
                errors.helpline_number
                  ? "border-[var(--error)]"
                  : "border-[var(--input-border)]"
              )}
            >
              +91
            </span>
            <Input
              id="branch-helpline_number"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              placeholder="10-digit helpline number"
              value={values.helpline_number}
              onChange={(e) =>
                handleDigits("helpline_number", e.target.value, 10)
              }
              error={errors.helpline_number}
              className="h-11 rounded-l-none"
            />
          </div>
          <FormFieldError message={errors.helpline_number} />
        </div>

        <div>
          <FormFieldLabel htmlFor="branch-email">Email</FormFieldLabel>
          <Input
            id="branch-email"
            type="email"
            placeholder="branch@primewealthcare.com"
            value={values.email}
            onChange={(e) => updateField("email", e.target.value)}
            leftIcon={<Mail className="h-4 w-4 text-[var(--text-muted)]" />}
            error={errors.email}
            className="h-11"
          />
          <FormFieldError message={errors.email} />
        </div>

        <div>
          <FormFieldLabel htmlFor="branch-branch_manager_name">
            Branch Manager Name
          </FormFieldLabel>
          <Input
            id="branch-branch_manager_name"
            type="text"
            placeholder="e.g. RAJESH PATEL"
            value={values.branch_manager_name}
            onChange={(e) => updateField("branch_manager_name", e.target.value)}
            leftIcon={
              <UserCheck className="h-4 w-4 text-[var(--text-muted)]" />
            }
            error={errors.branch_manager_name}
            className="h-11"
          />
          <FormFieldError message={errors.branch_manager_name} />
        </div>

        <div>
          <FormFieldLabel htmlFor="branch-branch_manager_email">
            Branch Manager Email
          </FormFieldLabel>
          <Input
            id="branch-branch_manager_email"
            type="email"
            placeholder="manager@primewealthcare.com"
            value={values.branch_manager_email}
            onChange={(e) =>
              updateField("branch_manager_email", e.target.value)
            }
            leftIcon={<Mail className="h-4 w-4 text-[var(--text-muted)]" />}
            error={errors.branch_manager_email}
            className="h-11"
          />
          <FormFieldError message={errors.branch_manager_email} />
        </div>

        <div>
          <FormFieldLabel htmlFor="branch-branch_manager_number">
            Branch Manager Number
          </FormFieldLabel>
          <Input
            id="branch-branch_manager_number"
            type="tel"
            inputMode="numeric"
            maxLength={10}
            placeholder="10-digit manager mobile"
            value={values.branch_manager_number}
            onChange={(e) =>
              handleDigits("branch_manager_number", e.target.value, 10)
            }
            leftIcon={<Phone className="h-4 w-4 text-[var(--text-muted)]" />}
            error={errors.branch_manager_number}
            className="h-11"
          />
          <FormFieldError message={errors.branch_manager_number} />
        </div>

        <div>
          <FormFieldLabel>Country</FormFieldLabel>
          <Select
            value={values.country}
            onValueChange={(val) => updateField("country", val)}
          >
            <SelectTrigger
              id="branch-country"
              className={cn(errors.country && "border-[var(--error)]")}
            >
              <SelectValue placeholder="Select country..." />
            </SelectTrigger>
            <SelectContent searchable searchPlaceholder="Search country...">
              {countryOptions.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FormFieldError message={errors.country} />
        </div>
      </div>
    </FormSectionCard>
  );
}

export function BranchAddressSection({
  values,
  errors,
  stateOptions,
  updateField,
  handleDigits,
}: Omit<BranchSectionProps, "countryOptions">) {
  return (
    <FormSectionCard
      title="Address Information"
      description="Physical office address, operational status, and Google Map pin link."
      icon={MapPin}
    >
      <div className="space-y-3.5 sm:space-y-4 2xl:space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4 2xl:gap-5">
          <div>
            <FormFieldLabel htmlFor="branch-address_line_1">
              Address Line 1
            </FormFieldLabel>
            <textarea
              id="branch-address_line_1"
              rows={3}
              placeholder="Building / Office No., Floor, Complex Name"
              value={values.address_line_1}
              onChange={(e) => updateField("address_line_1", e.target.value)}
              className={cn(
                "w-full rounded-lg border bg-[var(--surface)] px-3 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] !outline-none focus:border-[var(--teal)] focus:ring-2 focus:ring-[var(--teal)]/20",
                errors.address_line_1
                  ? "border-[var(--error)]"
                  : "border-[var(--input-border)]"
              )}
            />
            <FormFieldError message={errors.address_line_1} />
          </div>

          <div>
            <FormFieldLabel htmlFor="branch-address_line_2">
              Address Line 2
            </FormFieldLabel>
            <textarea
              id="branch-address_line_2"
              rows={3}
              placeholder="Street, Landmark, Locality / Area"
              value={values.address_line_2}
              onChange={(e) => updateField("address_line_2", e.target.value)}
              className={cn(
                "w-full rounded-lg border bg-[var(--surface)] px-3 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] !outline-none focus:border-[var(--teal)] focus:ring-2 focus:ring-[var(--teal)]/20",
                errors.address_line_2
                  ? "border-[var(--error)]"
                  : "border-[var(--input-border)]"
              )}
            />
            <FormFieldError message={errors.address_line_2} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 2xl:gap-5">
          <div>
            <FormFieldLabel>State</FormFieldLabel>
            <Select
              value={values.state}
              onValueChange={(val) => updateField("state", val)}
            >
              <SelectTrigger
                id="branch-state"
                className={cn(errors.state && "border-[var(--error)]")}
              >
                <SelectValue placeholder="Select state..." />
              </SelectTrigger>
              <SelectContent
                className="max-h-72"
                searchable
                searchPlaceholder="Search Indian state..."
              >
                {stateOptions.map((st) => (
                  <SelectItem key={st} value={st}>
                    {st}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FormFieldError message={errors.state} />
          </div>

          <div>
            <FormFieldLabel htmlFor="branch-city">City</FormFieldLabel>
            <Input
              id="branch-city"
              type="text"
              placeholder="e.g. AHMEDABAD"
              value={values.city}
              onChange={(e) => updateField("city", e.target.value)}
              error={errors.city}
              className="h-11"
            />
            <FormFieldError message={errors.city} />
          </div>

          <div>
            <FormFieldLabel htmlFor="branch-pincode">Pincode</FormFieldLabel>
            <Input
              id="branch-pincode"
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="6-digit pincode"
              value={values.pincode}
              onChange={(e) => handleDigits("pincode", e.target.value, 6)}
              error={errors.pincode}
              className="h-11 font-mono"
            />
            <FormFieldError message={errors.pincode} />
          </div>

          <div>
            <FormFieldLabel>Status</FormFieldLabel>
            <Select
              value={values.status}
              onValueChange={(val) =>
                updateField("status", val as BranchStatus)
              }
            >
              <SelectTrigger
                id="branch-status"
                className={cn(errors.status && "border-[var(--error)]")}
              >
                <SelectValue placeholder="Select status..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ACTIVE">ACTIVE</SelectItem>
                <SelectItem value="DEACTIVE">DEACTIVE</SelectItem>
              </SelectContent>
            </Select>
            <FormFieldError message={errors.status} />
          </div>
        </div>

        <div>
          <FormFieldLabel htmlFor="branch-location_link">
            Google Map Location
          </FormFieldLabel>
          <Input
            id="branch-location_link"
            type="url"
            placeholder="https://maps.google.com/?q=..."
            value={values.location_link}
            onChange={(e) => updateField("location_link", e.target.value)}
            leftIcon={<Globe className="h-4 w-4 text-[var(--text-muted)]" />}
            error={errors.location_link}
            className="h-11"
          />
          <FormFieldError message={errors.location_link} />
        </div>
      </div>
    </FormSectionCard>
  );
}
