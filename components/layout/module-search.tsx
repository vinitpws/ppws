"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAtom } from "jotai";
import { Search, X, ArrowRight } from "lucide-react";
import { globalSearchQueryAtom } from "@/stores/search-atom";
import { searchSidebarModules } from "@/lib/constants/navigation";
import { useAuth } from "@/hooks/use-auth";
import { SystemRole } from "@/lib/constants/roles";
import { cn } from "@/lib/utils";

interface ModuleSearchProps {
  className?: string;
}

/**
 * Live module search box for the header that searches all left-sidebar modules
 * by name, section, route, or acronym (e.g. "qq", "cmp", "rp") and navigates on select.
 */
export function ModuleSearch({ className }: ModuleSearchProps) {
  const router = useRouter();
  const { user, role } = useAuth();
  const currentRoles = useMemo(
    () =>
      user?.roles && user.roles.length > 0
        ? user.roles
        : [role || SystemRole.ADMIN],
    [user?.roles, role]
  );

  const [query, setQuery] = useAtom(globalSearchQueryAtom);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(
    () => searchSidebarModules(query, currentRoles).slice(0, 10),
    [query, currentRoles]
  );

  // Reset highlighted index when results change
  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  // Global Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        setIsOpen(true);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (href: string) => {
    setIsOpen(false);
    setQuery("");
    router.push(href);
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen && (e.key === "ArrowDown" || e.key === "Enter")) {
      setIsOpen(true);
      return;
    }
    if (e.key === "Escape") {
      setIsOpen(false);
      inputRef.current?.blur();
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) =>
        results.length > 0 ? (prev + 1) % results.length : 0
      );
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        results.length > 0 ? (prev - 1 + results.length) % results.length : 0
      );
    } else if (e.key === "Enter" && results[activeIndex]) {
      e.preventDefault();
      handleSelect(results[activeIndex].href);
    }
  };

  return (
    <div ref={containerRef} className={cn("relative w-full", className)}>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)] pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-expanded={isOpen}
          aria-label="Search modules"
          placeholder="Search modules (e.g. Policy, QQ, RP)..."
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onKeyDown={handleInputKeyDown}
          className="h-9 w-full rounded-lg border border-[var(--input-border)] bg-[var(--background)] pl-9 pr-14 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:bg-[var(--surface)] focus:border-[var(--focus-border)] focus:ring-2 focus:ring-[var(--focus-border)]/20 transition-all"
        />

        {query ? (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : (
          <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 hidden md:inline-flex items-center rounded border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 text-[10px] font-mono text-[var(--text-secondary)]">
            ⌘K
          </kbd>
        )}
      </div>

      {/* Live Module Results Dropdown */}
      {isOpen && (
        <div className="absolute left-0 mt-2 w-full min-w-[300px] sm:w-[380px] overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-xl z-50 animate-in fade-in-0 zoom-in-95 duration-150">
          <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface-secondary)] px-3.5 py-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-primary)]">
              {query.trim() ? "Matching Modules" : "Quick Module Jump"}
            </span>
            <span className="text-[11px] text-[var(--text-secondary)]">
              {results.length} {results.length === 1 ? "result" : "results"}
            </span>
          </div>

          <div className="max-h-80 overflow-y-auto p-1.5 space-y-0.5">
            {results.length === 0 ? (
              <div className="px-4 py-6 text-center">
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                  No module found for &ldquo;{query}&rdquo;
                </p>
                <p className="text-[11px] text-[var(--text-secondary)] mt-1">
                  Try keywords like Branch, Policy, Claim, or acronyms like QQ,
                  RP, CMP.
                </p>
              </div>
            ) : (
              results.map((item, idx) => {
                const Icon = item.icon;
                const isSelected = idx === activeIndex;
                return (
                  <button
                    key={item.href}
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => handleSelect(item.href)}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition-colors cursor-pointer",
                      isSelected
                        ? "bg-[var(--teal-light)] text-[var(--teal-dark)]"
                        : "text-[var(--text-primary)] hover:bg-[var(--surface-hover)]"
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={cn(
                          "flex h-7 w-7 shrink-0 items-center justify-center rounded-md",
                          isSelected
                            ? "bg-white text-[var(--teal-dark)]"
                            : "bg-[var(--section-blue)] text-[var(--primary)]"
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate">
                          {item.title}
                        </p>
                        <p className="text-[10.5px] text-[var(--text-secondary)] truncate">
                          {item.section} &bull; {item.href}
                        </p>
                      </div>
                    </div>
                    <ArrowRight
                      className={cn(
                        "h-3.5 w-3.5 shrink-0 transition-opacity",
                        isSelected ? "opacity-100" : "opacity-0"
                      )}
                    />
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
