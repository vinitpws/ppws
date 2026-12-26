import React from "react";
import { Breadcrumb } from "./breadcrumb";

interface PageHeaderProps {
  title: string;
  description?: string;
  badge?: React.ReactNode;
  actions?: React.ReactNode;
  breadcrumbs?: { label: string; href?: string }[];
  breadcrumbHomeHref?: string;
}

export function PageHeader({
  title,
  description,
  badge,
  actions,
  breadcrumbs,
  breadcrumbHomeHref,
}: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-2.5 sm:gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 sm:px-5 sm:py-4 2xl:px-6 2xl:py-5">
      {breadcrumbs && (
        <Breadcrumb items={breadcrumbs} homeHref={breadcrumbHomeHref} />
      )}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <h1 className="text-lg sm:text-xl 2xl:text-2xl font-bold tracking-tight text-[var(--text-primary)] leading-snug">
              {title}
            </h1>
            {badge}
          </div>
          {description && (
            <p className="mt-0.5 sm:mt-1 text-[11px] sm:text-xs text-[var(--text-secondary)] leading-relaxed">
              {description}
            </p>
          )}
        </div>
        {actions && (
          <div className="w-full sm:w-auto flex flex-nowrap items-center justify-end gap-1.5 sm:gap-2.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden shrink-0">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}
