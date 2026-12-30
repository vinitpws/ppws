import React from "react";
import { Breadcrumb } from "./breadcrumb";

interface PageHeaderProps {
  title: string;
  description?: string;
  badge?: React.ReactNode;
  backButton?: React.ReactNode;
  actions?: React.ReactNode;
  breadcrumbs?: { label: string; href?: string }[];
  breadcrumbHomeHref?: string;
}

export function PageHeader({
  title,
  description,
  badge,
  backButton,
  actions,
  breadcrumbs,
  breadcrumbHomeHref,
}: PageHeaderProps) {
  return (
    <div className="w-full min-w-0 flex flex-col gap-2.5 sm:gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 sm:px-5 sm:py-4 2xl:px-6 2xl:py-5">
      {breadcrumbs && (
        <Breadcrumb items={breadcrumbs} homeHref={breadcrumbHomeHref} />
      )}
      <div className="flex flex-col md:flex-row md:flex-wrap lg:flex-nowrap md:items-center md:justify-between gap-2.5 sm:gap-4 min-w-0">
        <div className="flex flex-col items-start sm:flex-row sm:items-center gap-2.5 sm:gap-3.5 min-w-0 flex-1">
          {backButton && <div className="shrink-0">{backButton}</div>}
          <div className="min-w-0 w-full sm:w-auto">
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
        </div>
        {actions && (
          <div className="w-full md:w-auto flex flex-wrap lg:flex-nowrap items-center justify-end gap-1.5 sm:gap-2 min-w-0 max-w-full">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}
