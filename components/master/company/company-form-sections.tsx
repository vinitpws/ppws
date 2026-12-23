"use client";

import React from "react";
import { Input } from "@/components/ui/input";
import { MobileNumberInput } from "@/components/ui/mobile-number-input";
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
import type { CompanyFormErrors } from "@/components/master/company/company-validation";
import { INSURANCE_TYPES } from "@/lib/constants/india";
import type {
  CompanyFormValues,
  CompanyStatus,
  InsuranceType,
} from "@/types/company";
import {
  Building2,
  Mail,
  MapPin,
  Navigation,
  Phone,
  UserCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface CompanySectionProps {
  values: CompanyFormValues;
  errors: CompanyFormErrors;
  stateOptions: readonly string[];
  updateField: <K extends keyof CompanyFormValues>(
    field: K,
    val: CompanyFormValues[K]
  ) => void;
  handleDigits: (
    field: "zone_head_mobile" | "pincode",
    raw: string,
    maxLen: number
  ) => void;
}

export function CompanyBasicSection({
  values,
  errors,
  updateField,
}: Pick<CompanySectionProps, "values" | "errors" | "updateField">) {
  return (
    <FormSectionCard
      title="Basic Information"
      description="Insurance partner identity, helpline, ADO code, category, and status."
      icon={Building2}
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4 2xl:gap-5">
        <div>
          <FormFieldLabel htmlFor="company-insurance_company_name">
            Company Name
          </FormFieldLabel>
          <Input
            id="company-insurance_company_name"
            type="text"
            placeholder="e.g. HDFC ERGO GENERAL INSURANCE"
            value={values.insurance_company_name}
            onChange={(e) =>
              updateField("insurance_company_name", e.target.value)
            }
            error={errors.insurance_company_name}
            className="h-11"
          />
          <FormFieldError message={errors.insurance_company_name} />
        </div>

        <div>
          <FormFieldLabel htmlFor="company-ado_code">ADO Code</FormFieldLabel>
          <Input
            id="company-ado_code"
            type="text"
            placeholder="e.g. ADO-1024"
            value={values.ado_code}
            onChange={(e) =>
              updateField("ado_code", e.target.value.toUpperCase())
            }
            error={errors.ado_code}
            className="h-11 font-mono uppercase"
          />
          <FormFieldError message={errors.ado_code} />
        </div>

        <div>
          <FormFieldLabel htmlFor="company-helpline_no">
            Helpline Number
          </FormFieldLabel>
          <Input
            id="company-helpline_no"
            type="tel"
            placeholder="e.g. 18002700700"
            value={values.helpline_no}
            onChange={(e) =>
              updateField(
                "helpline_no",
                e.target.value.replace(/[^\d+\-\s]/g, "")
              )
            }
            leftIcon={<Phone className="h-4 w-4 text-[var(--text-muted)]" />}
            error={errors.helpline_no}
            className="h-11"
          />
          <FormFieldError message={errors.helpline_no} />
        </div>

        <div>
          <FormFieldLabel htmlFor="company-email">Email</FormFieldLabel>
          <Input
            id="company-email"
            type="email"
            placeholder="support@company.com"
            value={values.email}
            onChange={(e) => updateField("email", e.target.value)}
            leftIcon={<Mail className="h-4 w-4 text-[var(--text-muted)]" />}
            error={errors.email}
            className="h-11"
          />
          <FormFieldError message={errors.email} />
        </div>

        <div>
          <FormFieldLabel htmlFor="company-short_name">Short Name</FormFieldLabel>
          <Input
            id="company-short_name"
            type="text"
            placeholder="e.g. LIC, HDFC"
            value={values.short_name}
            onChange={(e) =>
              updateField("short_name", e.target.value.toUpperCase())
            }
            error={errors.short_name}
            className="h-11 uppercase"
          />
          <FormFieldError message={errors.short_name} />
        </div>

        <div>
          <FormFieldLabel>Insurance Type</FormFieldLabel>
          <Select
            value={values.insurance_type}
            onValueChange={(val) =>
              updateField("insurance_type", val as InsuranceType)
            }
          >
            <SelectTrigger
              id="company-insurance_type"
              className={cn(errors.insurance_type && "border-[var(--error)]")}
            >
              <SelectValue placeholder="Select insurance type..." />
            </SelectTrigger>
            <SelectContent>
              {INSURANCE_TYPES.map((type) => (
                <SelectItem key={type} value={type}>
                  {type}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FormFieldError message={errors.insurance_type} />
        </div>

        <div>
          <FormFieldLabel htmlFor="company-zone_head_email">
            Zone Head Email
          </FormFieldLabel>
          <Input
            id="company-zone_head_email"
            type="email"
            placeholder="zonehead@company.com"
            value={values.zone_head_email}
            onChange={(e) => updateField("zone_head_email", e.target.value)}
            leftIcon={<Mail className="h-4 w-4 text-[var(--text-muted)]" />}
            error={errors.zone_head_email}
            className="h-11"
          />
          <FormFieldError message={errors.zone_head_email} />
        </div>

        <div>
          <FormFieldLabel>Status</FormFieldLabel>
          <Select
            value={values.status}
            onValueChange={(val) => updateField("status", val as CompanyStatus)}
          >
            <SelectTrigger
              id="company-status"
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
    </FormSectionCard>
  );
}

export function CompanyAddressLocationSections({
  values,
  errors,
  stateOptions,
  updateField,
  handleDigits,
  renderRightColumn,
}: CompanySectionProps & {
  renderRightColumn?: React.ReactNode;
}) {
  return (
    <>
      <FormSectionCard
        title="Address Information"
        description="Regional office address details and assigned Zone Head contact."
        icon={MapPin}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 sm:gap-4 2xl:gap-5">
          <div>
            <FormFieldLabel htmlFor="company-address_line1">
              Address Line 1
            </FormFieldLabel>
            <textarea
              id="company-address_line1"
              rows={3}
              placeholder="Tower, Floor, Corporate Park"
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
            <FormFieldLabel htmlFor="company-address_line2">
              Address Line 2
            </FormFieldLabel>
            <textarea
              id="company-address_line2"
              rows={3}
              placeholder="Street, Landmark, Area"
              value={values.address_line2}
              onChange={(e) => updateField("address_line2", e.target.value)}
              className={cn(
                "w-full rounded-lg border bg-[var(--surface)] px-3 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] !outline-none focus:border-[var(--teal)] focus:ring-2 focus:ring-[var(--teal)]/20",
                errors.address_line2
                  ? "border-[var(--error)]"
                  : "border-[var(--input-border)]"
              )}
            />
            <FormFieldError message={errors.address_line2} />
          </div>

          <div>
            <FormFieldLabel htmlFor="company-zone_head">
              Zone Head Name
            </FormFieldLabel>
            <Input
              id="company-zone_head"
              type="text"
              placeholder="e.g. AMIT SHARMA"
              value={values.zone_head}
              onChange={(e) => updateField("zone_head", e.target.value)}
              leftIcon={
                <UserCheck className="h-4 w-4 text-[var(--text-muted)]" />
              }
              error={errors.zone_head}
              className="h-11"
            />
            <FormFieldError message={errors.zone_head} />
          </div>

          <div>
            <FormFieldLabel htmlFor="company-zone_head_mobile">
              Zone Head Number
            </FormFieldLabel>
            <MobileNumberInput
              id="company-zone_head_mobile"
              maxLength={10}
              placeholder="10-digit mobile number"
              value={values.zone_head_mobile}
              onChange={(e) =>
                handleDigits("zone_head_mobile", e.target.value, 10)
              }
              error={errors.zone_head_mobile}
              className="h-11"
            />
            <FormFieldError message={errors.zone_head_mobile} />
          </div>
        </div>
      </FormSectionCard>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 items-stretch">
        <FormSectionCard
          title="Location"
          description="State, city, and 6-digit postal pincode."
          icon={Navigation}
          className="h-full"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
            <div className="sm:col-span-2">
              <FormFieldLabel>State</FormFieldLabel>
              <Select
                value={values.state}
                onValueChange={(val) => updateField("state", val)}
              >
                <SelectTrigger
                  id="company-state"
                  className={cn(errors.state && "border-[var(--error)]")}
                >
                  <SelectValue placeholder="Select state..." />
                </SelectTrigger>
                <SelectContent searchable searchPlaceholder="Search state...">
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
              <FormFieldLabel htmlFor="company-city">City</FormFieldLabel>
              <Input
                id="company-city"
                type="text"
                placeholder="e.g. Ahmedabad"
                value={values.city}
                onChange={(e) => updateField("city", e.target.value)}
                error={errors.city}
                className="h-11"
              />
              <FormFieldError message={errors.city} />
            </div>

            <div>
              <FormFieldLabel htmlFor="company-pincode">Pincode</FormFieldLabel>
              <Input
                id="company-pincode"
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
          </div>
        </FormSectionCard>

        {renderRightColumn}
      </div>
    </>
  );
}
