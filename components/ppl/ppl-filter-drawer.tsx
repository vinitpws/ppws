"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerField,
  DrawerFooter,
  DrawerHeader,
  DrawerLabel,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DatePicker } from "@/components/ui/date-picker";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useInfinitePplUsersQuery } from "@/queries/ppl/ppl.queries";
import { useDebounce } from "@/hooks/use-debounce";
import { PplUserItem } from "@/types/ppl";
import { Check, Loader2, Search, UserCheck, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type DatePreset = "all" | "today" | "yesterday" | "tomorrow" | "custom";

export interface PplDrawerFilters {
  user_uuid: string;
  user_name: string;
  datePreset: DatePreset;
  from_date: string;
  to_date: string;
}

interface PplFilterDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: PplDrawerFilters;
  onApply: (next: PplDrawerFilters) => void;
  onReset: () => void;
  canSelectRm?: boolean;
}

function formatIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function resolvePresetDates(preset: DatePreset): {
  from_date: string;
  to_date: string;
} {
  const now = new Date();
  if (preset === "today") {
    const d = formatIsoDate(now);
    return { from_date: d, to_date: d };
  }
  if (preset === "yesterday") {
    const y = new Date(now);
    y.setDate(y.getDate() - 1);
    const d = formatIsoDate(y);
    return { from_date: d, to_date: d };
  }
  if (preset === "tomorrow") {
    const t = new Date(now);
    t.setDate(t.getDate() + 1);
    const d = formatIsoDate(t);
    return { from_date: d, to_date: d };
  }
  return { from_date: "", to_date: "" };
}

