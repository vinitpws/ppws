"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { FormFieldLabel } from "@/components/ui/form-primitives";
import { SummaryMetricCard, TagBadge } from "@/components/ui/data-table/table-primitives";
import {
  DEFAULT_APK_FILENAME,
  formatBytes,
  getApkDownloadUrl,
  getApkVersion,
  uploadApkFile,
  downloadApkFile,
  type ApkMetadata,
} from "@/lib/release/apk-api";
import {
  STATIC_IOS_URL,
  getAppReleaseDetails,
  saveAppReleaseDetails,
} from "@/lib/release/release-management";
import { cn } from "@/lib/utils";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  Globe,
  HardDrive,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  UploadCloud,
  X,
} from "lucide-react";
import { toast } from "sonner";

function formatEnInTimestamp(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ReleaseManagementClient() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [apkInfo, setApkInfo] = useState<ApkMetadata>({
    has_apk: false,
    file_name: DEFAULT_APK_FILENAME,
    original_name: DEFAULT_APK_FILENAME,
    file_size: 0,
    uploaded_at: "",
    download_url: "",
    content_type: "application/vnd.android.package-archive",
  });
  const [isLoadingMeta, setIsLoadingMeta] = useState(true);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadPercent, setUploadPercent] = useState(0);
  const [uploadLoaded, setUploadLoaded] = useState(0);
  const [uploadTotal, setUploadTotal] = useState(0);
  const [confirmReplaceOpen, setConfirmReplaceOpen] = useState(false);

  const [iosUrl, setIosUrl] = useState(STATIC_IOS_URL);
  const [copiedApkLink, setCopiedApkLink] = useState(false);
  const [copiedIosLink, setCopiedIosLink] = useState(false);

  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const fetchApkData = useCallback(async () => {
    setIsLoadingMeta(true);
    try {
      const [meta, release] = await Promise.all([
        getApkVersion(),
        Promise.resolve(getAppReleaseDetails()),
      ]);
      setApkInfo(meta);
      setIosUrl(release.ios_url || STATIC_IOS_URL);
    } catch (err: any) {
      setStatusMessage({
        type: "error",
        text: err?.message || "Failed to refresh APK status.",
      });
    } finally {
      setIsLoadingMeta(false);
    }
  }, []);

  useEffect(() => {
    void fetchApkData();
  }, [fetchApkData]);

  const validateAndSelectApk = (file: File | undefined | null) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".apk")) {
      const msg =
        "Invalid file. Please select an Android APK file ending with .apk";
      setStatusMessage({ type: "error", text: msg });
      toast.error(msg);
      return;
    }
    setSelectedFile(file);
    setStatusMessage(null);
  };

  const performApkUpload = async () => {
    if (!selectedFile) return;
    setConfirmReplaceOpen(false);
    setIsUploading(true);
    setUploadPercent(0);
    setUploadLoaded(0);
    setUploadTotal(selectedFile.size);
    setStatusMessage(null);

    try {
      const meta = await uploadApkFile(selectedFile, (prog) => {
        setUploadPercent(prog.percent);
        setUploadLoaded(prog.loaded);
        setUploadTotal(prog.total);
      });
      saveAppReleaseDetails({
        apk_url: meta.download_url,
        app_link_url: meta.download_url,
        file_size: meta.file_size,
      });
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      await fetchApkData();
      setStatusMessage({
        type: "success",
        text: `APK "${meta.original_name}" uploaded and published as ${meta.file_name}.`,
      });
      toast.success("APK uploaded successfully.");
    } catch (err: any) {
      const msg = err?.message || "Failed to upload APK binary.";
      setStatusMessage({ type: "error", text: msg });
      toast.error(msg);
    } finally {
      setIsUploading(false);
    }
  };

  const handleUploadClick = () => {
    if (!selectedFile) {
      toast.error("Please choose an .apk file first.");
      return;
    }
    if (apkInfo.has_apk) {
      setConfirmReplaceOpen(true);
      return;
    }
    void performApkUpload();
  };

  const handleCopyDownloadUrl = async () => {
    const url = apkInfo.download_url || getApkDownloadUrl();
    try {
      await navigator.clipboard.writeText(url);
      setCopiedApkLink(true);
      toast.success("APK download link copied.");
      setTimeout(() => setCopiedApkLink(false), 2500);
    } catch {
      toast.error("Failed to copy link.");
    }
  };

  const handleSaveIosLink = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = iosUrl.trim();
    if (!trimmed) {
      setStatusMessage({
        type: "error",
        text: "iOS distribution URL is required.",
      });
      toast.error("Please enter a valid iOS URL.");
      return;
    }
    saveAppReleaseDetails({
      ios_url: trimmed,
      ios_link_url: trimmed,
    });
    setStatusMessage({
      type: "success",
      text: "iOS distribution URL saved successfully.",
    });
    toast.success("iOS distribution URL saved.");
  };

  const handleCopyIosUrl = async () => {
    if (!iosUrl.trim()) return;
    try {
      await navigator.clipboard.writeText(iosUrl.trim());
      setCopiedIosLink(true);
      toast.success("iOS link copied.");
      setTimeout(() => setCopiedIosLink(false), 2500);
    } catch {
      toast.error("Failed to copy iOS link.");
    }
  };

  const downloadUrl = apkInfo.download_url || getApkDownloadUrl();

  return (
    <div className="flex flex-col min-h-full">
      <PageHeader
        title="APK & Release Management"
        description="Upload Android APK builds, configure iOS TestFlight links, and share the public installer page."
        breadcrumbs={[
          { label: "Dashboard", href: "/dashboard" },
          { label: "Administration", href: "/admin" },
          { label: "APK Management" },
        ]}
        actions={
          <div className="flex flex-nowrap items-center gap-2 w-full sm:w-auto">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              isLoading={isLoadingMeta}
              onClick={() => void fetchApkData()}
              className="flex-1 sm:flex-initial justify-center gap-1.5 whitespace-nowrap"
            >
              <RefreshCw className="h-3.5 w-3.5 shrink-0" />
              Refresh
            </Button>
            <Link
              href="/app-download"
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 sm:flex-initial"
            >
              <Button
                type="button"
                variant="teal"
                size="sm"
                className="w-full justify-center gap-1.5 whitespace-nowrap"
              >
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                <span className="sm:hidden">Public Page</span>
                <span className="hidden sm:inline">Public Download Page</span>
              </Button>
            </Link>
          </div>
        }
      />

      <div className="p-3.5 sm:p-5 2xl:p-6 space-y-4 sm:space-y-5">
        {statusMessage && (
          <div
            className={cn(
              "flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs sm:text-sm font-medium",
              statusMessage.type === "success"
                ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/35 dark:text-emerald-200"
                : "border-rose-300 bg-rose-50 text-rose-800 dark:border-rose-800/60 dark:bg-rose-950/35 dark:text-rose-200"
            )}
          >
            <div className="flex items-center gap-2">
              {statusMessage.type === "success" ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{statusMessage.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setStatusMessage(null)}
              className="p-1 rounded-md hover:bg-black/5 cursor-pointer"
              aria-label="Dismiss alert"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* 4 KPI Stat Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
          <SummaryMetricCard
            label="Deployment Status"
            value={apkInfo.has_apk ? "Live & Ready" : "No Live APK"}
            icon={ShieldCheck}
            tone={apkInfo.has_apk ? "success" : "error"}
          />
          <SummaryMetricCard
            label="Active Binary"
            value={apkInfo.file_name || DEFAULT_APK_FILENAME}
            icon={FileCode2}
          />
          <SummaryMetricCard
            label="Binary Size"
            value={apkInfo.has_apk ? formatBytes(apkInfo.file_size) : "—"}
            icon={HardDrive}
          />
          <SummaryMetricCard
            label="Last Uploaded"
            value={formatEnInTimestamp(apkInfo.uploaded_at)}
            icon={Clock}
          />
        </div>

        {/* Row 1: Current Live APK + Upload / Replace APK (Equal Height) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
          {/* Left Column: Current Live APK */}
          <Card className="lg:col-span-5 h-full flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xs">
            <CardHeader className="pb-3 border-b border-[var(--border-light)] flex flex-row items-center justify-between gap-2 shrink-0">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-[var(--text-primary)]">
                <Smartphone className="h-4 w-4 text-[var(--teal-dark)]" />
                Current Live APK
              </CardTitle>
              <TagBadge tone={apkInfo.has_apk ? "success" : "warning"} dot>
                {apkInfo.has_apk ? "Live" : "Pending"}
              </TagBadge>
            </CardHeader>

            <CardContent className="pt-4 flex-1 flex flex-col justify-between gap-4">
              <div className="space-y-4">
                <div className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--background)]/60 p-4 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--text-secondary)]">
                      Served File Name
                    </span>
                    <span className="font-mono font-bold text-[var(--text-primary)]">
                      {apkInfo.file_name || DEFAULT_APK_FILENAME}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--text-secondary)]">
                      Original Name
                    </span>
                    <span className="font-medium text-[var(--text-primary)] truncate max-w-[200px]">
                      {apkInfo.original_name || "—"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--text-secondary)]">
                      File Size
                    </span>
                    <span className="font-semibold text-[var(--text-primary)]">
                      {apkInfo.has_apk ? formatBytes(apkInfo.file_size) : "—"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[var(--text-secondary)]">
                      Last Uploaded
                    </span>
                    <span className="font-medium text-[var(--text-primary)]">
                      {formatEnInTimestamp(apkInfo.uploaded_at)}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <FormFieldLabel required={false}>
                    Permanent Download URL
                  </FormFieldLabel>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                    <Input
                      readOnly
                      value={downloadUrl}
                      className="h-10 font-mono text-xs flex-1 min-w-0"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void handleCopyDownloadUrl()}
                      className="h-10 rounded-xl gap-1.5 w-full sm:w-auto justify-center shrink-0"
                    >
                      {copiedApkLink ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copy Link
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </div>

              <Button
                type="button"
                variant="teal"
                disabled={!apkInfo.has_apk}
                onClick={() =>
                  downloadApkFile(downloadUrl, DEFAULT_APK_FILENAME)
                }
                className="w-full h-11 rounded-xl gap-2 font-semibold mt-auto"
              >
                <Download className="h-4 w-4" />
                Download APK ({DEFAULT_APK_FILENAME})
              </Button>
            </CardContent>
          </Card>

          {/* Right Column: Upload / Replace APK Card */}
          <Card className="lg:col-span-7 h-full flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xs">
            <CardHeader className="pb-3 border-b border-[var(--border-light)] shrink-0">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-[var(--text-primary)]">
                <UploadCloud className="h-4 w-4 text-[var(--teal-dark)]" />
                Upload / Replace Android APK
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 flex-1 flex flex-col justify-between gap-4">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  validateAndSelectApk(e.dataTransfer.files?.[0]);
                }}
                onClick={() => fileInputRef.current?.click()}
                className={cn(
                  "relative flex-1 flex flex-col items-center justify-center min-h-[190px] rounded-xl border-2 border-dashed px-4 py-6 sm:px-6 sm:py-8 text-center transition-colors cursor-pointer",
                  isDragging
                    ? "border-[var(--teal)] bg-[var(--section-teal)]/60"
                    : "border-[var(--border)] bg-[var(--background)]/40 hover:border-[var(--teal)]/60 hover:bg-[var(--section-teal)]/25"
                )}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".apk,application/vnd.android.package-archive"
                  onChange={(e) =>
                    validateAndSelectApk(e.target.files?.[0] ?? null)
                  }
                  className="hidden"
                />
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--section-teal)] text-[var(--teal-dark)] mb-3">
                  <UploadCloud className="h-6 w-6" />
                </span>
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  {selectedFile
                    ? selectedFile.name
                    : "Drag & drop your Android .apk file here"}
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  {selectedFile
                    ? `${formatBytes(selectedFile.size)} selected • Click to change`
                    : "Or click to browse local builds (.apk only)"}
                </p>
              </div>

              {isUploading && (
                <div className="space-y-1.5 rounded-xl border border-[var(--teal)]/30 bg-[var(--section-teal)]/40 p-3">
                  <div className="flex items-center justify-between text-xs font-semibold text-[var(--teal-dark)]">
                    <span>Uploading APK binary...</span>
                    <span className="tabular-nums">
                      {uploadPercent}% ({formatBytes(uploadLoaded)} /{" "}
                      {formatBytes(uploadTotal)})
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface)]">
                    <div
                      className="h-full bg-[var(--teal-dark)] transition-all duration-150"
                      style={{ width: `${uploadPercent}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 mt-auto">
                {selectedFile && !isUploading && (
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      setSelectedFile(null);
                      if (fileInputRef.current)
                        fileInputRef.current.value = "";
                    }}
                    className="w-full sm:w-auto h-11 rounded-xl"
                  >
                    Clear
                  </Button>
                )}
                <Button
                  type="button"
                  variant="teal"
                  disabled={!selectedFile || isUploading}
                  isLoading={isUploading}
                  onClick={handleUploadClick}
                  className="w-full sm:w-auto h-11 rounded-xl gap-2 font-semibold"
                >
                  <UploadCloud className="h-4 w-4" />
                  {apkInfo.has_apk ? "Replace Live APK" : "Upload APK"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Row 2: iOS Distribution Link + Public Page Preview (Equal Height) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
          {/* iOS Distribution Link Card */}
          <Card className="lg:col-span-6 h-full flex flex-col rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xs">
            <CardHeader className="pb-3 border-b border-[var(--border-light)] shrink-0">
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base font-bold text-[var(--text-primary)]">
                <Smartphone className="h-4 w-4 text-[var(--teal-dark)]" />
                iOS Distribution Link
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 flex-1 flex flex-col justify-center">
              <form onSubmit={handleSaveIosLink} className="space-y-3">
                <div>
                  <FormFieldLabel htmlFor="ios-link-input">
                    TestFlight / App Store URL
                  </FormFieldLabel>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <Input
                      id="ios-link-input"
                      type="url"
                      value={iosUrl}
                      onChange={(e) => setIosUrl(e.target.value)}
                      placeholder={STATIC_IOS_URL}
                      className="h-11 flex-1 min-w-0"
                    />
                    <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => void handleCopyIosUrl()}
                        className="h-11 rounded-xl flex-1 sm:flex-initial justify-center gap-1.5 shrink-0"
                      >
                        {copiedIosLink ? (
                          <>
                            <Check className="h-4 w-4 text-emerald-600" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-4 w-4" />
                            Copy
                          </>
                        )}
                      </Button>
                      <Button
                        type="submit"
                        variant="teal"
                        className="h-11 rounded-xl flex-1 sm:flex-initial justify-center font-semibold shrink-0"
                      >
                        Save iOS URL
                      </Button>
                    </div>
                  </div>
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Public Page Preview Card */}
          <Card className="lg:col-span-6 h-full flex flex-col rounded-2xl border border-[var(--teal)]/30 bg-gradient-to-r from-[var(--section-teal)] to-[var(--surface)] shadow-2xs">
            <CardContent className="p-4 sm:p-5 flex-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--teal-dark)] text-white shadow-2xs">
                  <Globe className="h-5 w-5" />
                </span>
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-[var(--text-primary)]">
                      Public App Download Page
                    </h3>
                    <span className="rounded-md border border-[var(--teal)]/30 bg-white/80 dark:bg-[var(--surface)] px-2 py-0.5 text-[11px] font-mono font-semibold text-[var(--teal-dark)]">
                      /app-download
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    Automatically detects Android vs iOS devices, offers QR
                    code sharing, and displays install instructions.
                  </p>
                </div>
              </div>
              <Link
                href="/app-download"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto shrink-0"
              >
                <Button
                  type="button"
                  variant="teal"
                  className="w-full sm:w-auto h-11 rounded-xl justify-center gap-1.5 font-semibold"
                >
                  <ExternalLink className="h-4 w-4" />
                  Open Public Page
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={confirmReplaceOpen}
        onOpenChange={(open) => {
          if (!open && !isUploading) setConfirmReplaceOpen(false);
        }}
        title="Confirm APK Replacement"
        description={
          selectedFile
            ? `A live APK (${apkInfo.file_name}) is already active. Replace it with "${selectedFile.name}" (${formatBytes(selectedFile.size)})?`
            : "Replace the active live APK?"
        }
        confirmText="Yes, Replace APK"
        cancelText="No, Cancel"
        variant="warning"
        isLoading={isUploading}
        onConfirm={() => void performApkUpload()}
      />
    </div>
  );
}
