"use client";

import React from "react";
import { Input } from "@/components/ui/input";
import { DobInput } from "@/components/ui/dob-input";
import { MobileNumberInput } from "@/components/ui/mobile-number-input";
import { Button } from "@/components/ui/button";
import { AppSelect } from "@/components/ui/app-select";
import { FormFieldLabel, FormSectionCard } from "@/components/ui/form-primitives";
import {
  ErrMsg,
  TRAVEL_ERROR_BORDER_CLASS,
} from "@/components/quotation/travel/bajaj/TravelErrMsg";
import {
  TRAVEL_GENDER_OPTIONS,
  TRAVEL_PROPOSER_RELATION_OPTIONS,
  TRAVEL_PROPOSER_TYPE_OPTIONS,
  TRAVEL_TITLE_OPTIONS,
  TRAVEL_TOOLTIPS,
} from "@/components/quotation/travel/bajaj/travelConstants";
import { cn } from "@/lib/utils";
import type { TravelProposerData } from "@/types/travel-quotation";
import { Copy, Loader2, MapPin, UserCheck } from "lucide-react";

interface TravelProposerSectionProps {
  proposer: TravelProposerData;
  errors?: Record<string, string>;
  isLoadingPincode?: boolean;
  onChange: (field: keyof TravelProposerData, value: any) => void;
  onCopyFromPrimary: () => void;
}

/**
 * Proposer / payer details section with primary traveller copy shortcut,
 * pincode auto-lookup indicator, inline errors, and tooltips.
 */