export function PplFilterDrawer({
  open,
  onOpenChange,
  value,
  onApply,
  onReset,
  canSelectRm = true,
}: PplFilterDrawerProps) {
  const [draft, setDraft] = useState<PplDrawerFilters>(value);
  const [rmSearch, setRmSearch] = useState("");
  const debouncedRmSearch = useDebounce(rmSearch.trim(), 450);

  useEffect(() => {
    if (open) {
      setDraft(value);
    }
  }, [open, value]);

  const {
    data,
    isLoading,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
  } = useInfinitePplUsersQuery(debouncedRmSearch, open && canSelectRm);

  const users: PplUserItem[] = useMemo(
    () => data?.pages.flatMap((page) => page.users) ?? [],
    [data]
  );

  const handlePresetChange = (preset: DatePreset) => {
    if (preset === "custom") {
      setDraft((prev) => ({ ...prev, datePreset: "custom" }));
      return;
    }
    const { from_date, to_date } = resolvePresetDates(preset);
    setDraft((prev) => ({
      ...prev,
      datePreset: preset,
      from_date,
      to_date,
    }));
  };

  const handleApply = () => {
    onApply(draft);
    onOpenChange(false);
  };

  const handleReset = () => {
    onReset();
    setRmSearch("");
    onOpenChange(false);
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent side="right" size="lg">
        <DrawerHeader>
          <DrawerTitle>Filter PPL Prospects</DrawerTitle>
          <DrawerDescription>
            Filter prospects by assigned Relationship Manager or date range.
          </DrawerDescription>
        </DrawerHeader>

        <DrawerBody>
          {/* PPL RM / User Searchable Infinite-Scroll Selector (Admin / Leader only) */}
          {canSelectRm && (
          <DrawerField>
            <div className="flex items-center justify-between">
              <DrawerLabel>Assigned PPL RM / User</DrawerLabel>
              {draft.user_uuid && (
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      user_uuid: "",
                      user_name: "",
                    }))
                  }
                  className="text-[11px] font-semibold text-[var(--primary)] hover:underline cursor-pointer"
                >
                  Clear RM
                </button>
              )}
            </div>

            {draft.user_uuid && (
              <div className="flex items-center justify-between rounded-lg border border-[var(--teal)] bg-[var(--section-teal)] px-3 py-2 text-xs text-[var(--teal-dark)]">
                <span className="flex items-center gap-2 font-semibold truncate">
                  <UserCheck className="h-3.5 w-3.5 shrink-0" />
                  Selected: {draft.user_name || draft.user_uuid}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      user_uuid: "",
                      user_name: "",
                    }))
                  }
                  className="ml-2 rounded p-0.5 hover:bg-white/60 cursor-pointer"
                  aria-label="Remove selected RM"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <Input
              type="text"
              placeholder="Search RM by name, email, or employee code..."
              value={rmSearch}
              onChange={(e) => setRmSearch(e.target.value)}
              leftIcon={<Search className="h-4 w-4 text-[var(--text-muted)]" />}
              rightIcon={
                rmSearch ? (
                  <button
                    type="button"
                    onClick={() => setRmSearch("")}
                    className="p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    aria-label="Clear RM search"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : null
              }
            />

            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
              <div className="max-h-56 overflow-y-auto divide-y divide-[var(--border-light)]">
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      user_uuid: "",
                      user_name: "",
                    }))
                  }
                  className={cn(
                    "flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs transition-colors cursor-pointer",
                    !draft.user_uuid
                      ? "bg-[var(--teal-light)] text-[var(--teal-dark)] font-semibold"
                      : "text-[var(--text-primary)] hover:bg-[var(--table-row-hover)]"
                  )}
                >
                  <span>All Assigned RMs</span>
                  {!draft.user_uuid && <Check className="h-3.5 w-3.5" />}
                </button>

                {isLoading ? (
                  <div className="flex items-center justify-center gap-2 py-6 text-xs text-[var(--text-secondary)]">
                    <Loader2 className="h-4 w-4 animate-spin text-[var(--teal)]" />
                    Loading RMs...
                  </div>
                ) : users.length === 0 ? (
                  <div className="py-6 text-center text-xs text-[var(--text-secondary)]">
                    No matching RMs found.
                  </div>
                ) : (
                  users.map((u) => {
                    const isSelected = draft.user_uuid === u.uuid;
                    return (
                      <button
                        key={u.uuid}
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            user_uuid: u.uuid,
                            user_name: u.name,
                          }))
                        }
                        className={cn(
                          "flex w-full items-center justify-between px-3.5 py-2.5 text-left transition-colors cursor-pointer",
                          isSelected
                            ? "bg-[var(--teal-light)] text-[var(--teal-dark)]"
                            : "hover:bg-[var(--table-row-hover)]"
                        )}
                      >
                        <div className="min-w-0 pr-2">
                          <p className="text-xs font-semibold truncate">
                            {u.name}
                          </p>
                          {(u.emp_code || u.email || u.branch) && (
                            <p className="text-[11px] text-[var(--text-secondary)] truncate">
                              {[u.emp_code, u.branch, u.email]
                                .filter(Boolean)
                                .join(" • ")}
                            </p>
                          )}
                        </div>
                        {isSelected && (
                          <Check className="h-4 w-4 shrink-0 text-[var(--teal-dark)]" />
                        )}
                      </button>
                    );
                  })
                )}
              </div>

              {hasNextPage && (
                <div className="border-t border-[var(--border)] bg-[var(--surface-secondary)] p-2 text-center">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => void fetchNextPage()}
                    isLoading={isFetchingNextPage}
                    className="w-full h-8 text-xs"
                  >
                    Load More RMs
                  </Button>
                </div>
              )}
            </div>
          </DrawerField>
          )}

          {/* Date Preset Selector */}
          <DrawerField>
            <DrawerLabel>Date Filter Preset</DrawerLabel>
            <Select
              value={draft.datePreset}
              onValueChange={(val) => handlePresetChange(val as DatePreset)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select date range..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Dates</SelectItem>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="yesterday">Yesterday</SelectItem>
                <SelectItem value="tomorrow">Tomorrow</SelectItem>
                <SelectItem value="custom">Custom From / To Range</SelectItem>
              </SelectContent>
            </Select>
          </DrawerField>

          {/* Custom Date Range Inputs */}
          {draft.datePreset !== "all" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <DrawerField>
                <DrawerLabel>From Date</DrawerLabel>
                <DatePicker
                  value={draft.from_date}
                  onChange={(from_date) =>
                    setDraft((prev) => ({
                      ...prev,
                      datePreset: "custom",
                      from_date,
                    }))
                  }
                  className="h-10"
                />
              </DrawerField>
              <DrawerField>
                <DrawerLabel>To Date</DrawerLabel>
                <DatePicker
                  value={draft.to_date}
                  minDate={draft.from_date || undefined}
                  onChange={(to_date) =>
                    setDraft((prev) => ({
                      ...prev,
                      datePreset: "custom",
                      to_date,
                    }))
                  }
                  className="h-10"
                />
              </DrawerField>
            </div>
          )}
        </DrawerBody>

        <DrawerFooter className="grid grid-cols-2 sm:flex sm:flex-row sm:justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            onClick={handleReset}
            className="w-full sm:w-auto"
          >
            Reset
          </Button>
          <Button
            type="button"
            variant="teal"
            onClick={handleApply}
            className="w-full sm:w-auto"
          >
            Apply Filters
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
