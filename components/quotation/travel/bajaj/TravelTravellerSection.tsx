"use client";

import React, { useState } from "react";
import { Input } from "@/components/ui/input";
import { DobInput } from "@/components/ui/dob-input";
import { MobileNumberInput } from "@/components/ui/mobile-number-input";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { AppSelect } from "@/components/ui/app-select";
import { FormFieldLabel, FormSectionCard } from "@/components/ui/form-primitives";
import { FieldInfoTooltip } from "@/components/ui/field-info-tooltip";
import {
  ErrMsg,
  TRAVEL_ERROR_BORDER_CLASS,
} from "@/components/quotation/travel/bajaj/TravelErrMsg";
import {
  TRAVEL_GENDER_OPTIONS,
  TRAVEL_TITLE_OPTIONS,
  TRAVEL_TOOLTIPS,
  TRAVEL_TRAVELLER_RELATION_OPTIONS,
} from "@/components/quotation/travel/bajaj/travelConstants";
import {
  calculateAgeInYears,
  type TravelPlanLimits,
} from "@/components/quotation/travel/bajaj/travelValidation";
import { cn } from "@/lib/utils";
import type { TravelTravellerData } from "@/types/travel-quotation";
import {
  AlertCircle,
  Crown,
  Plus,
  Trash2,
  User,
  Users,
} from "lucide-react";

interface TravelTravellerSectionProps {
  policyType: string;
  travellers: TravelTravellerData[];
  errors?: Record<string, Record<string, string>>;
  countError?: string;
  planLimits?: TravelPlanLimits;
  onUpdate: (index: number, field: keyof TravelTravellerData, value: any) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
}

/**
 * Traveller details section supporting Individual and Family Floater traveller cards,
 * Head of Family selection, inline error borders/messages, and deletion confirmation.
 */
