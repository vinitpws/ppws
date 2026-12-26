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
import { downloadLeaderProfilePdf } from "@/components/leader/shared/leader-dossier-pdf";
import { useLeaderDetailQuery } from "@/queries/leader/leader.queries";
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
  MapPin,
  Pencil,
  Phone,
  User,
  ZoomIn,
} from "lucide-react";
import { toast } from "sonner";

export function LeaderDetailClient() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const leaderId = typeof params?.id === "string" ? params.id : "";

  const detailQuery = useLeaderDetailQuery(leaderId);
  const leader = detailQuery.data;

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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Skeleton className="h-56 w-full rounded-xl" />
          <Skeleton className="h-56 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  if (detailQuery.isError || !leader) {
    return (
      <div className="p-4 sm:p-6 max-w-3xl mx-auto">
        <Card className="border border-[var(--border)] bg-[var(--surface)] shadow-xs">
          <CardContent className="p-6 sm:p-10 text-center space-y-4">
            <AlertCircle className="mx-auto h-10 w-10 text-[var(--error)]" />
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Unable to load leader profile
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {(detailQuery.error as Error)?.message ||
                "Leader record could not be found."}
            </p>
            <div className="flex justify-center gap-2.5 pt-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => router.push("/admin/leader")}
              >
                Back to Leaders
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

  const fullAddress = [
    leader.address,
    leader.area,
    leader.landmark,
    leader.city,
    leader.state,
    leader.pincode,
  ]
    .filter(Boolean)
    .join(", ");

  const handleCopyInfo = async () => {
    const summary = [
      "Leader Profile",
      `Name: ${leader.full_name}`,
      `Emp Code: ${leader.emp_code || "—"}`,
      `Department: ${leader.department || "—"}`,
      `Reporting Head: ${leader.reporting_head_name || leader.reporting_head || "—"}`,
      `Office Mobile: ${leader.office_mobile ? `+91 ${leader.office_mobile}` : "—"}`,
      `Personal Mobile: ${leader.initial_mobile ? `+91 ${leader.initial_mobile}` : "—"}`,
      `Office Email: ${leader.office_email || "—"}`,
      `Personal Email: ${leader.initial_email || "—"}`,
      `Branches: ${leader.branch_names.join(", ") || "—"}`,
      `Roles: ${leader.role_names.join(", ") || "—"}`,
      `Address: ${fullAddress || "—"}`,
      `Bank: ${leader.bank_name || "—"} (${leader.branch_name_bank || "—"})`,
      `Account No: ${leader.account_number || "—"} | IFSC: ${leader.ifsc_code || "—"}`,
      `Status: ${leader.status}`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(summary);
      toast.success("Leader details copied to clipboard.");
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

  const docCards = [
    { label: "Profile Photo", url: leader.profile_photo_url },
    { label: "Aadhaar Front", url: leader.aadhar_front_url },
    { label: "Aadhaar Back", url: leader.aadhar_back_url },
    { label: "PAN Card", url: leader.pan_card_photo_url },
    { label: "Driving License", url: leader.driving_license_photo_url },
    { label: "Passport Front", url: leader.passport_front_url },
    { label: "Passport Back", url: leader.passport_back_url },
  ];

  return (
    <div className="flex flex-col min-h-full font-[family-name:var(--font-poppins)]">
      <PageHeader
        title="Leader Profile"
        description="Complete leader personal, employment, KYC document, and bank details."
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Leader", href: "/admin/leader" },
          { label: "Leaders", href: "/admin/leader" },
          { label: leader.full_name },
        ]}
        actions={
          <div className="flex flex-col sm:flex-row items-end sm:items-center justify-end gap-2 w-full sm:w-auto">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => router.push("/admin/leader")}
              className="gap-1.5 self-end sm:self-auto"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" />
              Back
            </Button>
            <div className="flex items-center justify-end gap-1.5 sm:gap-2 w-full sm:w-auto">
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
                onClick={() => downloadLeaderProfilePdf(leader)}
                className="flex-1 sm:flex-initial min-w-fit justify-center gap-1 sm:gap-1.5 px-2 sm:px-3 text-[11px] sm:text-xs whitespace-nowrap border-[var(--teal)]/40 text-[var(--teal-dark)] hover:bg-[var(--section-teal)]"
              >
                <Download className="h-3.5 w-3.5 shrink-0" />
                Download PDF
              </Button>
              <Button
                type="button"
                variant="teal"
                size="sm"
                onClick={() => router.push(`/admin/leader/${leader.uuid}/edit`)}
                className="flex-1 sm:flex-initial min-w-fit justify-center gap-1 sm:gap-1.5 px-2 sm:px-3 text-[11px] sm:text-xs whitespace-nowrap"
              >
                <Pencil className="h-3.5 w-3.5 shrink-0" />
                Edit Leader
              </Button>
            </div>
          </div>
        }
      />

      <div className="p-3.5 sm:p-5 2xl:p-6 space-y-5">
        {/* Top Row: Hero + Download & Export Card */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className="lg:col-span-2 border border-[var(--teal)]/30 bg-gradient-to-r from-[var(--section-teal)] via-[var(--surface)] to-[var(--surface)] shadow-2xs">
            <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center gap-5 h-full">
              <ProfileAvatar
                src={leader.profile_photo_url}
                name={leader.full_name}
                size="lg"
                className="h-24 w-24 border-2 border-[var(--teal)]"
              />
              <div className="space-y-2 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg sm:text-xl font-bold text-[var(--text-primary)]">
                    {leader.full_name}
                  </h2>
                  <TagBadge
                    tone={leader.status === "ACTIVE" ? "success" : "error"}
                    dot
                  >
                    {leader.status}
                  </TagBadge>
                  <TagBadge tone="blue">
                    Step {leader.step} / 4
                    {leader.step_status ? ` • ${leader.step_status}` : ""}
                  </TagBadge>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-secondary)]">
                  {leader.emp_code && (
                    <span className="font-semibold text-[var(--teal-dark)] tabular-nums">
                      Emp Code: {leader.emp_code}
                    </span>
                  )}
                  {leader.department && (
                    <span className="font-medium text-[var(--text-primary)]">
                      • {leader.department}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-secondary)]">
                  {leader.office_mobile && (
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Phone className="h-3.5 w-3.5 text-[var(--teal)]" />
                      +91 {leader.office_mobile}
                    </span>
                  )}
                  {leader.office_email && (
                    <span className="inline-flex items-center gap-1 break-all">
                      <Mail className="h-3.5 w-3.5 text-[var(--primary)]" />
                      {leader.office_email}
                    </span>
                  )}
                </div>

                {leader.role_names.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {leader.role_names.map((r, idx) => (
                      <TagBadge key={`${r}-${idx}`} tone="teal">
                        {r}
                      </TagBadge>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="border border-[var(--teal)]/30 bg-gradient-to-br from-[var(--section-teal)] to-[var(--surface)] shadow-2xs">
            <CardContent className="p-5 flex flex-col justify-between h-full space-y-4">
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  Company Letterhead PDF
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  Download an official Prime Wealth Care letterpad dossier with
                  complete personal, KYC, document previews, and bank details.
                </p>
              </div>
              <div className="space-y-2">
                <Button
                  type="button"
                  variant="teal"
                  onClick={() => downloadLeaderProfilePdf(leader)}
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

        {/* Personal & Address */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <PreviewSectionBox title="Personal Information" icon={User}>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <PreviewFieldBox label="First Name" value={leader.first_name} />
              <PreviewFieldBox label="Middle Name" value={leader.middle_name} />
              <PreviewFieldBox label="Last Name" value={leader.last_name} />
              <PreviewFieldBox label="Date of Birth" value={leader.dob} />
              <PreviewFieldBox
                label="Gender"
                value={leader.gender ? leader.gender.toUpperCase() : "—"}
              />
              <PreviewFieldBox
                label="Marital Status"
                value={
                  leader.marital_status
                    ? leader.marital_status.toUpperCase()
                    : "—"
                }
              />
              <PreviewFieldBox label="Blood Group" value={leader.blood_group} />
              <PreviewFieldBox
                label="Office Mobile"
                value={
                  leader.office_mobile ? `+91 ${leader.office_mobile}` : "—"
                }
              />
              <PreviewFieldBox
                label="Personal Mobile"
                value={
                  leader.initial_mobile ? `+91 ${leader.initial_mobile}` : "—"
                }
              />
              <PreviewFieldBox
                label="Office Email"
                value={leader.office_email}
              />
              <PreviewFieldBox
                label="Personal Email"
                value={leader.initial_email}
                spanFull
              />
            </div>
          </PreviewSectionBox>

          <PreviewSectionBox
            title="Address Details"
            icon={MapPin}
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
                label="Flat / Address"
                value={leader.address}
                spanFull
              />
              <PreviewFieldBox label="Area" value={leader.area} />
              <PreviewFieldBox label="Landmark" value={leader.landmark} />
              <PreviewFieldBox label="City" value={leader.city} />
              <PreviewFieldBox label="State" value={leader.state} />
              <PreviewFieldBox label="Pincode" value={leader.pincode} />
              <PreviewFieldBox
                label="Full Address"
                value={fullAddress}
                spanFull
              />
            </div>
          </PreviewSectionBox>
        </div>

        {/* Employment Details */}
        <PreviewSectionBox title="Employment Details" icon={Briefcase}>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <PreviewFieldBox
              label="Employee Status"
              value={leader.employee_status}
            />
            <PreviewFieldBox label="Employee Code" value={leader.emp_code} />
            <PreviewFieldBox label="Joining Date" value={leader.joining_date} />
            <PreviewFieldBox label="Department" value={leader.department} />
            <PreviewFieldBox
              label="Reporting Head"
              value={leader.reporting_head_name || leader.reporting_head}
            />
            <PreviewFieldBox label="Assigned Roles" spanFull>
              {leader.role_names.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {leader.role_names.map((r, idx) => (
                    <TagBadge key={`${r}-${idx}`} tone="blue">
                      {r}
                    </TagBadge>
                  ))}
                </div>
              ) : (
                "—"
              )}
            </PreviewFieldBox>
            <PreviewFieldBox label="Assigned Branches" spanFull>
              {leader.branch_names.length > 0 ? (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {leader.branch_names.map((b, idx) => (
                    <TagBadge key={`${b}-${idx}`} tone="teal">
                      {b}
                    </TagBadge>
                  ))}
                </div>
              ) : (
                "—"
              )}
            </PreviewFieldBox>
          </div>
        </PreviewSectionBox>

        {/* KYC Documents */}
        <PreviewSectionBox title="KYC & Documents" icon={FileText}>
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <PreviewFieldBox
                label="Aadhaar Number"
                value={leader.aadhar_number}
              />
              <PreviewFieldBox label="PAN Number" value={leader.pan_number} />
              <PreviewFieldBox
                label="Driving License"
                value={leader.driving_license}
              />
              <PreviewFieldBox
                label="Passport Number"
                value={leader.passport_no}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {docCards.map((doc) => {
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
                        {pdf ? (
                          <a
                            href={doc.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-[#BBE5DC] bg-[#E8F5F2] text-xs font-semibold text-[#176B64] hover:bg-[#176B64] hover:text-white transition-colors"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            Open PDF
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setLightbox({ url: doc.url, title: doc.label })
                            }
                            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-[#BBE5DC] bg-[#E8F5F2] text-xs font-semibold text-[#176B64] hover:bg-[#176B64] hover:text-white transition-colors cursor-pointer"
                          >
                            <ZoomIn className="h-3.5 w-3.5" />
                            View Full Image
                          </button>
                        )}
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
          </div>
        </PreviewSectionBox>

        {/* Bank Details */}
        <PreviewSectionBox title="Bank Details" icon={Landmark}>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <PreviewFieldBox label="Bank Name" value={leader.bank_name} />
              <PreviewFieldBox
                label="Bank Branch"
                value={leader.branch_name_bank}
              />
              <PreviewFieldBox
                label="Account Number"
                value={leader.account_number}
              />
              <PreviewFieldBox label="IFSC Code" value={leader.ifsc_code} />
              <PreviewFieldBox label="MICR Number" value={leader.micr_no} />
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-3 flex flex-col justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Cancel Cheque
              </p>
              {leader.cancel_cheque_url ? (
                <>
                  {isPdfUrl(leader.cancel_cheque_url) ? (
                    <a
                      href={leader.cancel_cheque_url}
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
                          url: leader.cancel_cheque_url,
                          title: "Cancel Cheque",
                        })
                      }
                      className="group relative h-28 w-full overflow-hidden rounded-lg border border-[var(--border)] bg-white cursor-pointer"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={leader.cancel_cheque_url}
                        alt="Cancel Cheque"
                        className="h-full w-full object-contain"
                      />
                    </button>
                  )}
                </>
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
