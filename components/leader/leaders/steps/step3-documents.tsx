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
import { FileText } from "lucide-react";

interface LeaderStep3Props {
  values: LeaderFormValues;
  errors: LeaderFormErrors;
  updateField: <K extends keyof LeaderFormValues>(
    field: K,
    val: LeaderFormValues[K]
  ) => void;
  onBusyCountChange: (delta: number) => void;
}

export function LeaderStep3Documents({
  values,
  errors,
  updateField,
  onBusyCountChange,
}: LeaderStep3Props) {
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
        description="Enter Aadhaar, PAN, Driving License, and Passport details and upload supporting documents."
        icon={FileText}
      >
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <FormFieldLabel htmlFor="leader-aadhar_number">
                Aadhaar Number
              </FormFieldLabel>
              <Input
                id="leader-aadhar_number"
                type="text"
                inputMode="numeric"
                maxLength={12}
                placeholder="12-digit Aadhaar"
                value={values.aadhar_number}
                onChange={(e) =>
                  updateField(
                    "aadhar_number",
                    e.target.value.replace(/\D/g, "").slice(0, 12)
                  )
                }
                error={errors.aadhar_number}
                className="h-11 font-mono"
              />
              <FormFieldError message={errors.aadhar_number} />
            </div>

            <div>
              <FormFieldLabel htmlFor="leader-pan_number">
                PAN Number
              </FormFieldLabel>
              <Input
                id="leader-pan_number"
                type="text"
                maxLength={10}
                placeholder="ABCDE1234F"
                value={values.pan_number}
                onChange={(e) =>
                  updateField(
                    "pan_number",
                    e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10)
                  )
                }
                error={errors.pan_number}
                className="h-11 font-mono uppercase"
              />
              <FormFieldError message={errors.pan_number} />
            </div>

            <div>
              <FormFieldLabel htmlFor="leader-driving_license">
                Driving License Number
              </FormFieldLabel>
              <Input
                id="leader-driving_license"
                type="text"
                placeholder="Enter driving license no."
                value={values.driving_license}
                onChange={(e) =>
                  updateField("driving_license", e.target.value.toUpperCase())
                }
                error={errors.driving_license}
                className="h-11 font-mono uppercase"
              />
              <FormFieldError message={errors.driving_license} />
            </div>

            <div>
              <FormFieldLabel htmlFor="leader-passport_no" required={false}>
                Passport Number
              </FormFieldLabel>
              <Input
                id="leader-passport_no"
                type="text"
                maxLength={10}
                placeholder="Passport no. (Optional)"
                value={values.passport_no}
                onChange={(e) =>
                  updateField(
                    "passport_no",
                    e.target.value.toUpperCase().slice(0, 10)
                  )
                }
                error={errors.passport_no}
                className="h-11 font-mono uppercase"
              />
              <FormFieldError message={errors.passport_no} />
            </div>
          </div>

          <div className="space-y-4">
            {/* Row 1: Identity & License Documents (3 columns) */}
            <div className="rounded-xl border border-[var(--border-light)] bg-[var(--background)]/45 p-3.5 sm:p-4 space-y-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Profile, PAN &amp; Driving License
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
                  label="PAN Card Photo"
                  required
                  uploadType="document"
                  url={values.pan_card_photo_url}
                  uuid={values.pan_card_photo_uuid}
                  error={errors.pan_card_photo_uuid}
                  onUploaded={(res) => {
                    updateField("pan_card_photo_url", res.url);
                    updateField("pan_card_photo_uuid", res.uuid);
                  }}
                  onCleared={() => {
                    updateField("pan_card_photo_url", "");
                    updateField("pan_card_photo_uuid", "");
                  }}
                  onBusyChange={handleBusy}
                  onPreview={(url, title) => setPreview({ url, title })}
                />

                <S3UploadField
                  label="Driving License Photo"
                  required
                  uploadType="document"
                  url={values.driving_license_photo_url}
                  uuid={values.driving_license_photo_uuid}
                  error={errors.driving_license_photo_uuid}
                  onUploaded={(res) => {
                    updateField("driving_license_photo_url", res.url);
                    updateField("driving_license_photo_uuid", res.uuid);
                  }}
                  onCleared={() => {
                    updateField("driving_license_photo_url", "");
                    updateField("driving_license_photo_uuid", "");
                  }}
                  onBusyChange={handleBusy}
                  onPreview={(url, title) => setPreview({ url, title })}
                />
              </div>
            </div>

            {/* Row 2: Aadhaar Card (Front & Back) */}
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

            {/* Row 3: Passport (Optional Front & Back) */}
            <div className="rounded-xl border border-[var(--border-light)] bg-[var(--background)]/45 p-3.5 sm:p-4 space-y-3">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Passport Documents (Optional)
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <S3UploadField
                  label="Passport Front (Optional)"
                  uploadType="document"
                  url={values.passport_front_url}
                  uuid={values.passport_front_uuid}
                  onUploaded={(res) => {
                    updateField("passport_front_url", res.url);
                    updateField("passport_front_uuid", res.uuid);
                  }}
                  onCleared={() => {
                    updateField("passport_front_url", "");
                    updateField("passport_front_uuid", "");
                  }}
                  onBusyChange={handleBusy}
                  onPreview={(url, title) => setPreview({ url, title })}
                />

                <S3UploadField
                  label="Passport Back (Optional)"
                  uploadType="document"
                  url={values.passport_back_url}
                  uuid={values.passport_back_uuid}
                  onUploaded={(res) => {
                    updateField("passport_back_url", res.url);
                    updateField("passport_back_uuid", res.uuid);
                  }}
                  onCleared={() => {
                    updateField("passport_back_url", "");
                    updateField("passport_back_uuid", "");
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