export function TravelTravellerSection({
  policyType,
  travellers,
  errors,
  countError,
  planLimits,
  onUpdate,
  onAdd,
  onRemove,
}: TravelTravellerSectionProps) {
  const [confirmRemoveIdx, setConfirmRemoveIdx] = useState<number | null>(null);
  const isFamilyFloater = policyType === "FAMILY_FLOATER";

  return (
    <FormSectionCard
      title="3. Traveller Details"
      description={
        isFamilyFloater
          ? "Add at least 2 family travellers with valid passport details and select exactly one Head of Family."
          : "Enter insured traveller details matching their passport."
      }
      icon={Users}
      brandTone="blue"
    >
      <div className="space-y-4">
        {/* Top Action & Count Banner */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
            <span className="rounded-full border border-[#BFDBFE] bg-[#EAF3FA] px-2.5 py-0.5 font-semibold text-[#205F99] dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300">
              {travellers.length}{" "}
              {travellers.length === 1 ? "Traveller" : "Travellers"}
            </span>
            {planLimits?.minAge !== undefined &&
              planLimits?.maxAge !== undefined && (
                <span>
                  Allowed age: {planLimits.minAge}–{planLimits.maxAge} yrs
                </span>
              )}
          </div>

          {isFamilyFloater && (
            <Button
              type="button"
              variant="blue"
              size="sm"
              onClick={onAdd}
              className="gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Traveller
            </Button>
          )}
        </div>

        {/* Count / Head of Family Alert Banner */}
        {countError && (
          <div
            role="alert"
            className="flex items-center gap-2.5 rounded-xl border border-red-500 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700 dark:border-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{countError}</span>
          </div>
        )}

        {/* Traveller Cards */}
        <div className="space-y-3.5">
          {travellers.map((t, idx) => {
            const key = t.id || String(idx);
            const tErrors = errors?.[key] || {};
            const age = t.dateOfBirth
              ? calculateAgeInYears(t.dateOfBirth)
              : null;

            return (
              <div
                key={key}
                className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-2xs"
              >
                {/* Card Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-light)] bg-[var(--surface-muted)]/40 px-3.5 sm:px-4 py-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#205F99] text-xs font-bold text-white">
                      <User className="h-3.5 w-3.5" />
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                      <span className="text-xs font-bold uppercase tracking-wide text-[var(--text-primary)] truncate">
                        {t.firstName?.trim()
                          ? `${t.title ? `${t.title} ` : ""}${t.firstName} ${t.lastName}`.trim()
                          : `Traveller #${idx + 1}`}
                      </span>
                      {t.relation && (
                        <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[10px] font-semibold text-[#205F99] dark:text-sky-300">
                          {t.relation}
                        </span>
                      )}
                      {age !== null && (
                        <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
                          {age} yrs
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onUpdate(idx, "isHead", true)}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer",
                          t.isHead
                            ? "border-[#205F99] bg-[#205F99] text-white"
                            : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:border-[#205F99] hover:text-[#205F99]"
                        )}
                      >
                        <Crown className="h-3 w-3" />
                        <span>{t.isHead ? "Head of Family" : "Set as Head"}</span>
                      </button>
                      <FieldInfoTooltip
                        title="Head of Family"
                        content={TRAVEL_TOOLTIPS.headOfFamily}
                        brandTone="blue"
                      />
                    </div>

                    {travellers.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setConfirmRemoveIdx(idx)}
                        className="h-7 gap-1 px-2 text-xs text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-rose-400 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </Button>
                    )}
                  </div>
                </div>

                {/* Traveller Form Fields */}
                <div className="p-3.5 sm:p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                  {/* Title */}
                  <div>
                    <FormFieldLabel
                      htmlFor={`traveller-${key}-title`}
                      required
                      tooltip={TRAVEL_TOOLTIPS.title}
                      brandTone="blue"
                    >
                      Title
                    </FormFieldLabel>
                    <AppSelect
                      id={`traveller-${key}-title`}
                      options={TRAVEL_TITLE_OPTIONS}
                      value={t.title}
                      onChange={(val) => onUpdate(idx, "title", val)}
                      placeholder="Select title"
                      searchable={false}
                      error={Boolean(tErrors.title)}
                      className={cn(tErrors.title && TRAVEL_ERROR_BORDER_CLASS)}
                    />
                    <ErrMsg msg={tErrors.title} />
                  </div>

                  {/* First Name */}
                  <div>
                    <FormFieldLabel
                      htmlFor={`traveller-${key}-firstName`}
                      required
                      tooltip={TRAVEL_TOOLTIPS.firstName}
                      brandTone="blue"
                    >
                      First Name
                    </FormFieldLabel>
                    <Input
                      id={`traveller-${key}-firstName`}
                      type="text"
                      value={t.firstName}
                      placeholder="FIRST NAME"
                      onChange={(e) =>
                        onUpdate(idx, "firstName", e.target.value)
                      }
                      className={cn(
                        "h-11 rounded-lg uppercase",
                        tErrors.firstName && TRAVEL_ERROR_BORDER_CLASS
                      )}
                    />
                    <ErrMsg msg={tErrors.firstName} />
                  </div>

                  {/* Middle Name */}
                  <div>
                    <FormFieldLabel
                      htmlFor={`traveller-${key}-middleName`}
                      required={false}
                      tooltip={TRAVEL_TOOLTIPS.middleName}
                      brandTone="blue"
                    >
                      Middle Name
                    </FormFieldLabel>
                    <Input
                      id={`traveller-${key}-middleName`}
                      type="text"
                      value={t.middleName}
                      placeholder="MIDDLE NAME (OPTIONAL)"
                      onChange={(e) =>
                        onUpdate(idx, "middleName", e.target.value)
                      }
                      className={cn(
                        "h-11 rounded-lg uppercase",
                        tErrors.middleName && TRAVEL_ERROR_BORDER_CLASS
                      )}
                    />
                    <ErrMsg msg={tErrors.middleName} />
                  </div>

                  {/* Last Name */}
                  <div>
                    <FormFieldLabel
                      htmlFor={`traveller-${key}-lastName`}
                      required
                      tooltip={TRAVEL_TOOLTIPS.lastName}
                      brandTone="blue"
                    >
                      Last Name
                    </FormFieldLabel>
                    <Input
                      id={`traveller-${key}-lastName`}
                      type="text"
                      value={t.lastName}
                      placeholder="LAST NAME"
                      onChange={(e) =>
                        onUpdate(idx, "lastName", e.target.value)
                      }
                      className={cn(
                        "h-11 rounded-lg uppercase",
                        tErrors.lastName && TRAVEL_ERROR_BORDER_CLASS
                      )}
                    />
                    <ErrMsg msg={tErrors.lastName} />
                  </div>

                  {/* Relation */}
                  <div>
                    <FormFieldLabel
                      htmlFor={`traveller-${key}-relation`}
                      required
                      tooltip={TRAVEL_TOOLTIPS.relation}
                      brandTone="blue"
                    >
                      Relation
                    </FormFieldLabel>
                    <AppSelect
                      id={`traveller-${key}-relation`}
                      options={TRAVEL_TRAVELLER_RELATION_OPTIONS}
                      value={t.relation}
                      onChange={(val) => onUpdate(idx, "relation", val)}
                      placeholder="Select relation"
                      searchable={false}
                      error={Boolean(tErrors.relation)}
                      className={cn(
                        tErrors.relation && TRAVEL_ERROR_BORDER_CLASS
                      )}
                    />
                    <ErrMsg msg={tErrors.relation} />
                  </div>

                  {/* Gender */}
                  <div>
                    <FormFieldLabel
                      htmlFor={`traveller-${key}-gender`}
                      required
                      tooltip={TRAVEL_TOOLTIPS.gender}
                      brandTone="blue"
                    >
                      Gender
                    </FormFieldLabel>
                    <AppSelect
                      id={`traveller-${key}-gender`}
                      options={TRAVEL_GENDER_OPTIONS}
                      value={t.gender}
                      onChange={(val) => onUpdate(idx, "gender", val)}
                      placeholder="Select gender"
                      searchable={false}
                      error={Boolean(tErrors.gender)}
                      className={cn(tErrors.gender && TRAVEL_ERROR_BORDER_CLASS)}
                    />
                    <ErrMsg msg={tErrors.gender} />
                  </div>

                  {/* Date of Birth */}
                  <div>
                    <FormFieldLabel
                      htmlFor={`traveller-${key}-dob`}
                      required
                      tooltip={TRAVEL_TOOLTIPS.dateOfBirth}
                      brandTone="blue"
                    >
                      Date of Birth
                    </FormFieldLabel>
                    <DobInput
                      id={`traveller-${key}-dob`}
                      value={t.dateOfBirth}
                      onChange={(val) => onUpdate(idx, "dateOfBirth", val)}
                      placeholder="DD-MM-YYYY"
                      error={Boolean(tErrors.dateOfBirth)}
                      className={cn(
                        tErrors.dateOfBirth && TRAVEL_ERROR_BORDER_CLASS
                      )}
                    />
                    <ErrMsg msg={tErrors.dateOfBirth} />
                  </div>

                  {/* Passport Number */}
                  <div>
                    <FormFieldLabel
                      htmlFor={`traveller-${key}-passport`}
                      required
                      tooltip={TRAVEL_TOOLTIPS.passportNumber}
                      brandTone="blue"
                    >
                      Passport Number
                    </FormFieldLabel>
                    <Input
                      id={`traveller-${key}-passport`}
                      type="text"
                      maxLength={8}
                      value={t.passportNumber}
                      placeholder="e.g. P1234567"
                      onChange={(e) =>
                        onUpdate(idx, "passportNumber", e.target.value)
                      }
                      className={cn(
                        "h-11 rounded-lg font-mono uppercase tracking-wider",
                        tErrors.passportNumber && TRAVEL_ERROR_BORDER_CLASS
                      )}
                    />
                    <ErrMsg msg={tErrors.passportNumber} />
                  </div>

                  {/* Mobile (Optional) */}
                  <div>
                    <FormFieldLabel
                      htmlFor={`traveller-${key}-mobile`}
                      required={false}
                      tooltip={TRAVEL_TOOLTIPS.travellerMobile}
                      brandTone="blue"
                    >
                      Contact Mobile
                    </FormFieldLabel>
                    <MobileNumberInput
                      id={`traveller-${key}-mobile`}
                      value={t.mobile}
                      placeholder="10-digit mobile (optional)"
                      onChange={(e) =>
                        onUpdate(
                          idx,
                          "mobile",
                          e.target.value.replace(/\D/g, "").slice(0, 10)
                        )
                      }
                      error={tErrors.mobile}
                      className={cn(
                        "h-11 rounded-lg tabular-nums",
                        tErrors.mobile && TRAVEL_ERROR_BORDER_CLASS
                      )}
                    />
                    <ErrMsg msg={tErrors.mobile} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <ConfirmDialog
        open={confirmRemoveIdx !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmRemoveIdx(null);
        }}
        title="Remove Traveller"
        description={
          confirmRemoveIdx !== null
            ? `Are you sure you want to remove Traveller #${confirmRemoveIdx + 1} from this travel quotation?`
            : ""
        }
        confirmText="Yes, Remove"
        cancelText="No, Keep"
        variant="danger"
        brandTheme="bajaj"
        onConfirm={() => {
          if (confirmRemoveIdx !== null) {
            onRemove(confirmRemoveIdx);
          }
          setConfirmRemoveIdx(null);
        }}
      />
    </FormSectionCard>
  );
}
