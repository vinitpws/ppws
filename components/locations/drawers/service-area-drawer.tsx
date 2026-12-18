import React, { useState, useEffect, useMemo } from "react";
import { Layers, Pencil, Search } from "lucide-react";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerBody,
  DrawerFooter,
  DrawerField,
  DrawerLabel,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { validateWithZod } from "@/lib/validators/form-helper";
import { serviceAreaSchema, type ServiceAreaFormData } from "@/lib/validators/location.schema";
import type { ServiceArea, Area, City, Pincode } from "@/types/location";

interface ServiceAreaDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  serviceArea: ServiceArea | null; // null => Create, ServiceArea => Edit
  defaultValues?: { area_id?: string; name?: string };
  areas: Area[];
  cityMap: Map<string, City>;
  pincodeMap: Map<string, Pincode>;
  onSubmit: (data: ServiceAreaFormData) => Promise<void>;
  isLoading: boolean;
}

export function ServiceAreaDrawer({
  open,
  onOpenChange,
  serviceArea,
  defaultValues,
  areas,
  cityMap,
  pincodeMap,
  onSubmit,
  isLoading,
}: ServiceAreaDrawerProps) {
  const isEditing = Boolean(serviceArea);

  const [formData, setFormData] = useState<ServiceAreaFormData>({
    area_id: "",
    name: "",
    is_active: true,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [areaSearchFilter, setAreaSearchFilter] = useState("");

  useEffect(() => {
    if (serviceArea) {
      setFormData({
        area_id: serviceArea.area_id,
        name: serviceArea.name,
        is_active: serviceArea.is_active ?? serviceArea.isActive ?? true,
      });
    } else {
      setFormData({
        area_id: defaultValues?.area_id || "",
        name: defaultValues?.name || "",
        is_active: true,
      });
    }
    setAreaSearchFilter("");
    setErrors({});
  }, [serviceArea, defaultValues, open]);

  const filteredAreas = useMemo(() => {
    if (!areaSearchFilter.trim()) return areas;
    const q = areaSearchFilter.toLowerCase().trim();
    return areas.filter((a) => {
      const nameMatch = a.name.toLowerCase().includes(q);
      const slugMatch = a.slug?.toLowerCase().includes(q);
      const cityName = cityMap.get(a.city_id)?.name.toLowerCase() || "";
      const cityMatch = cityName.includes(q);
      const pincode = pincodeMap.get(a.pincode_id)?.code.toLowerCase() || "";
      const pincodeMatch = pincode.includes(q);
      return nameMatch || slugMatch || cityMatch || pincodeMatch;
    });
  }, [areas, areaSearchFilter, cityMap, pincodeMap]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateWithZod(serviceAreaSchema, formData);
    if (!result.isValid) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    if (result.data) {
      await onSubmit(result.data);
    }
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent size="md">
        <DrawerHeader>
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-500/20 bg-rose-500/10 text-rose-600 dark:text-rose-400">
              {isEditing ? <Pencil className="h-5 w-5" /> : <Layers className="h-5 w-5" />}
            </div>
            <div>
              <DrawerTitle>
                {isEditing ? "Edit Service Area" : "Add Service Area"}
              </DrawerTitle>
              <DrawerDescription>
                {isEditing ? (
                  <>
                    Update details for{" "}
                    <span className="font-semibold text-[var(--text-primary)]">
                      {serviceArea?.name}
                    </span>
                    .
                  </>
                ) : (
                  "Create a service area mapped to a geographic area."
                )}
              </DrawerDescription>
            </div>
          </div>
        </DrawerHeader>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <DrawerBody className="space-y-5">
            <DrawerField>
              <div className="flex items-center justify-between">
                <DrawerLabel required>Parent Area</DrawerLabel>
                <span className="text-[11px] font-normal text-[var(--text-muted)]">
                  {areas.length} registered
                </span>
              </div>
              <Select
                value={formData.area_id}
                onValueChange={(val) => {
                  setFormData((prev) => ({ ...prev, area_id: val }));
                  if (errors.area_id)
                    setErrors((prev) => ({ ...prev, area_id: "" }));
                }}
              >
                <SelectTrigger size="default" aria-label="Select parent area">
                  <SelectValue placeholder="Search or select parent area..." />
                </SelectTrigger>
                <SelectContent className="max-h-80 w-[320px] overflow-hidden p-0 shadow-2xl sm:w-[420px]">
                  {/* Search Input inside Dropdown */}
                  <div className="sticky top-0 z-20 space-y-1 border-b border-[var(--border)] bg-[var(--surface)] p-2">
                    <div className="relative">
                      <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                      <input
                        type="text"
                        placeholder="Search area, city, pincode..."
                        value={areaSearchFilter}
                        onChange={(e) => setAreaSearchFilter(e.target.value)}
                        className="focus:ring-1.5 w-full rounded-lg border border-[var(--border)] bg-[var(--surface-secondary)] py-1.5 pr-7 pl-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:ring-[var(--primary)] focus:outline-none"
                        onClick={(e) => e.stopPropagation()}
                        onKeyDown={(e) => e.stopPropagation()}
                      />
                      {areaSearchFilter && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setAreaSearchFilter("");
                          }}
                          className="absolute top-1/2 right-2 -translate-y-1/2 px-1 text-[10px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <div className="flex items-center justify-between px-1 text-[10px] text-[var(--text-muted)]">
                      <span>
                        Showing {filteredAreas.length} of {areas.length} areas
                      </span>
                      {areaSearchFilter && (
                        <span className="font-medium text-[var(--primary)]">
                          Filtered
                        </span>
                      )}
                    </div>
                  </div>

                  {/* List Items */}
                  <div className="max-h-56 space-y-0.5 overflow-y-auto p-1">
                    {filteredAreas.length > 0 ? (
                      filteredAreas.map((a) => {
                        const c = cityMap.get(a.city_id);
                        const p = pincodeMap.get(a.pincode_id);
                        return (
                          <SelectItem
                            key={a.id}
                            value={a.id}
                            className="cursor-pointer rounded-lg px-3 py-2 transition-colors"
                          >
                            <div className="flex w-full items-center justify-between gap-2 text-left">
                              <span className="truncate text-xs font-medium text-[var(--text-primary)]">
                                {a.name}
                              </span>
                              <div className="flex shrink-0 items-center gap-1.5 text-[10px] text-[var(--text-muted)]">
                                {c && (
                                  <span className="rounded border border-[var(--border)] bg-[var(--surface-secondary)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
                                    {c.name}
                                  </span>
                                )}
                                {p && (
                                  <span className="rounded border border-[var(--border)] bg-[var(--surface-secondary)] px-1 py-0.5 font-mono text-[10px] font-semibold text-[var(--text-primary)]">
                                    {p.code}
                                  </span>
                                )}
                              </div>
                            </div>
                          </SelectItem>
                        );
                      })
                    ) : (
                      <div className="p-4 text-center text-xs text-[var(--text-muted)]">
                        No matching areas found
                      </div>
                    )}
                  </div>
                </SelectContent>
              </Select>
              {errors.area_id && (
                <p className="text-[11px] font-medium text-red-500">
                  {errors.area_id}
                </p>
              )}
            </DrawerField>

            <DrawerField>
              <DrawerLabel required>Service Area Name</DrawerLabel>
              <Input
                placeholder="e.g. Bapunagar Quick Service Zone"
                value={formData.name}
                onChange={(e) => {
                  setFormData((prev) => ({ ...prev, name: e.target.value }));
                  if (errors.name) setErrors((prev) => ({ ...prev, name: "" }));
                }}
                className="text-xs"
              />
              {errors.name && (
                <p className="text-[11px] font-medium text-red-500">{errors.name}</p>
              )}
            </DrawerField>

            {isEditing && (
              <DrawerField>
                <DrawerLabel>Status</DrawerLabel>
                <Select
                  value={formData.is_active ? "active" : "inactive"}
                  onValueChange={(val) =>
                    setFormData((prev) => ({
                      ...prev,
                      is_active: val === "active",
                    }))
                  }
                >
                  <SelectTrigger aria-label="Service area status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="inactive">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </DrawerField>
            )}
          </DrawerBody>

          <DrawerFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
              className="cursor-pointer text-xs"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              isLoading={isLoading}
              disabled={isLoading}
              className="cursor-pointer bg-[var(--primary)] text-xs font-semibold text-white hover:bg-[var(--primary-hover)]"
            >
              {isEditing ? "Save Changes" : "Add Service Area"}
            </Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
