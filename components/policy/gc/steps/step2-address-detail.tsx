"use client";

import React, { useEffect, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MobileNumberInput } from "@/components/ui/mobile-number-input";
import { Checkbox } from "@/components/ui/checkbox";
import {
  FormFieldError,
  FormFieldLabel,
} from "@/components/ui/form-primitives";
import { normalizeProposalInput } from "@/components/policy/gc/gc-proposal.utils";
import {
  validateGcStep2,
  type FieldErrors,
} from "@/components/policy/gc/gc-proposal.validation";
import { useBajajPincode } from "@/queries/quotation/quick-quotation.queries";
import { processPincodeWithSelection } from "@/utils/zone.utils";
import {
  getGcStep2AutoFillValues,
  useRegisterAutoFill,
} from "@/helpers/auto-fill.helper";
import type { GcAddressBlock, GcStep2AddressValues } from "@/types/gc-proposal";
import { ArrowLeft, ArrowRight, Briefcase, Home, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface Step2AddressDetailProps {
  values: GcStep2AddressValues;
  onChange: (next: GcStep2AddressValues) => void;
  onBack: () => void;
  onSaveAndNext: (values: GcStep2AddressValues) => Promise<void>;
  isSaving: boolean;
}

function extractCityAndState(pincodeData: unknown): {
  city: string;
  state: string;
} | null {
  if (!pincodeData) return null;
  const parsed = processPincodeWithSelection(pincodeData as any);
  if (parsed && (parsed.city || parsed.state)) {
    return {
      city: parsed.city.trim().toUpperCase(),
      state: parsed.state.trim().toUpperCase(),
    };
  }
  const d = (pincodeData as any)?.data ?? pincodeData ?? {};
  const city = String(d?.city || d?.district || "").trim().toUpperCase();
  const state = String(d?.state || d?.state_name || "").trim().toUpperCase();
  if (!city && !state) return null;
  return { city, state };
}

export function Step2AddressDetail({
  values,
  onChange,
  onBack,
  onSaveAndNext,
  isSaving,
}: Step2AddressDetailProps) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const valuesRef = useRef(values);
  valuesRef.current = values;

  const lastAppliedRef = useRef<{ home: string; work: string }>({
    home:
      values.home.pincode.length === 6 && values.home.city && values.home.state
        ? values.home.pincode
        : "",
    work:
      values.work.pincode.length === 6 && values.work.city && values.work.state
        ? values.work.pincode
        : "",
  });

  const homePincodeQuery = useBajajPincode(values.home.pincode);
  const workPincodeQuery = useBajajPincode(
    values.same_as_home ? "" : values.work.pincode
  );

  const lookingUpHomePin = homePincodeQuery.isFetching;
  const lookingUpWorkPin = !values.same_as_home && workPincodeQuery.isFetching;

  useRegisterAutoFill({
    id: "gc-policy-step-2",
    label: "GC Step 2 Address",
    onFill: () => {
      const next = getGcStep2AutoFillValues(valuesRef.current);
      lastAppliedRef.current = {
        home: next.home.pincode,
        work: next.work.pincode,
      };
      onChange(next);
      setErrors({});
      toast.success("GC Step 2 address details auto-filled.");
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
    const pin = values.home.pincode;
    if (pin.length !== 6) return;
    if (lastAppliedRef.current.home === pin) return;

    if (homePincodeQuery.isError) {
      lastAppliedRef.current.home = pin;
      setErrors((prev) => ({
        ...prev,
        "home.pincode": "Unable to lookup pincode",
      }));
      return;
    }

    if (!homePincodeQuery.data) return;

    const resolved = extractCityAndState(homePincodeQuery.data);
    lastAppliedRef.current.home = pin;

    if (!resolved) {
      setErrors((prev) => ({
        ...prev,
        "home.pincode": "Invalid or unsupported pincode",
      }));
      return;
    }

    const latest = valuesRef.current;
    const nextHome: GcAddressBlock = {
      ...latest.home,
      pincode: pin,
      city: resolved.city || latest.home.city,
      state: resolved.state || latest.home.state,
    };

    onChange({
      ...latest,
      home: nextHome,
      ...(latest.same_as_home ? { work: nextHome } : {}),
    });

    setErrors((prev) => {
      const copy = { ...prev };
      delete copy["home.pincode"];
      delete copy["home.city"];
      delete copy["home.state"];
      if (latest.same_as_home) {
        delete copy["work.pincode"];
        delete copy["work.city"];
        delete copy["work.state"];
      }
      return copy;
    });
  }, [
    values.home.pincode,
    homePincodeQuery.data,
    homePincodeQuery.isError,
    onChange,
  ]);

  useEffect(() => {
    if (values.same_as_home) return;
    const pin = values.work.pincode;
    if (pin.length !== 6) return;
    if (lastAppliedRef.current.work === pin) return;

    if (workPincodeQuery.isError) {
      lastAppliedRef.current.work = pin;
      setErrors((prev) => ({
        ...prev,
        "work.pincode": "Unable to lookup pincode",
      }));
      return;
    }

    if (!workPincodeQuery.data) return;

    const resolved = extractCityAndState(workPincodeQuery.data);
    lastAppliedRef.current.work = pin;

    if (!resolved) {
      setErrors((prev) => ({
        ...prev,
        "work.pincode": "Invalid or unsupported pincode",
      }));
      return;
    }

    const latest = valuesRef.current;
    onChange({
      ...latest,
      work: {
        ...latest.work,
        pincode: pin,
        city: resolved.city || latest.work.city,
        state: resolved.state || latest.work.state,
      },
    });

    setErrors((prev) => {
      const copy = { ...prev };
      delete copy["work.pincode"];
      delete copy["work.city"];
      delete copy["work.state"];
      return copy;
    });
  }, [
    values.same_as_home,
    values.work.pincode,
    workPincodeQuery.data,
    workPincodeQuery.isError,
    onChange,
  ]);

  const updateAddressField = (
    target: "home" | "work",
    field: keyof GcAddressBlock,
    rawVal: string,
    inputEl?: HTMLInputElement | null
  ) => {
    const selStart = inputEl?.selectionStart ?? null;
    const selEnd = inputEl?.selectionEnd ?? null;

    let val = rawVal;
    let pincodeCleared = false;
    if (field === "pincode") {
      val = rawVal.replace(/\D/g, "").slice(0, 6);
      if (val.length < 6) {
        lastAppliedRef.current[target] = "";
        pincodeCleared = true;
      } else if (lastAppliedRef.current[target] !== val) {
        lastAppliedRef.current[target] = "";
      }
    } else {
      val = normalizeProposalInput(field, rawVal);
      if (inputEl && selStart !== null && selEnd !== null && val !== rawVal) {
        requestAnimationFrame(() => {
          try {
            inputEl.setSelectionRange(selStart, selEnd);
          } catch {
            // Ignore selection errors on unmounted inputs
          }
        });
      }
    }

    const updatedBlock: GcAddressBlock = {
      ...values[target],
      [field]: val,
      ...(pincodeCleared ? { city: "", state: "" } : {}),
    };

    const nextState: GcStep2AddressValues = {
      ...values,
      [target]: updatedBlock,
      ...(target === "home" && values.same_as_home ? { work: updatedBlock } : {}),
    };

    onChange(nextState);
    clearError(`${target}.${field}`);
    if (target === "home" && values.same_as_home) {
      clearError(`work.${field}`);
    }
  };

  const handleSameAsHomeChange = (checked: boolean) => {
    onChange({
      ...values,
      same_as_home: checked,
      work: checked ? { ...values.home } : values.work,
    });
    if (checked) {
      setErrors((prev) => {
        const copy = { ...prev };
        Object.keys(copy).forEach((k) => {
          if (k.startsWith("work.")) delete copy[k];
        });
        return copy;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateGcStep2(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      toast.error("Please fix the highlighted address fields.");
      return;
    }
    await onSaveAndNext(values);
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 sm:space-y-5">
      {/* Home Address Card */}
      <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
        <CardHeader className="border-b border-[var(--border)] px-4 py-3 sm:px-5 sm:py-3.5 2xl:px-6 2xl:py-4">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-[var(--text-primary)]">
            <span className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg bg-[#FDF2F4] text-[#C83E4D] dark:bg-rose-950/40 dark:text-rose-300">
              <Home className="h-4 w-4" />
            </span>
            Home Address
          </CardTitle>
        </CardHeader>

        <CardContent className="p-3.5 sm:p-5 2xl:p-6 space-y-3.5 sm:space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
            <div>
              <FormFieldLabel required>Flat / House No. (Max 30)</FormFieldLabel>
              <Input
                maxLength={30}
                value={values.home.flat_house_no}
                onChange={(e) =>
                  updateAddressField("home", "flat_house_no", e.target.value)
                }
                placeholder="Flat / House No."
                error={errors["home.flat_house_no"]}
              />
              <FormFieldError message={errors["home.flat_house_no"]} />
            </div>

            <div>
              <FormFieldLabel required>Area (Max 30)</FormFieldLabel>
              <Input
                maxLength={30}
                value={values.home.area}
                onChange={(e) =>
                  updateAddressField("home", "area", e.target.value)
                }
                placeholder="Area / Locality"
                error={errors["home.area"]}
              />
              <FormFieldError message={errors["home.area"]} />
            </div>

            <div>
              <FormFieldLabel required>Nearby Landmark (Max 30)</FormFieldLabel>
              <Input
                maxLength={30}
                value={values.home.landmark}
                onChange={(e) =>
                  updateAddressField("home", "landmark", e.target.value)
                }
                placeholder="Nearby Landmark"
                error={errors["home.landmark"]}
              />
              <FormFieldError message={errors["home.landmark"]} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
            <div>
              <FormFieldLabel required>Pincode</FormFieldLabel>
              <Input
                inputMode="numeric"
                maxLength={6}
                value={values.home.pincode}
                onChange={(e) =>
                  updateAddressField("home", "pincode", e.target.value)
                }
                placeholder="6-digit pincode"
                error={errors["home.pincode"]}
                rightIcon={
                  lookingUpHomePin ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[var(--teal)]" />
                  ) : null
                }
              />
              <FormFieldError message={errors["home.pincode"]} />
            </div>

            <div>
              <FormFieldLabel required>State</FormFieldLabel>
              <Input
                value={values.home.state}
                onChange={(e) =>
                  updateAddressField("home", "state", e.target.value, e.target)
                }
                placeholder="STATE"
                error={errors["home.state"]}
              />
              <FormFieldError message={errors["home.state"]} />
            </div>

            <div>
              <FormFieldLabel required>City</FormFieldLabel>
              <Input
                value={values.home.city}
                onChange={(e) =>
                  updateAddressField("home", "city", e.target.value, e.target)
                }
                placeholder="CITY"
                error={errors["home.city"]}
              />
              <FormFieldError message={errors["home.city"]} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Work Address Card */}
      <Card className="border-[var(--border)] bg-[var(--surface)] shadow-2xs">
        <CardHeader className="border-b border-[var(--border)] px-4 py-3 sm:px-5 sm:py-3.5 2xl:px-6 2xl:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-[var(--text-primary)]">
            <span className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--section-blue)] text-[var(--primary)]">
              <Briefcase className="h-4 w-4" />
            </span>
            Work Address
          </CardTitle>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)] cursor-pointer select-none">
            <Checkbox
              checked={values.same_as_home}
              onCheckedChange={(checked) =>
                handleSameAsHomeChange(Boolean(checked))
              }
            />
            <span>Same as Home Address</span>
          </label>
        </CardHeader>

        <CardContent className="p-3.5 sm:p-5 2xl:p-6 space-y-4 sm:space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
            <div>
              <FormFieldLabel required={false}>
                Flat / House No. (Max 30)
              </FormFieldLabel>
              <Input
                maxLength={30}
                disabled={values.same_as_home}
                value={values.work.flat_house_no}
                onChange={(e) =>
                  updateAddressField("work", "flat_house_no", e.target.value)
                }
                placeholder="Office / Building No."
                error={errors["work.flat_house_no"]}
              />
              <FormFieldError message={errors["work.flat_house_no"]} />
            </div>

            <div>
              <FormFieldLabel required>Work Area (Max 30)</FormFieldLabel>
              <Input
                maxLength={30}
                disabled={values.same_as_home}
                value={values.work.area}
                onChange={(e) =>
                  updateAddressField("work", "area", e.target.value)
                }
                placeholder="Work Area / Locality"
                error={errors["work.area"]}
              />
              <FormFieldError message={errors["work.area"]} />
            </div>

            <div>
              <FormFieldLabel required={false}>
                Nearby Landmark (Max 30)
              </FormFieldLabel>
              <Input
                maxLength={30}
                disabled={values.same_as_home}
                value={values.work.landmark}
                onChange={(e) =>
                  updateAddressField("work", "landmark", e.target.value)
                }
                placeholder="Nearby Landmark"
                error={errors["work.landmark"]}
              />
              <FormFieldError message={errors["work.landmark"]} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
            <div>
              <FormFieldLabel required>Work Pincode</FormFieldLabel>
              <Input
                inputMode="numeric"
                maxLength={6}
                disabled={values.same_as_home}
                value={values.work.pincode}
                onChange={(e) =>
                  updateAddressField("work", "pincode", e.target.value)
                }
                placeholder="6-digit pincode"
                error={errors["work.pincode"]}
                rightIcon={
                  lookingUpWorkPin ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[var(--teal)]" />
                  ) : null
                }
              />
              <FormFieldError message={errors["work.pincode"]} />
            </div>

            <div>
              <FormFieldLabel required>Work State</FormFieldLabel>
              <Input
                disabled={values.same_as_home}
                value={values.work.state}
                onChange={(e) =>
                  updateAddressField("work", "state", e.target.value, e.target)
                }
                placeholder="STATE"
                error={errors["work.state"]}
              />
              <FormFieldError message={errors["work.state"]} />
            </div>

            <div>
              <FormFieldLabel required>Work City</FormFieldLabel>
              <Input
                disabled={values.same_as_home}
                value={values.work.city}
                onChange={(e) =>
                  updateAddressField("work", "city", e.target.value, e.target)
                }
                placeholder="CITY"
                error={errors["work.city"]}
              />
              <FormFieldError message={errors["work.city"]} />
            </div>
          </div>

          {/* Reference Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4 pt-3.5 sm:pt-4 border-t border-[var(--border-light)]">
            <div>
              <FormFieldLabel required={false}>
                Reference Name (Optional)
              </FormFieldLabel>
              <Input
                value={values.reference_name}
                onChange={(e) => {
                  onChange({ ...values, reference_name: e.target.value });
                  clearError("reference_name");
                }}
                placeholder="Reference person name"
              />
            </div>

            <div>
              <FormFieldLabel required={false}>
                Reference Mobile Number (Optional)
              </FormFieldLabel>
              <MobileNumberInput
                maxLength={10}
                value={values.reference_mobile}
                onChange={(e) => {
                  onChange({
                    ...values,
                    reference_mobile: e.target.value
                      .replace(/\D/g, "")
                      .slice(0, 10),
                  });
                  clearError("reference_mobile");
                }}
                placeholder="10-digit mobile number"
                error={errors.reference_mobile}
              />
              <FormFieldError message={errors.reference_mobile} />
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
              className="w-full sm:w-auto gap-2 bg-[#C83E4D] text-white hover:bg-[#A32937]"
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
