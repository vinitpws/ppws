"use client";

import React, { useEffect, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import type { DataTableFeatures } from "@/components/ui/data-table/data-table-features";
import {
  SortableHeader,
  StatusToggleCell,
  TableActionButtons,
  TagBadge,
} from "@/components/ui/data-table/table-primitives";
import { formatDate } from "@/lib/formatters/date";
import type { CompanyItem, CompanyStatus } from "@/types/company";
import { Building2 } from "lucide-react";

export const COMPANY_COLUMN_DEFS: {
  id: string;
  label: string;
  defaultVisible: boolean;
}[] = [
    { id: "sr_no", label: "Sr. No.", defaultVisible: true },
    { id: "company_logo", label: "Company Logo", defaultVisible: true },
    { id: "insurance_company_name", label: "Company Name", defaultVisible: true },
    { id: "helpline_no", label: "Helpline Number", defaultVisible: true },
    { id: "city", label: "City", defaultVisible: true },
    { id: "status", label: "Status", defaultVisible: true },
    { id: "email", label: "Email", defaultVisible: false },
    { id: "short_name", label: "Short Name", defaultVisible: false },
    { id: "insurance_type", label: "Insurance Type", defaultVisible: false },
    { id: "ado_code", label: "ADO Code", defaultVisible: false },
    { id: "zone_head", label: "Zone Head Name", defaultVisible: false },
    { id: "zone_head_mobile", label: "Zone Head Mobile", defaultVisible: false },
    { id: "zone_head_email", label: "Zone Head Email", defaultVisible: false },
    { id: "state", label: "State", defaultVisible: false },
    { id: "pincode", label: "Pincode", defaultVisible: false },
    { id: "address_line1", label: "Address Line 1", defaultVisible: false },
    { id: "address_line2", label: "Address Line 2", defaultVisible: false },
    { id: "created_at", label: "Created At", defaultVisible: false },
  ];

export const COMPANY_INITIAL_VISIBILITY: Record<string, boolean> =
  COMPANY_COLUMN_DEFS.reduce<Record<string, boolean>>((acc, col) => {
    acc[col.id] = col.defaultVisible;
    return acc;
  }, {});

export function CompanyLogoBox({
  logoUrl,
  name,
  shortName,
}: {
  logoUrl?: string;
  name: string;
  shortName?: string;
}) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [logoUrl]);

  if (logoUrl && !hasError) {
    return (
      <div className="mx-auto flex h-20 w-44 items-center justify-center overflow-hidden rounded-lg border border-[var(--border)] bg-white p-2 dark:bg-slate-900/60">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={logoUrl}
          alt={name || "Company logo"}
          loading="lazy"
          onError={() => setHasError(true)}
          className="h-full w-full object-contain"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto flex h-20 w-44 items-center justify-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--section-teal)] px-3 text-[var(--teal-dark)]">
      <Building2 className="h-4 w-4 shrink-0" />
      <span className="truncate text-xs font-medium uppercase tracking-wide">
        {name || shortName || "LOGO"}
      </span>
    </div>
  );
}

