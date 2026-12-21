"use client";

import React, { useEffect, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MobileNumberInput } from "@/components/ui/mobile-number-input";
import { Checkbox } from "@/components/ui/checkbox";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import {
  FormFieldError,
  FormFieldLabel,
} from "@/components/ui/form-primitives";
import {
  processPincodeResponse,
  resolveBajajZone,
} from "@/components/policy/bajaj/bajaj-proposal.utils";
import {
  validateBajajStep2,
  type FieldErrors,
} from "@/components/policy/bajaj/bajaj-proposal.validation";
import { useDebounce } from "@/hooks/use-debounce";
import { useBajajPincode } from "@/queries/quotation/quick-quotation.queries";
import {
  getBajajStep2AutoFillValues,
  useRegisterAutoFill,
} from "@/helpers/auto-fill.helper";
import type {
  BajajStep1Values,
  BajajStep2Values,
} from "@/types/bajaj-proposal";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Home,
  Loader2,
  MapPin,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";

interface BajajStep2AddressDetailProps {
  step1: BajajStep1Values;
  values: BajajStep2Values;
  onChange: (next: BajajStep2Values) => void;
  onBack: () => void;
  onSaveAndNext: (values: BajajStep2Values) => Promise<void>;
  isSaving: boolean;
}

export function BajajStep2AddressDetail({
  step1,
  values,
  onChange,
  onBack,
  onSaveAndNext,
  isSaving,
}: BajajStep2AddressDetailProps) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const valuesRef = useRef(values);
  valuesRef.current = values;

  const debouncedHomePin = useDebounce(values.home_pincode, 500);
  const debouncedWorkPin = useDebounce(
    values.same_as_home ? "" : values.work_pincode,
    500
  );

  const lastAppliedRef = useRef<{ home: string; work: string }>({
    home:
      values.home_pincode.length === 6 && values.home_city && values.home_state
        ? values.home_pincode
        : "",
    work:
      values.work_pincode.length === 6 && values.work_city && values.work_state
        ? values.work_pincode
        : "",
  });

  const homePincodeQuery = useBajajPincode(debouncedHomePin);
  const workPincodeQuery = useBajajPincode(debouncedWorkPin);

  useRegisterAutoFill({
    id: "bajaj-policy-step-2",
    label: "Bajaj Step 2 Address",
    onFill: () => {
      const next = getBajajStep2AutoFillValues(valuesRef.current);
      lastAppliedRef.current = {
        home: next.home_pincode,
        work: next.work_pincode,
      };
      onChange(next);
      setErrors({});
      toast.success("Bajaj Step 2 address details auto-filled.");
    },
  });

  const clearError = (key: string) => {
    setErrors((prev) => {
      if (!prev[key]) return prev;
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  };

  useEffect(() => {
    const pin = debouncedHomePin;
    if (pin.length !== 6) return;
    if (lastAppliedRef.current.home === pin) return;

    if (homePincodeQuery.isError) {
      lastAppliedRef.current.home = pin;
      setErrors((prev) => ({
        ...prev,
        home_pincode: "Unable to lookup home pincode.",
      }));
      return;
    }

    if (!homePincodeQuery.data) return;

    const parsed = processPincodeResponse(homePincodeQuery.data);
    lastAppliedRef.current.home = pin;

    if (!parsed || (!parsed.city && !parsed.state)) {
      setErrors((prev) => ({
        ...prev,
        home_pincode: "Invalid or unsupported home pincode.",
      }));
      return;
    }

    const city = parsed.city.trim().toUpperCase();
    const state = parsed.state.trim().toUpperCase();
    const zone = resolveBajajZone(state, city);
    const latest = valuesRef.current;

    onChange({
      ...latest,
      home_pincode: pin,
      home_city: city,
      home_state: state,
      zone: zone.zoneCode,
      zone_label: zone.zoneLabel,
      ...(latest.same_as_home
        ? {
            work_pincode: pin,
            work_city: city,
            work_state: state,
          }
        : {}),
    });

    setErrors((prev) => {
      const copy = { ...prev };
      delete copy.home_pincode;
      delete copy.home_city;
      delete copy.home_state;
      if (latest.same_as_home) {
        delete copy.work_pincode;
        delete copy.work_city;
        delete copy.work_state;
      }
      return copy;
    });
  }, [debouncedHomePin, homePincodeQuery.data, homePincodeQuery.isError, onChange]);

  useEffect(() => {
    if (values.same_as_home) return;
    const pin = debouncedWorkPin;
    if (pin.length !== 6) return;
    if (lastAppliedRef.current.work === pin) return;

    if (workPincodeQuery.isError) {
      lastAppliedRef.current.work = pin;
      setErrors((prev) => ({
        ...prev,
        work_pincode: "Unable to lookup work pincode.",
      }));
      return;
    }

    if (!workPincodeQuery.data) return;

    const parsed = processPincodeResponse(workPincodeQuery.data);
    lastAppliedRef.current.work = pin;

    if (!parsed || (!parsed.city && !parsed.state)) {
      setErrors((prev) => ({
        ...prev,
        work_pincode: "Invalid or unsupported work pincode.",
      }));
      return;
    }

    const latest = valuesRef.current;
    onChange({
      ...latest,
      work_pincode: pin,
      work_city: parsed.city.trim().toUpperCase(),
      work_state: parsed.state.trim().toUpperCase(),
    });

    setErrors((prev) => {
      const copy = { ...prev };
      delete copy.work_pincode;
      delete copy.work_city;
      delete copy.work_state;
      return copy;
    });
  }, [
    values.same_as_home,
    debouncedWorkPin,
    workPincodeQuery.data,
    workPincodeQuery.isError,
    onChange,
  ]);

  const handleUpperInputChange = (
    field:
      | "home_flat_no"
      | "home_area"
      | "home_landmark"
      | "work_flat_no"
      | "work_area"
      | "work_landmark",
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const start = e.target.selectionStart;
    const end = e.target.selectionEnd;
    const upper = e.target.value.toUpperCase();
    const el = e.target;

    const next: BajajStep2Values = {
      ...values,
      [field]: upper,
      ...(values.same_as_home && field.startsWith("home_")
        ? { [`work_${field.slice(5)}`]: upper }
        : {}),
    };
    onChange(next);
    clearError(field);
    if (values.same_as_home && field.startsWith("home_")) {
      clearError(`work_${field.slice(5)}`);
    }

    requestAnimationFrame(() => {
      if (start !== null && end !== null && document.activeElement === el) {
        el.setSelectionRange(start, end);
      }
    });
  };

  const handlePincodeInput = (target: "home" | "work", raw: string) => {
    const clean = raw.replace(/\D/g, "").slice(0, 6);
    if (clean.length < 6) {
      lastAppliedRef.current[target] = "";
    }
    if (target === "home") {
      onChange({
        ...values,
        home_pincode: clean,
        ...(clean.length < 6 ? { home_city: "", home_state: "" } : {}),
        ...(values.same_as_home
          ? {
              work_pincode: clean,
              ...(clean.length < 6 ? { work_city: "", work_state: "" } : {}),
            }
          : {}),
      });
      clearError("home_pincode");
    } else {
      onChange({
        ...values,
        work_pincode: clean,
        ...(clean.length < 6 ? { work_city: "", work_state: "" } : {}),
      });
      clearError("work_pincode");
    }
  };

  const handleSameAsHome = (checked: boolean) => {
    onChange({
      ...values,
      same_as_home: checked,
      ...(checked
        ? {
            work_flat_no: values.home_flat_no,
            work_area: values.home_area,
            work_landmark: values.home_landmark,
            work_pincode: values.home_pincode,
            work_city: values.home_city,
            work_state: values.home_state,
          }
        : {}),
    });
    if (checked) {
      setErrors((prev) => {
        const copy = { ...prev };
        Object.keys(copy).forEach((k) => {
          if (k.startsWith("work_")) delete copy[k];
        });
        return copy;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const synced: BajajStep2Values = values.same_as_home
      ? {
          ...values,
          work_flat_no: values.home_flat_no,
          work_area: values.home_area,
          work_landmark: values.home_landmark,
          work_pincode: values.home_pincode,
          work_city: values.home_city,
          work_state: values.home_state,
        }
      : values;

    const validationErrors = validateBajajStep2(synced);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      toast.error("Please fix the highlighted address fields.");
      return;
    }

    await onSaveAndNext(synced);
    setErrors({});
  };

  const proposerName =
    [step1.first_name, step1.middle_name, step1.last_name]
      .filter(Boolean)
      .join(" ") || "Proposer";

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 sm:space-y-5">
      {/* Executive Proposer Summary Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#BFDBFE] bg-gradient-to-r from-[#EAF3FA] to-white px-4 py-3 dark:border-sky-800/60 dark:from-sky-950/35 dark:to-[var(--surface)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0277BD] text-white shadow-2xs">
            <UserCheck className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-[var(--text-primary)] truncate">
              {proposerName}
            </p>
            <p className="text-[11px] text-[var(--text-secondary)] truncate">
              +91 {step1.mobile || "—"} • {step1.company_email || "—"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <TagBadge tone="blue">{step1.plan_type || "FAMILY"}</TagBadge>
          <TagBadge tone="neutral">{step1.business_type || "NEW"}</TagBadge>
          {values.zone && (
            <TagBadge tone="teal">
              <MapPin className="mr-1 h-3 w-3" />
              Zone {values.zone}
            </TagBadge>
          )}
        </div>
      </div>

      {/* Home Address Card */}
      <Card className="border-[var(--border)] border-t-4 border-t-[#0277BD] bg-[var(--surface)] shadow-2xs">
        <CardHeader className="border-b border-[var(--border)] bg-gradient-to-r from-[#EAF3FA]/60 to-transparent px-4 py-3 sm:px-5 sm:py-3.5 2xl:px-6 2xl:py-4 flex flex-row items-center justify-between gap-2 dark:from-sky-950/25">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-[#0277BD] dark:text-sky-300">
            <span className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAF3FA] border border-[#BFDBFE] text-[#0277BD] dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-300">
              <Home className="h-4 w-4" />
            </span>
            Home Address
          </CardTitle>

          {values.zone && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#BFDBFE] bg-[#EAF3FA] px-2.5 py-0.5 text-[11px] font-bold text-[#0277BD] dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-300">
              Zone {values.zone}
            </span>
          )}
        </CardHeader>

        <CardContent className="p-3.5 sm:p-5 2xl:p-6 space-y-3.5 sm:space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
            <div>
              <FormFieldLabel required>Flat / House No.</FormFieldLabel>
              <Input
                value={values.home_flat_no}
                onChange={(e) => handleUpperInputChange("home_flat_no", e)}
                placeholder="FLAT / HOUSE NO."
                error={errors.home_flat_no}
              />
              <FormFieldError message={errors.home_flat_no} />
            </div>

            <div>
              <FormFieldLabel required>Area / Locality</FormFieldLabel>
              <Input
                value={values.home_area}
                onChange={(e) => handleUpperInputChange("home_area", e)}
                placeholder="AREA / LOCALITY"
                error={errors.home_area}
              />
              <FormFieldError message={errors.home_area} />
            </div>

            <div>
              <FormFieldLabel required>Landmark</FormFieldLabel>
              <Input
                value={values.home_landmark}
                onChange={(e) => handleUpperInputChange("home_landmark", e)}
                placeholder="NEARBY LANDMARK"
                error={errors.home_landmark}
              />
              <FormFieldError message={errors.home_landmark} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5 sm:gap-4">
            <div>
              <FormFieldLabel required>Pincode</FormFieldLabel>
              <Input
                inputMode="numeric"
                maxLength={6}
                value={values.home_pincode}
                onChange={(e) => handlePincodeInput("home", e.target.value)}
                placeholder="6-digit pincode"
                error={errors.home_pincode}
                rightIcon={
                  homePincodeQuery.isFetching ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[#0277BD]" />
                  ) : null
                }
              />
              <FormFieldError message={errors.home_pincode} />
            </div>

            <div>
              <FormFieldLabel required>City</FormFieldLabel>
              <Input
                value={values.home_city}
                readOnly
                disabled
                placeholder="AUTO-FILLED CITY"
                className="bg-[var(--background)] font-semibold"
                error={errors.home_city}
              />
              <FormFieldError message={errors.home_city} />
            </div>

            <div>
              <FormFieldLabel required>State</FormFieldLabel>
              <Input
                value={values.home_state}
                readOnly
                disabled
                placeholder="AUTO-FILLED STATE"
                className="bg-[var(--background)] font-semibold"
                error={errors.home_state}
              />
              <FormFieldError message={errors.home_state} />
            </div>

            <div>
              <FormFieldLabel required={false}>Pricing Zone</FormFieldLabel>
              <Input
                value={values.zone ? `Zone ${values.zone}` : "—"}
                readOnly
                disabled
                className="bg-[var(--background)] font-bold text-[#0277BD] dark:text-sky-300"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Work Address Card */}
      <Card className="border-[var(--border)] border-t-4 border-t-[#0277BD] bg-[var(--surface)] shadow-2xs">
        <CardHeader className="border-b border-[var(--border)] bg-gradient-to-r from-[#EAF3FA]/60 to-transparent px-4 py-3 sm:px-5 sm:py-3.5 2xl:px-6 2xl:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 dark:from-sky-950/25">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-[#0277BD] dark:text-sky-300">
            <span className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg bg-[#EAF3FA] border border-[#BFDBFE] text-[#0277BD] dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-300">
              <Briefcase className="h-4 w-4" />
            </span>
            Work / Office Address
          </CardTitle>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)] cursor-pointer select-none">
            <Checkbox
              checked={values.same_as_home}
              onCheckedChange={(c) => handleSameAsHome(Boolean(c))}
            />
            <span>Same as Home Address</span>
          </label>
        </CardHeader>

        <CardContent className="p-3.5 sm:p-5 2xl:p-6 space-y-3.5 sm:space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
            <div>
              <FormFieldLabel required={false}>Flat / Office No.</FormFieldLabel>
              <Input
                disabled={values.same_as_home}
                value={values.work_flat_no}
                onChange={(e) => handleUpperInputChange("work_flat_no", e)}
                placeholder="OFFICE / FLAT NO."
              />
            </div>

            <div>
              <FormFieldLabel required>Work Area</FormFieldLabel>
              <Input
                disabled={values.same_as_home}
                value={values.work_area}
                onChange={(e) => handleUpperInputChange("work_area", e)}
                placeholder="WORK AREA"
                error={errors.work_area}
              />
              <FormFieldError message={errors.work_area} />
            </div>

            <div>
              <FormFieldLabel required={false}>Work Landmark</FormFieldLabel>
              <Input
                disabled={values.same_as_home}
                value={values.work_landmark}
                onChange={(e) => handleUpperInputChange("work_landmark", e)}
                placeholder="LANDMARK (OPTIONAL)"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4">
            <div>
              <FormFieldLabel required>Work Pincode</FormFieldLabel>
              <Input
                disabled={values.same_as_home}
                inputMode="numeric"
                maxLength={6}
                value={values.work_pincode}
                onChange={(e) => handlePincodeInput("work", e.target.value)}
                placeholder="6-digit pincode"
                error={errors.work_pincode}
                rightIcon={
                  !values.same_as_home && workPincodeQuery.isFetching ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[#0277BD]" />
                  ) : null
                }
              />
              <FormFieldError message={errors.work_pincode} />
            </div>

            <div>
              <FormFieldLabel required>Work City</FormFieldLabel>
              <Input
                value={values.work_city}
                readOnly
                disabled
                placeholder="AUTO-FILLED CITY"
                className="bg-[var(--background)] font-semibold"
                error={errors.work_city}
              />
              <FormFieldError message={errors.work_city} />
            </div>

            <div>
              <FormFieldLabel required>Work State</FormFieldLabel>
              <Input
                value={values.work_state}
                readOnly
                disabled
                placeholder="AUTO-FILLED STATE"
                className="bg-[var(--background)] font-semibold"
                error={errors.work_state}
              />
              <FormFieldError message={errors.work_state} />
            </div>
          </div>

          {/* Reference Details (Optional) */}
          <div className="pt-3 border-t border-[var(--border-light)] space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Reference Details (Optional)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
              <div>
                <FormFieldLabel required={false}>Reference Name</FormFieldLabel>
                <Input
                  value={values.reference_name}
                  onChange={(e) => {
                    const cleaned = e.target.value
                      .replace(/[^a-zA-Z\s]/g, "")
                      .toUpperCase();
                    onChange({ ...values, reference_name: cleaned });
                    clearError("reference_name");
                  }}
                  placeholder="REFERENCE NAME"
                  error={errors.reference_name}
                />
                <FormFieldError message={errors.reference_name} />
              </div>

              <div>
                <FormFieldLabel required={false}>
                  Reference Mobile Number
                </FormFieldLabel>
                <MobileNumberInput
                  maxLength={10}
                  value={values.reference_mobile_number}
                  onChange={(e) => {
                    onChange({
                      ...values,
                      reference_mobile_number: e.target.value
                        .replace(/\D/g, "")
                        .slice(0, 10),
                    });
                    clearError("reference_mobile_number");
                  }}
                  placeholder="10-digit mobile"
                  error={errors.reference_mobile_number}
                />
                <FormFieldError message={errors.reference_mobile_number} />
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2.5 pt-3 border-t border-[var(--border)]">
            <Button
              type="button"
              variant="outline"
              onClick={onBack}
              className="w-full sm:w-auto gap-1.5"
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>

            <Button
              type="submit"
              disabled={isSaving}
              className="w-full sm:w-auto gap-2 bg-gradient-to-r from-[#0277BD] to-[#01579B] text-white hover:from-[#0266A4] hover:to-[#014C86] shadow-xs"
            >
              Save &amp; Continue to Plan
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
