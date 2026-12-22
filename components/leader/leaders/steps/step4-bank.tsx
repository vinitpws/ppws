"use client";

import React, { useState } from "react";
import { Input } from "@/components/ui/input";
import {
  FormFieldError,
  FormFieldLabel,
  FormSectionCard,
} from "@/components/ui/form-primitives";
import {
  DocumentLightboxDialog,
  S3UploadField,
} from "@/components/leader/shared/leader-ui-primitives";
import type { LeaderFormErrors } from "@/components/leader/leaders/leader-validation";
import type { LeaderFormValues } from "@/types/leader";
import { Landmark } from "lucide-react";

interface LeaderStep4Props {
  values: LeaderFormValues;
  errors: LeaderFormErrors;
  updateField: <K extends keyof LeaderFormValues>(
    field: K,
    val: LeaderFormValues[K]
  ) => void;
  onBusyCountChange: (delta: number) => void;
}

export function LeaderStep4Bank({
  values,
  errors,
  updateField,
  onBusyCountChange,
}: LeaderStep4Props) {
  const [preview, setPreview] = useState<{ url: string; title: string } | null>(
    null
  );

  return (
    <div className="space-y-4">
      <FormSectionCard
        title="Bank & Payout Details"
        description="Enter bank account details and upload a cancelled cheque for commission settlements."
        icon={Landmark}
      >
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <FormFieldLabel htmlFor="leader-bank_name">
                Bank Name
              </FormFieldLabel>
              <Input
                id="leader-bank_name"
                type="text"
                placeholder="e.g. HDFC Bank"
                value={values.bank_name}
                onChange={(e) => updateField("bank_name", e.target.value)}
                error={errors.bank_name}
                className="h-11"
              />
              <FormFieldError message={errors.bank_name} />
            </div>

            <div>
              <FormFieldLabel htmlFor="leader-branch_name_bank">
                Bank Branch Name
              </FormFieldLabel>
              <Input
                id="leader-branch_name_bank"
                type="text"
                placeholder="e.g. Navrangpura"
                value={values.branch_name_bank}
                onChange={(e) => updateField("branch_name_bank", e.target.value)}
                error={errors.branch_name_bank}
                className="h-11"
              />
              <FormFieldError message={errors.branch_name_bank} />
            </div>

            <div>
              <FormFieldLabel htmlFor="leader-account_number">
                Account Number
              </FormFieldLabel>
              <Input
                id="leader-account_number"
                type="text"
                inputMode="numeric"
                maxLength={18}
                placeholder="9-18 digit account number"
                value={values.account_number}
                onChange={(e) =>
                  updateField(
                    "account_number",
                    e.target.value.replace(/\D/g, "").slice(0, 18)
                  )
                }
                error={errors.account_number}
                className="h-11 font-mono"
              />
              <FormFieldError message={errors.account_number} />
            </div>

            <div>
              <FormFieldLabel htmlFor="leader-ifsc_code">
                IFSC Code
              </FormFieldLabel>
              <Input
                id="leader-ifsc_code"
                type="text"
                maxLength={11}
                placeholder="e.g. HDFC0001234"
                value={values.ifsc_code}
                onChange={(e) =>
                  updateField(
                    "ifsc_code",
                    e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 11)
                  )
                }
                error={errors.ifsc_code}
                className="h-11 font-mono uppercase"
              />
              <FormFieldError message={errors.ifsc_code} />
            </div>

            <div>
              <FormFieldLabel htmlFor="leader-micr_no">
                MICR Number
              </FormFieldLabel>
              <Input
                id="leader-micr_no"
                type="text"
                inputMode="numeric"
                maxLength={9}
                placeholder="MICR digits"
                value={values.micr_no}
                onChange={(e) =>
                  updateField(
                    "micr_no",
                    e.target.value.replace(/\D/g, "").slice(0, 9)
                  )
                }
                error={errors.micr_no}
                className="h-11 font-mono"
              />
              <FormFieldError message={errors.micr_no} />
            </div>
          </div>

          <div className="max-w-md">
            <S3UploadField
              label="Cancel Cheque"
              required
              uploadType="cancel_cheque"
              url={values.cancel_cheque_url}
              uuid={values.cancel_cheque_uuid}
              error={errors.cancel_cheque_uuid}
              onUploaded={(res) => {
                updateField("cancel_cheque_url", res.url);
                updateField("cancel_cheque_uuid", res.uuid);
              }}
              onCleared={() => {
                updateField("cancel_cheque_url", "");
                updateField("cancel_cheque_uuid", "");
              }}
              onBusyChange={(b) => onBusyCountChange(b ? 1 : -1)}
              onPreview={(url, title) => setPreview({ url, title })}
            />
          </div>
        </div>
      </FormSectionCard>

      <DocumentLightboxDialog
        preview={preview}
        onClose={() => setPreview(null)}
      />
    </div>
  );
}
