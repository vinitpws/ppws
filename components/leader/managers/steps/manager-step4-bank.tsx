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
import type { ManagerFormErrors } from "@/components/leader/managers/manager-validation";
import type { ManagerFormValues } from "@/types/leader";
import { Landmark } from "lucide-react";

interface ManagerStep4Props {
  values: ManagerFormValues;
  errors: ManagerFormErrors;
  updateField: <K extends keyof ManagerFormValues>(
    field: K,
    val: ManagerFormValues[K]
  ) => void;
  onBusyCountChange: (delta: number) => void;
}

export function ManagerStep4Bank({
  values,
  errors,
  updateField,
  onBusyCountChange,
}: ManagerStep4Props) {
  const [preview, setPreview] = useState<{ url: string; title: string } | null>(
    null
  );

  return (
    <div className="space-y-4">
      <FormSectionCard
        title="Bank Details"
        description="Provide bank account information and upload cancelled cheque."
        icon={Landmark}
      >
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <FormFieldLabel htmlFor="mgr-bank_name">Bank Name</FormFieldLabel>
              <Input
                id="mgr-bank_name"
                type="text"
                placeholder="BANK NAME"
                value={values.bank_name}
                onChange={(e) =>
                  updateField("bank_name", e.target.value.toUpperCase())
                }
                error={errors.bank_name}
                className="h-11 uppercase"
              />
              <FormFieldError message={errors.bank_name} />
            </div>

            <div>
              <FormFieldLabel htmlFor="mgr-branch_name_bank">
                Bank Branch Name
              </FormFieldLabel>
              <Input
                id="mgr-branch_name_bank"
                type="text"
                placeholder="BRANCH NAME"
                value={values.branch_name_bank}
                onChange={(e) =>
                  updateField("branch_name_bank", e.target.value.toUpperCase())
                }
                error={errors.branch_name_bank}
                className="h-11 uppercase"
              />
              <FormFieldError message={errors.branch_name_bank} />
            </div>

            <div>
              <FormFieldLabel htmlFor="mgr-account_number">
                Account Number
              </FormFieldLabel>
              <Input
                id="mgr-account_number"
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
              <FormFieldLabel htmlFor="mgr-ifsc_code">IFSC Code</FormFieldLabel>
              <Input
                id="mgr-ifsc_code"
                type="text"
                maxLength={11}
                placeholder="e.g. SBIN0001234"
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
              <FormFieldLabel htmlFor="mgr-micr_no" required={false}>
                MICR Number (Optional)
              </FormFieldLabel>
              <Input
                id="mgr-micr_no"
                type="text"
                inputMode="numeric"
                maxLength={9}
                placeholder="9-digit MICR (Optional)"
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
              uploadType="document"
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
