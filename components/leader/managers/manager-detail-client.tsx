"use client";

import React, { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { TagBadge } from "@/components/ui/data-table/table-primitives";
import {
  PreviewFieldBox,
  PreviewSectionBox,
} from "@/components/ui/preview-primitives";
import {
  DocumentLightboxDialog,
  ProfileAvatar,
  isPdfUrl,
} from "@/components/leader/shared/leader-ui-primitives";
import { downloadManagerProfilePdf } from "@/components/leader/shared/leader-dossier-pdf";
import { useManagerDetailQuery } from "@/queries/leader/leader.queries";
import type { ManagerVariant } from "@/types/leader";
import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Landmark,
  Mail,
  Pencil,
  Phone,
  User,
  ZoomIn,
} from "lucide-react";
import { toast } from "sonner";

export function ManagerDetailClient({ variant }: { variant: ManagerVariant }) {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = typeof params?.id === "string" ? params.id : "";

  const isSaleManager = variant === "sales_manager";
  const isEmployee = variant === "employee";
  const basePath = isEmployee
    ? "/employee"
    : isSaleManager
      ? "/admin/sale_manager"
      : "/admin/risk-manager";
  const entityTitle = isEmployee
    ? "Employee"
    : isSaleManager
      ? "Sales Manager"
      : "Risk Manager";

  const detailQuery = useManagerDetailQuery(id, variant);
  const item = detailQuery.data;

  const [lightbox, setLightbox] = useState<{ url: string; title: string } | null>(
    null
  );

  if (detailQuery.isLoading) {
    return (
      <div className="p-4 sm:p-6 space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Skeleton className="h-44 w-full rounded-xl" />
          <Skeleton className="h-44 w-full rounded-xl" />
          <Skeleton className="h-44 w-full rounded-xl" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Skeleton className="h-64 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (detailQuery.isError || !item) {
    return (
      <div className="p-4 sm:p-6 max-w-3xl mx-auto">
        <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-xs">
          <CardContent className="p-6 sm:p-10 text-center space-y-4">
            <AlertCircle className="mx-auto h-10 w-10 text-[var(--error)]" />
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Unable to load {entityTitle} details
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {(detailQuery.error as Error)?.message ||
                "Requested record could not be fetched."}
            </p>
            <div className="flex justify-center gap-2.5 pt-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => router.push(basePath)}
              >
                Back to List
              </Button>
              <Button
                type="button"
                variant="teal"
                size="sm"
                onClick={() => void detailQuery.refetch()}
              >
                Retry
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const supervisorLabel =
    item.leader_role === "SALES-MANAGER" || item.role_type === "SALES-MANAGER"
      ? "Sales Manager Name"
      : "Leader Name";

  const fullAddress = [
    item.address,
    item.area,
    item.landmark,
    item.city_name || item.city,
    item.state_name || item.state,
    item.pincode,
  ]
    .filter(Boolean)
    .join(", ");

  const handleCopyInfo = async () => {
    const summary = [
      `${entityTitle} Details`,
      `Name: ${item.full_name}`,
      `Emp Code: ${item.emp_code || "—"}`,
      `Designation: ${item.department || "—"}`,
      `Office Mobile: ${item.office_mobile ? `+91 ${item.office_mobile}` : "—"}`,
      `Office Email: ${item.office_email || "—"}`,
      `Reporting Head: ${item.reporting_head_name || item.reporting_head || "—"}`,
      `${supervisorLabel}: ${item.leader_name || item.leader_uuid || "—"}`,
      `Branches: ${item.branch_names.join(", ") || "—"}`,
      `Address: ${fullAddress || "—"}`,
      `Status: ${item.status}`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(summary);
      toast.success("Profile summary copied to clipboard.");
    } catch {
      toast.error("Failed to copy info.");
    }
  };

  const handleCopyAddress = async () => {
    if (!fullAddress) {
      toast.info("No address available to copy.");
      return;
    }
    try {
      await navigator.clipboard.writeText(fullAddress);
      toast.success("Address copied to clipboard.");
    } catch {
      toast.error("Failed to copy address.");
    }
  };

  const renderDocButton = (url: string, label: string) => {
    if (!url) {
      return (
        <span className="text-[11px] text-[var(--text-muted)]">
          Not Uploaded
        </span>
      );
    }
    if (isPdfUrl(url)) {
      return (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[11px] font-semibold text-[var(--teal-dark)] hover:bg-[var(--section-teal)]"
        >
          <ExternalLink className="h-3 w-3" />
          View PDF
        </a>
      );
    }
    return (
      <button
        type="button"
        onClick={() => setLightbox({ url, title: label })}
        className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[11px] font-semibold text-[var(--teal-dark)] hover:bg-[var(--section-teal)] cursor-pointer"
      >
        <ZoomIn className="h-3 w-3" />
        View
      </button>
    );
  };

  return (
    <div className="flex flex-col min-h-full">
      <PageHeader
        title={`${entityTitle} Details`}
        description={`Official employee dossier, hierarchy mapping, KYC documents, and bank details.`}
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          {
            label: isEmployee ? "Employee Mgmt." : "Leader",
            href: isEmployee ? "/employee" : "/admin/leader",
          },
          { label: entityTitle, href: basePath },
          { label: item.full_name },
        ]}
        actions={
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => router.push(basePath)}
              className="gap-1.5 self-start sm:self-auto"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" />
              Back
            </Button>
            <div className="flex items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void handleCopyInfo()}
                className="flex-1 sm:flex-initial min-w-fit justify-center gap-1 sm:gap-1.5 px-2 sm:px-3 text-[11px] sm:text-xs whitespace-nowrap"
              >
                <Copy className="h-3.5 w-3.5 shrink-0" />
                Copy Info
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => downloadManagerProfilePdf(item, entityTitle)}
                className="flex-1 sm:flex-initial min-w-fit justify-center gap-1 sm:gap-1.5 px-2 sm:px-3 text-[11px] sm:text-xs whitespace-nowrap border-[var(--teal)]/40 text-[var(--teal-dark)] hover:bg-[var(--section-teal)]"
              >
                <Download className="h-3.5 w-3.5 shrink-0" />
                Download PDF
              </Button>
              <Button
                type="button"
                variant="teal"
                size="sm"
                onClick={() => router.push(`${basePath}/update/${item.uuid}`)}
                className="flex-1 sm:flex-initial min-w-fit justify-center gap-1 sm:gap-1.5 px-2 sm:px-3 text-[11px] sm:text-xs whitespace-nowrap"
              >
                <Pencil className="h-3.5 w-3.5 shrink-0" />
                Edit
              </Button>
            </div>
          </div>
        }
      />

      <div className="p-3.5 sm:p-5 2xl:p-6 space-y-5">
        {/* Row 1: 3-card Top Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Card 1: Profile Photo Card */}
          <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-2xs">
            <CardContent className="p-5 flex flex-col items-center justify-center text-center space-y-3">
              <ProfileAvatar
                src={item.profile_photo_url}
                name={item.full_name}
                size="lg"
                className="h-24 w-24 text-xl border-2 border-[var(--teal)]"
              />
              <div>
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  {item.full_name}
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  {item.department || entityTitle}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <TagBadge
                  tone={item.status === "ACTIVE" ? "success" : "error"}
                  dot
                >
                  {item.status}
                </TagBadge>
                <TagBadge tone="teal" mono>
                  {item.emp_code || "—"}
                </TagBadge>
              </div>
            </CardContent>
          </Card>

          {/* Card 2: Entity Detail Card */}
          <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-2xs">
            <CardContent className="p-5 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                {entityTitle} Overview
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <PreviewFieldBox
                  label="Office Mobile"
                  value={
                    item.office_mobile ? `+91 ${item.office_mobile}` : "—"
                  }
                />
                <PreviewFieldBox
                  label="Office Email"
                  value={item.office_email}
                />
                <PreviewFieldBox
                  label={supervisorLabel}
                  value={item.leader_name || item.leader_uuid}
                />
                <PreviewFieldBox
                  label="Reporting Head"
                  value={item.reporting_head_name || item.reporting_head}
                />
              </div>
            </CardContent>
          </Card>

          {/* Card 3: Download & Export Card */}
          <Card className="border border-[var(--teal)]/30 bg-gradient-to-br from-[var(--section-teal)] to-[var(--surface)] shadow-2xs">
            <CardContent className="p-5 flex flex-col justify-between h-full space-y-4">
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  Download &amp; Export
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  Generate an official A4 Prime Wealth Care Employee Dossier PDF
                  or copy contact metadata.
                </p>
              </div>

              <div className="space-y-2">
                <Button
                  type="button"
                  variant="teal"
                  onClick={() => downloadManagerProfilePdf(item, entityTitle)}
                  className="w-full gap-2 font-semibold"
                >
                  <Download className="h-4 w-4" />
                  Download Profile (PDF)
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void handleCopyInfo()}
                  className="w-full gap-2"
                >
                  <Copy className="h-4 w-4" />
                  Copy Summary Info
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Row 2 (3 Columns): Professional, Personal+Address, Documents */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Col 1: Professional Information */}
          <PreviewSectionBox title="Professional Information" icon={Briefcase}>
            <div className="grid grid-cols-1 gap-2.5">
              <PreviewFieldBox
                label="Employee Code"
                value={item.emp_code}
              />
              <PreviewFieldBox
                label="Department / Designation"
                value={item.department}
              />
              <PreviewFieldBox
                label="Joining Date"
                value={item.joining_date}
              />
              <PreviewFieldBox
                label="Reporting Head"
                value={item.reporting_head_name || item.reporting_head}
              />
              <PreviewFieldBox
                label={supervisorLabel}
                value={item.leader_name || item.leader_uuid}
              />
              <PreviewFieldBox label="Roles">
                {item.role_names.length > 0 ? (
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {item.role_names.map((r, i) => (
                      <TagBadge key={`${r}-${i}`} tone="blue">
                        {r}
                      </TagBadge>
                    ))}
                  </div>
                ) : (
                  "—"
                )}
              </PreviewFieldBox>
              <PreviewFieldBox label="Assigned Branches">
                {item.branch_names.length > 0 ? (
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {item.branch_names.map((b, i) => (
                      <TagBadge key={`${b}-${i}`} tone="teal">
                        {b}
                      </TagBadge>
                    ))}
                  </div>
                ) : (
                  "—"
                )}
              </PreviewFieldBox>
              {item.agreement_file_url && (
                <PreviewFieldBox label="Agreement File">
                  <div className="pt-1">
                    {renderDocButton(item.agreement_file_url, "Agreement")}
                  </div>
                </PreviewFieldBox>
              )}
            </div>
          </PreviewSectionBox>

          {/* Col 2: Personal Information + Address */}
          <PreviewSectionBox
            title="Personal & Address Information"
            icon={User}
            badge={
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void handleCopyAddress()}
                className="h-6 gap-1 px-2 text-[10.5px]"
              >
                <Copy className="h-3 w-3" />
                Copy
              </Button>
            }
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <PreviewFieldBox
                label="Date of Birth"
                value={item.dob}
              />
              <PreviewFieldBox
                label="Gender / Marital"
                value={`${item.gender || "—"} / ${item.marital_status || "—"}`}
              />
              <PreviewFieldBox
                label="Office Mobile"
                value={
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3 w-3 text-[var(--teal)]" />
                    {item.office_mobile ? `+91 ${item.office_mobile}` : "—"}
                  </span>
                }
              />
              <PreviewFieldBox
                label="Personal Mobile"
                value={
                  item.initial_mobile ? `+91 ${item.initial_mobile}` : "—"
                }
              />
              <PreviewFieldBox
                label="Office Email"
                spanFull
                value={
                  <span className="inline-flex items-center gap-1 break-all">
                    <Mail className="h-3 w-3 shrink-0 text-[var(--primary)]" />
                    {item.office_email || "—"}
                  </span>
                }
              />
              <PreviewFieldBox
                label="Personal Email"
                spanFull
                value={item.initial_email}
              />
              <PreviewFieldBox
                label="Full Address"
                spanFull
                value={fullAddress}
              />
              <PreviewFieldBox
                label="City"
                value={item.city_name || item.city}
              />
              <PreviewFieldBox
                label="State & Pincode"
                value={
                  [item.state_name || item.state, item.pincode]
                    .filter(Boolean)
                    .join(" - ") || "—"
                }
              />
            </div>
          </PreviewSectionBox>

          {/* Col 3: Document Information */}
          <PreviewSectionBox title="Document Information" icon={FileText}>
            <div className="space-y-2.5">
              <div className="rounded-xl border border-[var(--border-light)] bg-[var(--background)]/80 px-3 py-2.5 flex items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Aadhaar Number
                  </p>
                  <p className="mt-0.5 text-xs font-mono font-semibold text-[var(--text-primary)]">
                    {item.aadhar_no || "—"}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {renderDocButton(item.aadhar_front_url, "Aadhaar Front")}
                  {renderDocButton(item.aadhar_back_url, "Aadhaar Back")}
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-light)] bg-[var(--background)]/80 px-3 py-2.5 flex items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    PAN Number
                  </p>
                  <p className="mt-0.5 text-xs font-mono font-semibold text-[var(--text-primary)]">
                    {item.pan_no || "—"}
                  </p>
                </div>
                {renderDocButton(item.pancard_url, "PAN Card")}
              </div>

              <div className="rounded-xl border border-[var(--border-light)] bg-[var(--background)]/80 px-3 py-2.5 flex items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Driving Licence
                  </p>
                  <p className="mt-0.5 text-xs font-mono font-semibold text-[var(--text-primary)]">
                    {item.driving_license_no || "—"}
                  </p>
                </div>
                {renderDocButton(item.driving_license_url, "Driving Licence")}
              </div>

              <div className="rounded-xl border border-[var(--border-light)] bg-[var(--background)]/80 px-3 py-2.5 flex items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                    Passport
                  </p>
                  <p className="mt-0.5 text-xs font-mono font-semibold text-[var(--text-primary)]">
                    {item.passport_no || "—"}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  {renderDocButton(item.passport_front_url, "Passport Front")}
                  {renderDocButton(item.passport_back_url, "Passport Back")}
                </div>
              </div>
            </div>
          </PreviewSectionBox>
        </div>

        {/* Document Image Previews Section */}
        <PreviewSectionBox title="Uploaded Document Previews" icon={FileText}>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {[
              { label: "Profile Photo", url: item.profile_photo_url },
              { label: "Aadhaar Front", url: item.aadhar_front_url },
              { label: "Aadhaar Back", url: item.aadhar_back_url },
              { label: "PAN Card", url: item.pancard_url },
              { label: "Driving Licence", url: item.driving_license_url },
              { label: "Agreement File", url: item.agreement_file_url },
              { label: "Passport Front", url: item.passport_front_url },
              { label: "Passport Back", url: item.passport_back_url },
            ].map((doc) => {
              const pdf = doc.url ? isPdfUrl(doc.url) : false;
              const isProfile = doc.label === "Profile Photo";
              return (
                <div
                  key={doc.label}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 flex flex-col justify-between gap-2.5 shadow-2xs"
                >
                  <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                    {doc.label}
                  </p>
                  {doc.url ? (
                    <>
                      {pdf ? (
                        <div className="flex h-36 items-center justify-center rounded-lg border border-[var(--border-light)] bg-[var(--section-teal)]/50 text-[var(--teal-dark)]">
                          <FileText className="h-8 w-8" />
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setLightbox({ url: doc.url, title: doc.label })
                          }
                          className="group relative flex h-36 w-full items-center justify-center overflow-hidden rounded-lg border border-[var(--border-light)] bg-[var(--background)]/70 p-2 cursor-pointer"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={doc.url}
                            alt={doc.label}
                            className={
                              isProfile
                                ? "h-28 w-28 rounded-full border-2 border-[var(--teal)]/40 object-cover object-top"
                                : "max-h-full max-w-full rounded-md object-contain transition-transform group-hover:scale-[1.03]"
                            }
                          />
                        </button>
                      )}
                      {renderDocButton(doc.url, doc.label)}
                    </>
                  ) : (
                    <div className="flex h-36 items-center justify-center rounded-lg border border-dashed border-[var(--border)] bg-[var(--background)]/50 text-xs text-[var(--text-muted)]">
                      Not Uploaded
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </PreviewSectionBox>

        {/* Row 3: Bank Information + Cancel Cheque Viewer */}
        <PreviewSectionBox title="Bank Information" icon={Landmark}>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              <PreviewFieldBox label="Bank Name" value={item.bank_name} />
              <PreviewFieldBox
                label="Bank Branch"
                value={item.branch_name_bank}
              />
              <PreviewFieldBox
                label="Account Number"
                value={item.account_number}
              />
              <PreviewFieldBox label="IFSC Code" value={item.ifsc_code} />
              <PreviewFieldBox label="MICR Number" value={item.micr_no} />
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-3 flex flex-col justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Cancel Cheque
              </p>
              {item.cancel_cheque_url ? (
                isPdfUrl(item.cancel_cheque_url) ? (
                  <a
                    href={item.cancel_cheque_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-24 items-center justify-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--section-teal)]/50 text-xs font-semibold text-[var(--teal-dark)]"
                  >
                    <ExternalLink className="h-4 w-4" />
                    Open Cancel Cheque PDF
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      setLightbox({
                        url: item.cancel_cheque_url,
                        title: "Cancel Cheque",
                      })
                    }
                    className="h-28 w-full overflow-hidden rounded-lg border border-[var(--border)] bg-white cursor-pointer"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.cancel_cheque_url}
                      alt="Cancel Cheque"
                      className="h-full w-full object-contain"
                    />
                  </button>
                )
              ) : (
                <div className="flex h-24 items-center justify-center rounded-lg border border-dashed border-[var(--border)] text-xs text-[var(--text-muted)]">
                  No cancel cheque uploaded
                </div>
              )}
            </div>
          </div>
        </PreviewSectionBox>
      </div>

      <DocumentLightboxDialog
        preview={lightbox}
        onClose={() => setLightbox(null)}
      />
    </div>
  );
}
