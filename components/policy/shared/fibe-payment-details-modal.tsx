"use client";

import React, { useEffect, useState } from "react";
import {
  ChevronDown,
  Landmark,
  Loader2,
  User,
  UserCheck,
  Users,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MobileNumberInput } from "@/components/ui/mobile-number-input";
import { AppSelect } from "@/components/ui/app-select";
import { Checkbox } from "@/components/ui/checkbox";
import {
  FormFieldError,
  FormFieldLabel,
} from "@/components/ui/form-primitives";
import {
  FIBE_EMPLOYMENT_OPTIONS,
  validateFibePaymentDetails,
  type FibeInsurerCode,
  type FibeMemberOption,
  type FibePaymentFieldErrors,
  type FibePaymentFormValues,
} from "@/helpers/fibePayment.utils";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface FibePaymentDetailsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  insurerCode: FibeInsurerCode;
  insurerDisplayName: string;
  members: FibeMemberOption[];
  selfDefaults: {
    name: string;
    mobile: string;
    nomineeName: string;
    nomineeMobile: string;
    monthlyIncome: string;
  };
  initialValues?: Partial<FibePaymentFormValues>;
  isSubmitting?: boolean;
  onProceedToPay: (
    values: FibePaymentFormValues,
    selectedMember?: FibeMemberOption
  ) => Promise<void> | void;
}

