import React from "react";
import Link from "next/link";
import { ChevronRight, Home } from "lucide-react";

interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function Breadcrumb({
  items,
  homeHref = "/dashboard",
}: {
  items: BreadcrumbItem[];
  homeHref?: string;
}) {
  return (
    <nav
      aria-label="Breadcrumb"
      className="flex items-center space-x-1.5 text-[11px] sm:text-xs text-[var(--text-muted)] select-none overflow-x-auto whitespace-nowrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      <Link
        href={homeHref}
        className="flex items-center shrink-0 hover:text-[var(--text-primary)] transition-colors"
      >
        <Home className="h-3.5 w-3.5" />
      </Link>
      {items.map((item, index) => {
        const isLast = index === items.length - 1;
        return (
          <React.Fragment key={index}>
            <ChevronRight className="h-3 w-3 text-[var(--text-muted)] shrink-0" />
            {item.href && !isLast ? (
              <Link
                href={item.href}
                className="hover:text-[var(--text-primary)] transition-colors truncate max-w-[120px]"
              >
                {item.label}
              </Link>
            ) : (
              <span className="font-semibold text-[var(--text-primary)] truncate max-w-[150px]">
                {item.label}
              </span>
            )}
          </React.Fragment>
        );
      })}
    </nav>
  );
}
