"use client";

import React, { useState } from "react";
import { isPdfFileUrl } from "@/components/policy/gc/steps/gc-file-upload-field";
import { copyPolicyText } from "@/helpers/policy.helper";
import {
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  Eye,
  FileText,
} from "lucide-react";

export interface GcDocumentPreviewCardProps {
  title: string;
  badge: string;
  iconType?: "check" | "card" | "doc";
  numberLabel?: string;
  numberValue?: string;
  copyLabel?: string;
  imageUrl?: string | null;
  onPreview: (url: string, title: string) => void;
  brand?: "gc" | "bajaj";
}

export function GcDocumentPreviewCard({
  title,
  badge,
  iconType = "check",
  numberLabel,
  numberValue,
  copyLabel,
  imageUrl,
  onPreview,
  brand = "gc",
}: GcDocumentPreviewCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const cleanUrl = String(imageUrl || "").trim();
  const isPdf = Boolean(cleanUrl && isPdfFileUrl(cleanUrl));
  const isBajaj = brand === "bajaj";

  const iconColor = isBajaj ? "text-[#0277BD]" : "text-[#C83E4D]";
  const hoverBorder = isBajaj
    ? "hover:border-[#0277BD]/40"
    : "hover:border-[#C83E4D]/40";
  const badgeClasses = isBajaj
    ? "border-[#0277BD]/25 bg-[#EAF3FA] text-[#01579B] dark:border-sky-800/60 dark:bg-sky-950/35 dark:text-sky-300"
    : "border-[#C83E4D]/25 bg-[#FDF2F4] text-[#A32937] dark:border-rose-800/60 dark:bg-rose-950/35 dark:text-rose-300";
  const hoverText = isBajaj ? "hover:text-[#0277BD]" : "hover:text-[#C83E4D]";
  const pdfLinkClasses = isBajaj
    ? "text-[#0277BD] hover:bg-[#EAF3FA]/60"
    : "text-[#C83E4D] hover:bg-[#FDF2F4]/60";
  const viewBtnClasses = isBajaj
    ? "text-[#0277BD] dark:text-sky-300"
    : "text-[#C83E4D] dark:text-rose-300";

  return (
    <div className={`rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 flex flex-col justify-between gap-2.5 shadow-2xs transition-colors ${hoverBorder}`}>
      {/* Card Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          {iconType === "card" ? (
            <CreditCard className={`h-4 w-4 shrink-0 ${iconColor}`} />
          ) : iconType === "doc" ? (
            <FileText className={`h-4 w-4 shrink-0 ${iconColor}`} />
          ) : (
            <CheckCircle2 className={`h-4 w-4 shrink-0 ${iconColor}`} />
          )}
          <span className="truncate text-xs font-bold text-[var(--text-primary)]">
            {title}
          </span>
        </div>
        <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${badgeClasses}`}>
          {badge}
        </span>
      </div>

      {/* Document / Reference Number + Copy */}
      {numberLabel && (
        <div className="flex items-center justify-between gap-2 rounded-lg bg-[var(--background)] px-2.5 py-1.5 text-[11px]">
          <div className="min-w-0 truncate">
            <span className="font-semibold text-[var(--text-muted)] mr-1.5">
              {numberLabel}:
            </span>
            <span className="font-mono font-bold text-[var(--text-primary)]">
              {numberValue || "—"}
            </span>
          </div>
          {numberValue && numberValue !== "—" && (
            <button
              type="button"
              onClick={() =>
                void copyPolicyText(
                  numberValue.replace(/\s+/g, ""),
                  copyLabel || numberLabel
                )
              }
              className={`shrink-0 rounded p-1 text-[var(--text-muted)] hover:bg-[var(--surface)] ${hoverText} cursor-pointer`}
              title={`Copy ${copyLabel || numberLabel}`}
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Visual Image Preview Box */}
      {cleanUrl ? (
        isPdf || imgFailed ? (
          <a
            href={cleanUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`flex h-32 w-full flex-col items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--background)] transition ${pdfLinkClasses}`}
          >
            <FileText className="h-8 w-8" />
            <span className="text-[11px] font-bold uppercase">
              {isPdf ? "Open PDF Document" : "Open Uploaded File"}
            </span>
          </a>
        ) : (
          <button
            type="button"
            onClick={() => onPreview(cleanUrl, title)}
            className="group relative h-32 w-full overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--background)] cursor-pointer"
            title={`Preview ${title}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={cleanUrl}
              alt={title}
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
            />
            <span className="absolute inset-0 flex items-center justify-center bg-black/25 opacity-0 transition-opacity group-hover:opacity-100">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/75 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white shadow">
                <Eye className="h-3.5 w-3.5" />
                Preview
              </span>
            </span>
          </button>
        )
      ) : (
        <div className="flex h-32 w-full flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-[var(--border)] bg-[var(--background)] text-[var(--text-muted)]">
          <FileText className="h-6 w-6 opacity-50" />
          <span className="text-[11px] font-medium">Not Uploaded</span>
        </div>
      )}

      {/* Footer Actions */}
      <div className="flex items-center justify-between pt-0.5 text-[11px] font-semibold">
        {cleanUrl ? (
          <>
            <button
              type="button"
              onClick={() => onPreview(cleanUrl, title)}
              className={`inline-flex items-center gap-1 hover:underline cursor-pointer ${viewBtnClasses}`}
            >
              <Eye className="h-3.5 w-3.5" />
              View Image
            </button>
            <a
              href={cleanUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <ExternalLink className="h-3 w-3" />
              Open
            </a>
          </>
        ) : (
          <span className="text-[var(--text-muted)]">No file available</span>
        )}
      </div>
    </div>
  );
}