export function getCompanyColumns({
  pageIndex = 0,
  pageSize = 10,
  pendingStatusId,
  onStatusToggle,
  onPreview,
  onEdit,
  onPrefetch,
}: {
  pageIndex?: number;
  pageSize?: number;
  pendingStatusId: string | null;
  onStatusToggle: (company: CompanyItem, nextStatus: CompanyStatus) => void;
  onPreview: (company: CompanyItem) => void;
  onEdit: (company: CompanyItem) => void;
  onPrefetch: (uuid: string) => void;
}): ColumnDef<DataTableFeatures, CompanyItem, any>[] {
  return [
    {
      id: "sr_no",
      header: "Sr. No.",
      cell: ({ row }) => (
        <span className="inline-block min-w-[32px] text-xs font-medium text-[var(--text-secondary)] tabular-nums">
          {pageIndex * pageSize + row.index + 1}
        </span>
      ),
    },
    {
      id: "company_logo",
      accessorKey: "company_logo",
      enableSorting: false,
      header: "Company Logo",
      cell: ({ row }) => (
        <CompanyLogoBox
          logoUrl={row.original.company_logo}
          name={row.original.insurance_company_name}
          shortName={row.original.short_name}
        />
      ),
    },
    {
      id: "insurance_company_name",
      accessorKey: "insurance_company_name",
      header: ({ column }) => (
        <SortableHeader
          label="Company Name"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        />
      ),
      cell: ({ row }) => (
        <div className="min-w-[140px] 2xl:min-w-[175px] text-center space-y-1">
          <p className="font-medium text-[var(--text-primary)]">
            {row.original.insurance_company_name || "—"}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {row.original.short_name && (
              <TagBadge tone="teal">{row.original.short_name}</TagBadge>
            )}
            {row.original.insurance_type && (
              <TagBadge tone="neutral">{row.original.insurance_type}</TagBadge>
            )}
          </div>
        </div>
      ),
    },
    {
      id: "helpline_no",
      accessorKey: "helpline_no",
      header: "Helpline Number",
      cell: ({ row }) =>
        row.original.helpline_no ? (
          <TagBadge tone="blue">{row.original.helpline_no}</TagBadge>
        ) : (
          <span className="text-xs text-[var(--text-muted)]">—</span>
        ),
    },
    {
      id: "city",
      accessorKey: "city",
      header: ({ column }) => (
        <SortableHeader
          label="City"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        />
      ),
      cell: ({ row }) => (
        <TagBadge tone="neutral">{row.original.city || "—"}</TagBadge>
      ),
    },
    {
      id: "status",
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <StatusToggleCell
          status={row.original.status}
          isBusy={pendingStatusId === row.original.uuid}
          onToggle={(next) => onStatusToggle(row.original, next)}
        />
      ),
    },
    {
      id: "email",
      accessorKey: "email",
      header: "Email",
      cell: ({ row }) => (
        <span className="text-xs text-[var(--text-body)]">
          {row.original.email || "—"}
        </span>
      ),
    },
    {
      id: "short_name",
      accessorKey: "short_name",
      header: "Short Name",
      cell: ({ row }) => (
        <TagBadge tone="teal" mono>
          {row.original.short_name || "—"}
        </TagBadge>
      ),
    },
    {
      id: "insurance_type",
      accessorKey: "insurance_type",
      header: "Insurance Type",
      cell: ({ row }) => (
        <TagBadge tone="blue">{row.original.insurance_type || "—"}</TagBadge>
      ),
    },
    {
      id: "ado_code",
      accessorKey: "ado_code",
      header: "ADO Code",
      cell: ({ row }) => (
        <TagBadge tone="neutral" mono>
          {row.original.ado_code || "—"}
        </TagBadge>
      ),
    },
    {
      id: "zone_head",
      accessorKey: "zone_head",
      header: "Zone Head Name",
      cell: ({ row }) => (
        <span className="text-xs font-medium text-[var(--text-primary)]">
          {row.original.zone_head || "—"}
        </span>
      ),
    },
    {
      id: "zone_head_mobile",
      accessorKey: "zone_head_mobile",
      header: "Zone Head Mobile",
      cell: ({ row }) => (
        <span className="text-xs text-[var(--text-body)]">
          {row.original.zone_head_mobile || "—"}
        </span>
      ),
    },
    {
      id: "zone_head_email",
      accessorKey: "zone_head_email",
      header: "Zone Head Email",
      cell: ({ row }) => (
        <span className="text-xs text-[var(--text-body)]">
          {row.original.zone_head_email || "—"}
        </span>
      ),
    },
    {
      id: "state",
      accessorKey: "state",
      header: "State",
      cell: ({ row }) => (
        <span className="text-xs text-[var(--text-body)]">
          {row.original.state || "—"}
        </span>
      ),
    },
    {
      id: "pincode",
      accessorKey: "pincode",
      header: "Pincode",
      cell: ({ row }) => (
        <span className="font-mono text-xs text-[var(--text-body)]">
          {row.original.pincode || "—"}
        </span>
      ),
    },
    {
      id: "address_line1",
      accessorKey: "address_line1",
      header: "Address Line 1",
      cell: ({ row }) => (
        <span className="text-xs text-[var(--text-body)] max-w-[180px] truncate block mx-auto">
          {row.original.address_line1 || "—"}
        </span>
      ),
    },
    {
      id: "address_line2",
      accessorKey: "address_line2",
      header: "Address Line 2",
      cell: ({ row }) => (
        <span className="text-xs text-[var(--text-body)] max-w-[180px] truncate block mx-auto">
          {row.original.address_line2 || "—"}
        </span>
      ),
    },
    {
      id: "created_at",
      accessorKey: "created_at",
      header: "Created At",
      cell: ({ row }) => (
        <span className="text-xs text-[var(--text-secondary)] whitespace-nowrap">
          {formatDate(row.original.created_at, "short")}
        </span>
      ),
    },
    {
      id: "actions",
      header: () => <span className="block text-center">Actions</span>,
      cell: ({ row }) => (
        <TableActionButtons
          onPreview={() => onPreview(row.original)}
          onEdit={() => onEdit(row.original)}
          onEditHover={() => onPrefetch(row.original.uuid)}
        />
      ),
    },
  ];
}