export function TravelProposerSection({
  proposer,
  errors = {},
  isLoadingPincode = false,
  onChange,
  onCopyFromPrimary,
}: TravelProposerSectionProps) {
  return (
    <FormSectionCard
      title="4. Proposer Details"
      description="Enter details of the policy proposer / payer. You can copy details directly from Traveller #1."
      icon={UserCheck}
      brandTone="blue"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/40 px-3.5 py-2.5">
          <p className="text-xs text-[var(--text-secondary)]">
            Proposer must be an adult (18+ years) with a valid Indian mobile number and pincode.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onCopyFromPrimary}
            className="gap-1.5 border-[#BFDBFE] text-[#205F99] hover:bg-[#EAF3FA] dark:border-sky-800 dark:text-sky-300"
          >
            <Copy className="h-3.5 w-3.5" />
            Copy from Traveller #1
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {/* Proposer Type */}
          <div>
            <FormFieldLabel
              htmlFor="proposer-type"
              required
              tooltip={TRAVEL_TOOLTIPS.proposerType}
              brandTone="blue"
            >
              Proposer Type
            </FormFieldLabel>
            <AppSelect
              id="proposer-type"
              options={TRAVEL_PROPOSER_TYPE_OPTIONS}
              value={proposer.proposerType}
              onChange={(val) => onChange("proposerType", val)}
              placeholder="Select proposer type"
              searchable={false}
              error={Boolean(errors.proposerType)}
              className={cn(errors.proposerType && TRAVEL_ERROR_BORDER_CLASS)}
            />
            <ErrMsg msg={errors.proposerType} />
          </div>

          {/* Title */}
          <div>
            <FormFieldLabel
              htmlFor="proposer-title"
              required
              tooltip={TRAVEL_TOOLTIPS.title}
              brandTone="blue"
            >
              Title
            </FormFieldLabel>
            <AppSelect
              id="proposer-title"
              options={TRAVEL_TITLE_OPTIONS}
              value={proposer.title}
              onChange={(val) => onChange("title", val)}
              placeholder="Select title"
              searchable={false}
              error={Boolean(errors.title)}
              className={cn(errors.title && TRAVEL_ERROR_BORDER_CLASS)}
            />
            <ErrMsg msg={errors.title} />
          </div>

          {/* First Name */}
          <div>
            <FormFieldLabel
              htmlFor="proposer-firstName"
              required
              tooltip={TRAVEL_TOOLTIPS.firstName}
              brandTone="blue"
            >
              First Name
            </FormFieldLabel>
            <Input
              id="proposer-firstName"
              type="text"
              value={proposer.firstName}
              placeholder="FIRST NAME"
              onChange={(e) => onChange("firstName", e.target.value)}
              className={cn(
                "h-11 rounded-lg uppercase",
                errors.firstName && TRAVEL_ERROR_BORDER_CLASS
              )}
            />
            <ErrMsg msg={errors.firstName} />
          </div>

          {/* Middle Name */}
          <div>
            <FormFieldLabel
              htmlFor="proposer-middleName"
              required={false}
              tooltip={TRAVEL_TOOLTIPS.middleName}
              brandTone="blue"
            >
              Middle Name
            </FormFieldLabel>
            <Input
              id="proposer-middleName"
              type="text"
              value={proposer.middleName}
              placeholder="MIDDLE NAME (OPTIONAL)"
              onChange={(e) => onChange("middleName", e.target.value)}
              className={cn(
                "h-11 rounded-lg uppercase",
                errors.middleName && TRAVEL_ERROR_BORDER_CLASS
              )}
            />
            <ErrMsg msg={errors.middleName} />
          </div>

          {/* Last Name */}
          <div>
            <FormFieldLabel
              htmlFor="proposer-lastName"
              required
              tooltip={TRAVEL_TOOLTIPS.lastName}
              brandTone="blue"
            >
              Last Name
            </FormFieldLabel>
            <Input
              id="proposer-lastName"
              type="text"
              value={proposer.lastName}
              placeholder="LAST NAME"
              onChange={(e) => onChange("lastName", e.target.value)}
              className={cn(
                "h-11 rounded-lg uppercase",
                errors.lastName && TRAVEL_ERROR_BORDER_CLASS
              )}
            />
            <ErrMsg msg={errors.lastName} />
          </div>

          {/* Date of Birth */}
          <div>
            <FormFieldLabel
              htmlFor="proposer-dob"
              required
              tooltip={TRAVEL_TOOLTIPS.proposerDob}
              brandTone="blue"
            >
              Date of Birth
            </FormFieldLabel>
            <DobInput
              id="proposer-dob"
              value={proposer.dateOfBirth}
              onChange={(val) => onChange("dateOfBirth", val)}
              placeholder="DD-MM-YYYY"
              error={Boolean(errors.dateOfBirth)}
              className={cn(errors.dateOfBirth && TRAVEL_ERROR_BORDER_CLASS)}
            />
            <ErrMsg msg={errors.dateOfBirth} />
          </div>

          {/* Gender */}
          <div>
            <FormFieldLabel
              htmlFor="proposer-gender"
              required
              tooltip={TRAVEL_TOOLTIPS.gender}
              brandTone="blue"
            >
              Gender
            </FormFieldLabel>
            <AppSelect
              id="proposer-gender"
              options={TRAVEL_GENDER_OPTIONS}
              value={proposer.gender}
              onChange={(val) => onChange("gender", val)}
              placeholder="Select gender"
              searchable={false}
              error={Boolean(errors.gender)}
              className={cn(errors.gender && TRAVEL_ERROR_BORDER_CLASS)}
            />
            <ErrMsg msg={errors.gender} />
          </div>

          {/* Relation with Insured */}
          <div>
            <FormFieldLabel
              htmlFor="proposer-relation"
              required
              tooltip={TRAVEL_TOOLTIPS.proposerRelation}
              brandTone="blue"
            >
              Relation with Insured
            </FormFieldLabel>
            <AppSelect
              id="proposer-relation"
              options={TRAVEL_PROPOSER_RELATION_OPTIONS}
              value={proposer.relation}
              onChange={(val) => onChange("relation", val)}
              placeholder="Select relation"
              searchable={false}
              error={Boolean(errors.relation)}
              className={cn(errors.relation && TRAVEL_ERROR_BORDER_CLASS)}
            />
            <ErrMsg msg={errors.relation} />
          </div>

          {/* Mobile */}
          <div>
            <FormFieldLabel
              htmlFor="proposer-mobile"
              required
              tooltip={TRAVEL_TOOLTIPS.proposerMobile}
              brandTone="blue"
            >
              Contact Mobile Number
            </FormFieldLabel>
            <MobileNumberInput
              id="proposer-mobile"
              value={proposer.mobile}
              placeholder="10-digit mobile number"
              onChange={(e) =>
                onChange(
                  "mobile",
                  e.target.value.replace(/\D/g, "").slice(0, 10)
                )
              }
              error={errors.mobile}
              className={cn(
                "h-11 rounded-lg tabular-nums",
                errors.mobile && TRAVEL_ERROR_BORDER_CLASS
              )}
            />
            <ErrMsg msg={errors.mobile} />
          </div>

          {/* Pincode */}
          <div>
            <FormFieldLabel
              htmlFor="proposer-pinCode"
              required
              tooltip={TRAVEL_TOOLTIPS.proposerPincode}
              brandTone="blue"
            >
              Pincode
            </FormFieldLabel>
            <Input
              id="proposer-pinCode"
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={proposer.pinCode}
              placeholder="6-digit pincode"
              rightIcon={
                isLoadingPincode ? (
                  <Loader2 className="h-4 w-4 animate-spin text-[#205F99]" />
                ) : undefined
              }
              onChange={(e) =>
                onChange(
                  "pinCode",
                  e.target.value.replace(/\D/g, "").slice(0, 6)
                )
              }
              className={cn(
                "h-11 rounded-lg tabular-nums",
                errors.pinCode && TRAVEL_ERROR_BORDER_CLASS
              )}
            />
            <ErrMsg msg={errors.pinCode} />
            {!errors.pinCode && (proposer.city || proposer.state) && (
              <p className="mt-1.5 flex items-center gap-1 text-[11px] font-medium text-[#16845B]">
                <MapPin className="h-3 w-3 shrink-0" />
                <span>
                  {[proposer.city, proposer.state].filter(Boolean).join(", ")}
                </span>
              </p>
            )}
          </div>
        </div>
      </div>
    </FormSectionCard>
  );
}
