"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AppSelect, type AppSelectOption } from "@/components/ui/app-select";
import { FormFieldError, FormFieldLabel } from "@/components/ui/form-primitives";
import { isValidEmail, sanitizeDigits } from "@/lib/regex";
import { useAuth } from "@/hooks/use-auth";
import { getMeApi } from "@/queries/quotation/quotation.queries";
import { useActiveRiskManagersQuery } from "@/queries/quotation/quick-quotation.queries";
import type {
  QuickQuoteAgentDetails,
  RiskManagerOption,
} from "@/types/quick-quotation";
import {
  Download,
  Eraser,
  Info,
  Mail,
  Phone,
  User,
  UserCheck,
  X,
} from "lucide-react";

interface AgentDetailsPopupProps {
  open: boolean;
  agentDetails: QuickQuoteAgentDetails;
  onChange: (next: QuickQuoteAgentDetails) => void;
  onClear: () => void;
  onClose: () => void;
  onDownload: (details: QuickQuoteAgentDetails) => void;
}

const RM_ROLE_ALIASES = new Set([
  "RISK_MANAGER",
  "RM",
  "RISK-MANAGER",
  "RISK MANAGER",
]);

function sanitizeAdvisorName(raw: string): string {
  return raw.replace(/[^a-zA-Z\s.'-]/g, "");
}

function sanitizePhone(raw: string): string {
  return sanitizeDigits(raw, 10);
}

/**
 * Reusable pre-download modal for Quick Quotation PDF exports.
 * Displays RM names only, auto-selects the logged-in user by default,
 * and allows manual optional overrides before PDF generation.
 */
export function AgentDetailsPopup({
  open,
  agentDetails,
  onChange,
  onClear,
  onClose,
  onDownload,
}: AgentDetailsPopupProps) {
  const { isAuthenticated, user } = useAuth();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const autoAppliedRef = useRef(false);
  const userClearedRef = useRef(false);

  const meQuery = useQuery({
    queryKey: ["quotation", "me"],
    queryFn: getMeApi,
    enabled: open && isAuthenticated,
    staleTime: 5 * 60 * 1000,
  });

  const rmListQuery = useActiveRiskManagersQuery(open && isAuthenticated);
  const rawRmList = useMemo(() => rmListQuery.data ?? [], [rmListQuery.data]);

  // Logged-in user identity fallback
  const loggedInPerson = useMemo<RiskManagerOption | null>(() => {
    if (!isAuthenticated) return null;
    const me = meQuery.data;
    const rawMe = me?.raw || user || {};
    const uuid = String(me?.uuid || user?.uuid || user?.id || "").trim();
    const name = sanitizeAdvisorName(
      me?.full_name || user?.displayName || ""
    ).trim();
    const email = String(
      rawMe?.office_email || rawMe?.initial_email || user?.email || ""
    ).trim();
    const phone = sanitizePhone(
      rawMe?.office_mobile || rawMe?.initial_mobile || user?.phone || ""
    );
    if (!uuid && !name) return null;
    return {
      uuid: uuid || "logged-in-user",
      name: name || email,
      email,
      phone,
    };
  }, [isAuthenticated, meQuery.data, user]);

  // Combine RM list + ensure logged-in user exists as selectable default option
  const combinedRmList = useMemo<RiskManagerOption[]>(() => {
    if (!loggedInPerson) return rawRmList;
    const existsInList = rawRmList.some(
      (rm) =>
        rm.uuid === loggedInPerson.uuid ||
        (loggedInPerson.email &&
          rm.email.toLowerCase() === loggedInPerson.email.toLowerCase()) ||
        rm.name.toLowerCase() === loggedInPerson.name.toLowerCase()
    );
    return existsInList ? rawRmList : [loggedInPerson, ...rawRmList];
  }, [loggedInPerson, rawRmList]);

  const matchedLoggedInRm = useMemo(() => {
    if (!loggedInPerson) return null;
    return (
      combinedRmList.find(
        (rm) =>
          rm.uuid === loggedInPerson.uuid ||
          (loggedInPerson.email &&
            rm.email.toLowerCase() === loggedInPerson.email.toLowerCase()) ||
          rm.name.toLowerCase() === loggedInPerson.name.toLowerCase()
      ) || loggedInPerson
    );
  }, [combinedRmList, loggedInPerson]);

  const isRiskManager = useMemo(() => {
    const me = meQuery.data;
    const roleMatches = (me?.user_roles ?? []).some((r) =>
      RM_ROLE_ALIASES.has(r.trim().toUpperCase())
    );
    const uuidMatches =
      Boolean(me?.uuid) && rawRmList.some((rm) => rm.uuid === me?.uuid);
    return roleMatches || uuidMatches;
  }, [meQuery.data, rawRmList]);

  // Reset flags when modal opens/closes
  useEffect(() => {
    if (!open) {
      autoAppliedRef.current = false;
      userClearedRef.current = false;
      setErrors({});
    }
  }, [open]);

  // Auto-select logged-in person in RM dropdown & auto-fill contact fields on open
  useEffect(() => {
    if (!open || autoAppliedRef.current || userClearedRef.current) return;
    if (!matchedLoggedInRm) return;

    autoAppliedRef.current = true;
    onChange({
      name: sanitizeAdvisorName(matchedLoggedInRm.name),
      email: matchedLoggedInRm.email,
      phone: sanitizePhone(matchedLoggedInRm.phone),
      mobile: sanitizePhone(matchedLoggedInRm.phone),
      rmUuid: matchedLoggedInRm.uuid,
      branch: matchedLoggedInRm.branch,
    });
  }, [open, matchedLoggedInRm, onChange]);

  // Only display clean RM Name inside dropdown options
  const rmOptions: AppSelectOption[] = useMemo(
    () =>
      combinedRmList.map((rm) => ({
        value: rm.uuid,
        label: rm.name,
      })),
    [combinedRmList]
  );

  const handleRmSelect = (rmUuid: string) => {
    const found = combinedRmList.find((r) => r.uuid === rmUuid);
    if (!found) return;
    userClearedRef.current = false;
    setErrors({});
    onChange({
      name: sanitizeAdvisorName(found.name),
      email: found.email,
      phone: sanitizePhone(found.phone),
      mobile: sanitizePhone(found.phone),
      rmUuid: found.uuid,
      branch: found.branch,
    });
  };

  const validateFields = (details: QuickQuoteAgentDetails): boolean => {
    const nextErrors: Record<string, string> = {};
    const trimmedEmail = (details.email || "").trim();
    const trimmedPhone = (details.phone || details.mobile || "").trim();

    if (trimmedEmail && !isValidEmail(trimmedEmail)) {
      nextErrors.email = "Enter a valid email address";
    }
    if (trimmedPhone && trimmedPhone.length !== 10) {
      nextErrors.phone = "Phone number must be 10 digits";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleClearClick = () => {
    userClearedRef.current = true;
    setErrors({});
    onClear();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateFields(agentDetails)) return;
    onDownload({
      ...agentDetails,
      phone: agentDetails.phone || agentDetails.mobile || "",
      mobile: agentDetails.phone || agentDetails.mobile || "",
    });
  };

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <DialogContent className="w-[calc(100vw-1.25rem)] sm:w-full sm:max-w-[520px] max-h-[90dvh] flex flex-col p-0 gap-0 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xl">
        {/* Clean Branded Modal Header */}
        <div className="shrink-0 flex items-start gap-3 border-b border-[var(--border)] bg-[var(--section-teal)] px-4 py-3 sm:px-6 sm:py-4 pr-12">
          <span className="mt-0.5 flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-[#176B64] text-white shadow-2xs">
            <UserCheck className="h-4.5 w-4.5 sm:h-5 sm:w-5" />
          </span>
          <div className="min-w-0">
            <DialogTitle className="text-sm sm:text-base font-bold text-[var(--text-primary)] leading-snug">
              Download Quick Quotation PDF
            </DialogTitle>
            <DialogDescription className="mt-0.5 text-[11.5px] sm:text-xs text-[var(--text-secondary)] leading-relaxed">
              Review or customize advisor details shown on the PDF export. All fields are optional.
            </DialogDescription>
          </div>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="flex flex-1 flex-col min-h-0 w-full">
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3.5 sm:space-y-4">
            {/* Risk Manager Auto-Detection Banner */}
            {isAuthenticated && isRiskManager && (
              <div className="flex items-start gap-2.5 rounded-xl border border-[#238F83]/30 bg-[var(--section-teal)] px-3.5 py-2.5 text-xs font-medium text-[var(--teal-dark)]">
                <Info className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  Logged in as Risk Manager. Your RM name is automatically included.
                </span>
              </div>
            )}

            {/* RM Dropdown (Only Name Displayed, Default Selected to Logged-in User) */}
            {isAuthenticated && (
              <div className="w-full min-w-0">
                <div className="flex items-center justify-between mb-1.5">
                  <FormFieldLabel required={false}>
                    Select Risk Manager
                  </FormFieldLabel>
                  {agentDetails.rmUuid && (
                    <button
                      type="button"
                      onClick={handleClearClick}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--error)] cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                      Clear
                    </button>
                  )}
                </div>
                <AppSelect
                  options={rmOptions}
                  value={agentDetails.rmUuid || ""}
                  onChange={handleRmSelect}
                  placeholder="Select Risk Manager"
                  searchPlaceholder="Search RM name..."
                  isLoading={rmListQuery.isLoading && combinedRmList.length === 0}
                />
              </div>
            )}

            {/* Clean Framed Advisor Contact Fields */}
            <div className="rounded-xl border border-[var(--border)] bg-[var(--background)]/60 p-4 space-y-3.5">
              <div className="w-full min-w-0">
                <FormFieldLabel required={false}>
                  Advisor / RM Name
                </FormFieldLabel>
                <Input
                  type="text"
                  value={agentDetails.name}
                  onChange={(e) => {
                    onChange({
                      ...agentDetails,
                      name: sanitizeAdvisorName(e.target.value),
                    });
                  }}
                  placeholder="Enter advisor full name (optional)"
                  leftIcon={
                    <User className="h-4 w-4 text-[var(--text-muted)]" />
                  }
                  className="h-10 rounded-lg bg-[var(--surface)]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="w-full min-w-0">
                  <FormFieldLabel required={false}>Phone Number</FormFieldLabel>
                  <Input
                    type="text"
                    inputMode="numeric"
                    maxLength={10}
                    value={agentDetails.phone || agentDetails.mobile || ""}
                    onChange={(e) => {
                      const clean = sanitizePhone(e.target.value);
                      onChange({
                        ...agentDetails,
                        phone: clean,
                        mobile: clean,
                      });
                      if (errors.phone) {
                        setErrors((p) => ({ ...p, phone: "" }));
                      }
                    }}
                    placeholder="10-digit mobile"
                    leftIcon={
                      <Phone className="h-4 w-4 text-[var(--text-muted)]" />
                    }
                    error={errors.phone}
                    className="h-10 rounded-lg bg-[var(--surface)]"
                  />
                  <FormFieldError message={errors.phone} />
                </div>

                <div className="w-full min-w-0">
                  <FormFieldLabel required={false}>Email Address</FormFieldLabel>
                  <Input
                    type="email"
                    value={agentDetails.email}
                    onChange={(e) => {
                      onChange({
                        ...agentDetails,
                        email: e.target.value,
                      });
                      if (errors.email) {
                        setErrors((p) => ({ ...p, email: "" }));
                      }
                    }}
                    onBlur={() => {
                      const val = (agentDetails.email || "").trim();
                      if (val && !isValidEmail(val)) {
                        setErrors((p) => ({
                          ...p,
                          email: "Enter a valid email address",
                        }));
                      }
                    }}
                    placeholder="advisor@primewealthcare.com"
                    leftIcon={
                      <Mail className="h-4 w-4 text-[var(--text-muted)]" />
                    }
                    error={errors.email}
                    className="h-10 rounded-lg bg-[var(--surface)]"
                  />
                  <FormFieldError message={errors.email} />
                </div>
              </div>
            </div>
          </div>

          {/* Modal Sticky Action Footer */}
          <div className="shrink-0 flex items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--background)]/70 px-4 py-3 sm:px-6 sm:py-3.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleClearClick}
              className="gap-1.5"
            >
              <Eraser className="h-3.5 w-3.5" />
              Clear
            </Button>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={onClose}
              >
                Close
              </Button>
              <Button
                type="submit"
                variant="teal"
                size="sm"
                className="gap-1.5 font-semibold"
              >
                <Download className="h-3.5 w-3.5" />
                Download PDF
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