function getMemberInitials(name: string): string {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "M";
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function FibePaymentDetailsModal({
  open,
  onOpenChange,
  insurerCode,
  insurerDisplayName,
  members,
  selfDefaults,
  initialValues,
  isSubmitting = false,
  onProceedToPay,
}: FibePaymentDetailsModalProps) {
  const isBajaj = insurerCode === "BAJAJ";

  const [values, setValues] = useState<FibePaymentFormValues>(() => ({
    applicantType: initialValues?.applicantType || "Self",
    selectedMemberId: initialValues?.selectedMemberId || "",
    name: initialValues?.name ?? selfDefaults.name,
    mobile: initialValues?.mobile ?? selfDefaults.mobile,
    nomineeName: initialValues?.nomineeName ?? selfDefaults.nomineeName,
    nomineeMobile: initialValues?.nomineeMobile ?? selfDefaults.nomineeMobile,
    employmentType: initialValues?.employmentType || "salaried",
    monthlyIncome: initialValues?.monthlyIncome ?? selfDefaults.monthlyIncome,
    consentChecked: initialValues?.consentChecked ?? false,
  }));

  const [errors, setErrors] = useState<FibePaymentFieldErrors>({});
  const [personalOpen, setPersonalOpen] = useState(true);
  const [employmentOpen, setEmploymentOpen] = useState(true);
  const [isMobileViewport, setIsMobileViewport] = useState(false);

  // Sync defaults cleanly whenever modal opens
  useEffect(() => {
    if (!open) return;
    setValues((prev) => ({
      applicantType: initialValues?.applicantType || prev.applicantType || "Self",
      selectedMemberId: initialValues?.selectedMemberId ?? prev.selectedMemberId,
      name: (initialValues?.name ?? prev.name) || selfDefaults.name,
      mobile: (initialValues?.mobile ?? prev.mobile) || selfDefaults.mobile,
      nomineeName:
        (initialValues?.nomineeName ?? prev.nomineeName) ||
        selfDefaults.nomineeName,
      nomineeMobile:
        (initialValues?.nomineeMobile ?? prev.nomineeMobile) ||
        selfDefaults.nomineeMobile,
      employmentType:
        initialValues?.employmentType || prev.employmentType || "salaried",
      monthlyIncome:
        initialValues?.monthlyIncome ??
        (prev.monthlyIncome || selfDefaults.monthlyIncome),
      consentChecked: initialValues?.consentChecked ?? prev.consentChecked,
    }));
    setErrors({});
    setPersonalOpen(true);
    setEmploymentOpen(true);
  }, [open, initialValues, selfDefaults]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const updateViewport = () => {
      setIsMobileViewport(window.innerWidth < 768);
    };
    updateViewport();
    window.addEventListener("resize", updateViewport);
    return () => window.removeEventListener("resize", updateViewport);
  }, []);

  const privacyUrl = isMobileViewport
    ? "https://earlysalary.in/privacy-policy/?src=mobile"
    : "https://earlysalary.in/privacy-policy/";
  const termsUrl = isMobileViewport
    ? "https://earlysalary.in/terms-and-conditions/?src=mobile"
    : "https://earlysalary.in/terms-and-conditions/";

  const headerBgCls = isBajaj ? "bg-[#0277BD]" : "bg-[#C83E4D]";
  const primaryBtnCls = isBajaj
    ? "bg-[#0277BD] text-white hover:bg-[#01579B]"
    : "bg-[#C83E4D] text-white hover:bg-[#A32937]";
  const accentTextCls = isBajaj
    ? "text-[#0277BD] dark:text-sky-300"
    : "text-[#C83E4D] dark:text-rose-300";
  const stripCls = isBajaj
    ? "border-[#0277BD]/20 bg-[#EAF3FA]/80 text-[#01579B] dark:border-sky-800/50 dark:bg-sky-950/30 dark:text-sky-200"
    : "border-[#C83E4D]/20 bg-[#FDF2F4]/80 text-[#A32937] dark:border-rose-800/50 dark:bg-rose-950/30 dark:text-rose-200";
  const consentCheckboxCls = isBajaj
    ? "mt-0.5 shrink-0 data-[state=checked]:bg-[#0277BD] data-[state=checked]:border-[#0277BD] hover:border-[#0277BD]/60 focus-visible:ring-[#0277BD]"
    : "mt-0.5 shrink-0 data-[state=checked]:bg-[#C83E4D] data-[state=checked]:border-[#C83E4D] hover:border-[#C83E4D]/60 focus-visible:ring-[#C83E4D]";
  const consentBoxCls = values.consentChecked
    ? isBajaj
      ? "border-[#0277BD]/45 bg-[#EAF3FA]/45 dark:border-sky-700/60 dark:bg-sky-950/20"
      : "border-[#C83E4D]/45 bg-[#FDF2F4]/45 dark:border-rose-700/60 dark:bg-rose-950/20"
    : "border-[var(--border)] bg-[var(--background)]/75";
  const brandLogoSrc = isBajaj ? "/icons/BAJAJ.jpeg" : "/icons/gc_logo.png";
  const activeRadioCardCls = isBajaj
    ? "border-[#0277BD] bg-[#EAF3FA]/60 text-[#01579B] ring-1 ring-[#0277BD]/20 dark:border-sky-500 dark:bg-sky-950/30 dark:text-sky-200"
    : "border-[#C83E4D] bg-[#FDF2F4]/60 text-[#A32937] ring-1 ring-[#C83E4D]/20 dark:border-rose-500 dark:bg-rose-950/30 dark:text-rose-200";

  const updateField = <K extends keyof FibePaymentFormValues>(
    field: K,
    val: FibePaymentFormValues[K]
  ) => {
    setValues((prev) => ({ ...prev, [field]: val }));
    if (errors[field]) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy[field];
        return copy;
      });
    }
  };

  const handleApplicantTypeChange = (nextType: "Self" | "Other") => {
    if (nextType === "Self") {
      setValues((prev) => ({
        ...prev,
        applicantType: "Self",
        selectedMemberId: "",
        name: selfDefaults.name,
        mobile: selfDefaults.mobile,
        nomineeName: selfDefaults.nomineeName,
        nomineeMobile: selfDefaults.nomineeMobile,
        monthlyIncome: selfDefaults.monthlyIncome,
      }));
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy.selectedMemberId;
        return copy;
      });
      return;
    }

    setValues((prev) => ({
      ...prev,
      applicantType: "Other",
    }));
  };

  const handleSelectMember = (member: FibeMemberOption) => {
    setValues((prev) => ({
      ...prev,
      applicantType: "Other",
      selectedMemberId: member.id,
      name: (member.name || prev.name).toUpperCase(),
      mobile: member.mobile || prev.mobile,
      nomineeName: (member.nomineeName || prev.nomineeName).toUpperCase(),
      nomineeMobile: member.nomineeMobile || prev.nomineeMobile,
      monthlyIncome: member.monthlyIncome || prev.monthlyIncome,
    }));
    setErrors((prev) => {
      const copy = { ...prev };
      delete copy.selectedMemberId;
      delete copy.name;
      delete copy.mobile;
      delete copy.nomineeName;
      delete copy.nomineeMobile;
      return copy;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateFibePaymentDetails(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      if (
        validationErrors.name ||
        validationErrors.mobile ||
        validationErrors.nomineeName ||
        validationErrors.nomineeMobile
      ) {
        setPersonalOpen(true);
      }
      if (validationErrors.employmentType || validationErrors.monthlyIncome) {
        setEmploymentOpen(true);
      }
      toast.error("Please fix the highlighted Fibe EMI fields.");
      return;
    }

    const selectedMember =
      values.applicantType === "Other"
        ? members.find((m) => m.id === values.selectedMemberId)
        : undefined;

    await onProceedToPay(values, selectedMember);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100vw-1rem)] sm:w-full max-w-2xl max-h-[92vh] flex flex-col p-0 overflow-hidden rounded-2xl font-[family-name:var(--font-poppins)] [&>button:last-child]:top-3.5 [&>button:last-child]:right-3.5 [&>button:last-child]:rounded-lg [&>button:last-child]:p-1.5 [&>button:last-child]:text-white/90 [&>button:last-child]:hover:bg-white/15 [&>button:last-child]:hover:text-white">
        {/* Header */}
        <DialogHeader className={`${headerBgCls} px-5 py-4 pr-12 text-white shrink-0`}>
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white">
              <Landmark className="h-5 w-5" />
            </span>
            <div className="min-w-0 text-left">
              <div className="flex flex-wrap items-center gap-2">
                <DialogTitle className="text-base font-medium text-white tracking-normal">
                  Fibe Payment Details
                </DialogTitle>
                <span className="inline-flex items-center rounded-md bg-white/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
                  {insurerCode}
                </span>
              </div>
              <DialogDescription className="text-xs font-normal text-white/90 mt-0.5">
                Complete applicant info to proceed
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Highlighted Strip Below Header */}
        <div
          className={`flex flex-wrap items-center justify-between gap-2 border-b px-5 py-2.5 text-xs shrink-0 ${stripCls}`}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-current/20 bg-[var(--surface)] p-0.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={brandLogoSrc}
                alt={insurerDisplayName}
                className="h-4 w-4 object-contain"
              />
            </span>
            <span className="font-normal opacity-85">Selected Insurer Flow:</span>
            <span className="font-semibold">{insurerDisplayName}</span>
          </div>
          <span className="inline-flex items-center rounded-full border border-current/25 bg-[var(--surface)] px-2.5 py-0.5 text-[11px] font-medium">
            Fibe EMI &bull; {insurerCode}
          </span>
        </div>

        {/* Scrollable Body */}
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="flex flex-col flex-1 min-h-0"
        >
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {/* Box 1: Applicant Type */}
            <div className="rounded-xl border border-[var(--border-light)] bg-[var(--background)]/65 p-4 space-y-2.5">
              <p className="text-xs font-semibold text-[var(--text-primary)]">
                Applicant Type
              </p>

              <div
                role="radiogroup"
                aria-label="Applicant Type"
                className="grid grid-cols-2 gap-3"
              >
                {(["Self", "Other"] as const).map((option) => {
                  const isActive = values.applicantType === option;
                  const Icon = option === "Self" ? UserCheck : Users;
                  return (
                    <button
                      key={option}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      onClick={() => handleApplicantTypeChange(option)}
                      className={cn(
                        "flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition-all cursor-pointer",
                        isActive
                          ? activeRadioCardCls
                          : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:border-[var(--input-border)]"
                      )}
                    >
                      <span className="inline-flex items-center gap-2">
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{option}</span>
                      </span>
                      <span
                        aria-hidden="true"
                        className={cn(
                          "flex h-4 w-4 items-center justify-center rounded-full border-2",
                          isActive
                            ? isBajaj
                              ? "border-[#0277BD]"
                              : "border-[#C83E4D]"
                            : "border-[var(--input-border)]"
                        )}
                      >
                        {isActive && (
                          <span
                            className={cn(
                              "h-2 w-2 rounded-full",
                              isBajaj ? "bg-[#0277BD]" : "bg-[#C83E4D]"
                            )}
                          />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Box 2: Select Member (shown only when Applicant Type is "Other") */}
            {values.applicantType === "Other" && (
              <div className="rounded-xl border border-[var(--border-light)] bg-[var(--background)]/65 p-4 space-y-2.5">
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                  Select Member
                </p>

                {members.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)]">
                    No family members available. Enter applicant details below.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {members.map((member) => {
                      const isSelected = values.selectedMemberId === member.id;
                      return (
                        <button
                          key={member.id}
                          type="button"
                          onClick={() => handleSelectMember(member)}
                          className={cn(
                            "flex items-center gap-3 rounded-xl border p-2.5 text-left transition-all cursor-pointer",
                            isSelected
                              ? activeRadioCardCls
                              : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--input-border)]"
                          )}
                        >
                          <span
                            className={cn(
                              "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                              isSelected
                                ? headerBgCls + " text-white"
                                : "bg-[var(--surface-muted)] text-[var(--text-primary)]"
                            )}
                          >
                            {getMemberInitials(member.name)}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-medium text-[var(--text-primary)]">
                              {member.name || "Member"}
                            </p>
                            <p className="truncate text-[11px] text-[var(--text-muted)]">
                              {[member.relation, member.dob]
                                .filter(Boolean)
                                .join(" • ") || "—"}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}

                <FormFieldError message={errors.selectedMemberId} />
              </div>
            )}

            {/* Box 3: Collapsible Accordion - Personal & Nominee Info */}
            <div className="overflow-hidden rounded-xl border border-[var(--border-light)] bg-[var(--surface)]">
              <button
                type="button"
                aria-expanded={personalOpen}
                onClick={() => setPersonalOpen((o) => !o)}
                className="flex w-full items-center justify-between gap-2 bg-[var(--background)]/75 px-4 py-3 text-left transition-colors hover:bg-[var(--surface-muted)]/60 cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                  <User className={`h-4 w-4 ${accentTextCls}`} />
                  Personal &amp; Nominee Info
                </span>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 text-[var(--text-muted)] transition-transform duration-200",
                    personalOpen && "rotate-180"
                  )}
                />
              </button>

              {personalOpen && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 border-t border-[var(--border-light)] p-4">
                  <div>
                    <FormFieldLabel required>Name</FormFieldLabel>
                    <Input
                      value={values.name}
                      onChange={(e) =>
                        updateField("name", e.target.value.toUpperCase())
                      }
                      placeholder="Enter Name"
                      error={errors.name}
                    />
                    <FormFieldError message={errors.name} />
                  </div>

                  <div>
                    <FormFieldLabel required>Mobile No.</FormFieldLabel>
                    <MobileNumberInput
                      maxLength={10}
                      value={values.mobile}
                      onChange={(e) =>
                        updateField(
                          "mobile",
                          e.target.value.replace(/\D/g, "").slice(0, 10)
                        )
                      }
                      placeholder="Enter Mobile No."
                      error={errors.mobile}
                    />
                    <FormFieldError message={errors.mobile} />
                  </div>

                  <div>
                    <FormFieldLabel required>Nominee Name</FormFieldLabel>
                    <Input
                      value={values.nomineeName}
                      onChange={(e) =>
                        updateField("nomineeName", e.target.value.toUpperCase())
                      }
                      placeholder="Enter Nominee Name"
                      error={errors.nomineeName}
                    />
                    <FormFieldError message={errors.nomineeName} />
                  </div>

                  <div>
                    <FormFieldLabel required>Nominee Mobile</FormFieldLabel>
                    <MobileNumberInput
                      maxLength={10}
                      value={values.nomineeMobile}
                      onChange={(e) =>
                        updateField(
                          "nomineeMobile",
                          e.target.value.replace(/\D/g, "").slice(0, 10)
                        )
                      }
                      placeholder="Enter Nominee Mobile"
                      error={errors.nomineeMobile}
                    />
                    <FormFieldError message={errors.nomineeMobile} />
                  </div>
                </div>
              )}
            </div>

            {/* Box 4: Collapsible Accordion - Employment Details */}
            <div className="overflow-hidden rounded-xl border border-[var(--border-light)] bg-[var(--surface)]">
              <button
                type="button"
                aria-expanded={employmentOpen}
                onClick={() => setEmploymentOpen((o) => !o)}
                className="flex w-full items-center justify-between gap-2 bg-[var(--background)]/75 px-4 py-3 text-left transition-colors hover:bg-[var(--surface-muted)]/60 cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                  <Landmark className={`h-4 w-4 ${accentTextCls}`} />
                  Employment Details
                </span>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 text-[var(--text-muted)] transition-transform duration-200",
                    employmentOpen && "rotate-180"
                  )}
                />
              </button>

              {employmentOpen && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 border-t border-[var(--border-light)] p-4">
                  <div>
                    <FormFieldLabel required>Employment Type</FormFieldLabel>
                    <AppSelect
                      options={FIBE_EMPLOYMENT_OPTIONS}
                      value={values.employmentType}
                      onChange={(val) =>
                        updateField(
                          "employmentType",
                          val as FibePaymentFormValues["employmentType"]
                        )
                      }
                      placeholder="Select Employment Type"
                      searchable={false}
                      error={Boolean(errors.employmentType)}
                    />
                    <FormFieldError message={errors.employmentType} />
                  </div>

                  {values.employmentType === "salaried" && (
                    <div>
                      <FormFieldLabel required={false}>
                        Monthly Income (₹) (min 15000)
                      </FormFieldLabel>
                      <Input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        value={values.monthlyIncome}
                        onChange={(e) =>
                          updateField(
                            "monthlyIncome",
                            e.target.value.replace(/[^\d]/g, "")
                          )
                        }
                        placeholder="Enter Monthly Income"
                        error={errors.monthlyIncome}
                      />
                      <FormFieldError message={errors.monthlyIncome} />
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Box 5: Consent Checkbox */}
            <label
              className={cn(
                "flex items-start gap-3 rounded-xl border p-3.5 text-xs leading-relaxed transition-colors cursor-pointer",
                consentBoxCls
              )}
            >
              <Checkbox
                checked={values.consentChecked}
                onCheckedChange={(checked) =>
                  updateField("consentChecked", Boolean(checked))
                }
                className={consentCheckboxCls}
              />
              <span className="flex-1 text-[var(--text-secondary)]">
                By continuing, you agree to the{" "}
                <a
                  href={privacyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className={`font-medium underline underline-offset-2 ${accentTextCls}`}
                >
                  Privacy Policy
                </a>{" "}
                and{" "}
                <a
                  href={termsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className={`font-medium underline underline-offset-2 ${accentTextCls}`}
                >
                  Terms &amp; Conditions
                </a>{" "}
                of Earlysalary Services Private Limited (ESPL). You also authorise ESPL to fetch, store and use your credit report &amp; communicate with you via e-modes.
              </span>
              <span
                className="hidden sm:inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[var(--border-light)] bg-[var(--surface)] p-0.5"
                title={insurerDisplayName}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={brandLogoSrc}
                  alt={insurerCode}
                  className="h-4 w-4 object-contain"
                />
              </span>
            </label>
          </div>

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-2.5 border-t border-[var(--border-light)] bg-[var(--surface)] px-5 py-3.5 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isSubmitting}
              onClick={() => onOpenChange(false)}
              className="font-medium"
            >
              Cancel
            </Button>

            <Button
              type="submit"
              size="sm"
              disabled={!values.consentChecked || isSubmitting}
              className={`gap-2 font-medium ${primaryBtnCls}`}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                "Proceed to Pay"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
