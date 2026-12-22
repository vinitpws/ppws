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
import { FileText } from "lucide-react";

interface ManagerStep3Props {
  values: ManagerFormValues;
  errors: ManagerFormErrors;
  updateField: <K extends keyof ManagerFormValues>(
    field: K,
    val: ManagerFormValues[K]
  ) => void;
  onBusyCountChange: (delta: number) => void;
}

export function ManagerStep3Documents({
  values,
  errors,
  updateField,
  onBusyCountChange,
}: ManagerStep3Props) {
  const [preview, setPreview] = useState<{ url: string; title: string } | null>(
    null
  );

  const handleBusy = (busy: boolean) => {
    onBusyCountChange(busy ? 1 : -1);
  };

  return (
    <div className="space-y-4">
      <FormSectionCard
        title="KYC Numbers & Documents"
        description="Provide Aadhaar, PAN, Driving Licence, and upload required KYC document images."
        icon={FileText}
      >
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <FormFieldLabel htmlFor="mgr-aadhar_no">
                Aadhaar Number
              </FormFieldLabel>
              <Input
                id="mgr-aadhar_no"
                type="text"
                inputMode="numeric"
                maxLength={12}
                placeholder="12-digit Aadhaar"
                value={values.aadhar_no}
                onChange={(e) =>
                  updateField(
                    "aadhar_no",
                    e.target.value.replace(/\D/g, "").slice(0, 12)
                  )
                }
                error={errors.aadhar_no}
                className="h-11 font-mono"
              />
              <FormFieldError message={errors.aadhar_no} />
            </div>

            <div>
              <FormFieldLabel htmlFor="mgr-pan_no">PAN Number</FormFieldLabel>
              <Input
                id="mgr-pan_no"
                type="text"
                maxLength={10}
                placeholder="ABCDE1234F"
                value={values.pan_no}
                onChange={(e) =>
                  updateField(
                    "pan_no",
                    e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10)
                  )
                }
                error={errors.pan_no}
                className="h-11 font-mono uppercase"
              />
              <FormFieldError message={errors.pan_no} />
            </div>

            <div>
              <FormFieldLabel
                htmlFor="mgr-driving_license_no"
                required={false}
              >
                Driving Licence Number
              </FormFieldLabel>
              <Input
                id="mgr-driving_license_no"
                type="text"
                placeholder="DL NUMBER (OPTIONAL)"
                value={values.driving_license_no}
                onChange={(e) =>
                  updateField("driving_license_no", e.target.value.toUpperCase())
                }
                className="h-11 font-mono uppercase"
              />
            </div>

            <div>
              <FormFieldLabel htmlFor="mgr-passport_no" required={false}>
                Passport Number
              </FormFieldLabel>
              <Input
                id="mgr-passport_no"
                type="text"
                maxLength={10}
                placeholder="PASSPORT NO. (OPTIONAL)"
                value={values.passport_no}
                onChange={(e) =>
                  updateField(
                    "passport_no",
                    e.target.value.toUpperCase().slice(0, 10)
                  )
                }
                className="h-11 font-mono uppercase"
              />
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-xl border border-[var(--border-light)] bg-[var(--background)]/45 p-3.5 sm:p-4 space-y-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Profile, PAN &amp; Driving Licence
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <S3UploadField
                  label="Profile Photo"
                  required
                  isAvatar
                  uploadType="document"
                  url={values.profile_photo_url}
                  uuid={values.profile_photo_uuid}
                  error={errors.profile_photo_uuid}
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  onUploaded={(res) => {
                    updateField("profile_photo_url", res.url);
                    updateField("profile_photo_uuid", res.uuid);
                  }}
                  onCleared={() => {
                    updateField("profile_photo_url", "");
                    updateField("profile_photo_uuid", "");
                  }}
                  onBusyChange={handleBusy}
                  onPreview={(url, title) => setPreview({ url, title })}
                />

                <S3UploadField
                  label="PAN Card (Optional)"
                  uploadType="document"
                  url={values.pancard_url}
                  uuid={values.pancard_uuid}
                  onUploaded={(res) => {
                    updateField("pancard_url", res.url);
                    updateField("pancard_uuid", res.uuid);
                  }}
                  onCleared={() => {
                    updateField("pancard_url", "");
                    updateField("pancard_uuid", "");
                  }}
                  onBusyChange={handleBusy}
                  onPreview={(url, title) => setPreview({ url, title })}
                />

                <S3UploadField
                  label="Driving Licence (Optional)"
                  uploadType="document"
                  url={values.driving_license_url}
                  uuid={values.driving_license_uuid}
                  onUploaded={(res) => {
                    updateField("driving_license_url", res.url);
                    updateField("driving_license_uuid", res.uuid);
                  }}
                  onCleared={() => {
                    updateField("driving_license_url", "");
                    updateField("driving_license_uuid", "");
                  }}
                  onBusyChange={handleBusy}
                  onPreview={(url, title) => setPreview({ url, title })}
                />
              </div>
            </div>

            <div className="rounded-xl border border-[var(--border-light)] bg-[var(--background)]/45 p-3.5 sm:p-4 space-y-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Aadhaar Card (Front &amp; Back)
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <S3UploadField
                  label="Aadhaar Front"
                  required
                  uploadType="document"
                  url={values.aadhar_front_url}
                  uuid={values.aadhar_front_uuid}
                  error={errors.aadhar_front_uuid}
                  onUploaded={(res) => {
                    updateField("aadhar_front_url", res.url);
                    updateField("aadhar_front_uuid", res.uuid);
                  }}
                  onCleared={() => {
                    updateField("aadhar_front_url", "");
                    updateField("aadhar_front_uuid", "");
                  }}
                  onBusyChange={handleBusy}
                  onPreview={(url, title) => setPreview({ url, title })}
                />

                <S3UploadField
                  label="Aadhaar Back"
                  required
                  uploadType="document"
                  url={values.aadhar_back_url}
                  uuid={values.aadhar_back_uuid}
                  error={errors.aadhar_back_uuid}
                  onUploaded={(res) => {
                    updateField("aadhar_back_url", res.url);
                    updateField("aadhar_back_uuid", res.uuid);
                  }}
                  onCleared={() => {
                    updateField("aadhar_back_url", "");
                    updateField("aadhar_back_uuid", "");
                  }}
                  onBusyChange={handleBusy}
                  onPreview={(url, title) => setPreview({ url, title })}
                />
              </div>
            </div>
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
