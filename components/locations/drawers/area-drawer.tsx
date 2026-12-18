import React, { useState, useEffect } from "react";
import { Navigation, Pencil } from "lucide-react";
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
import { areaSchema, type AreaFormData } from "@/lib/validators/location.schema";
import { slugify } from "../location.utils";
import type { Area, City, Pincode } from "@/types/location";

interface AreaDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  area: Area | null; // null => Create, Area => Edit
  cities: City[];
  pincodes: Pincode[];
  onSubmit: (data: AreaFormData) => Promise<void>;
  isLoading: boolean;
}

export function AreaDrawer({
  open,
  onOpenChange,
  area,
  cities,
  pincodes,
  onSubmit,
  isLoading,
}: AreaDrawerProps) {
  const isEditing = Boolean(area);

  const [formData, setFormData] = useState<AreaFormData>({
    city_id: "",
    pincode_id: "",
    name: "",
    slug: "",
    latitude: "",
    longitude: "",
    is_active: true,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (area) {
      setFormData({
        city_id: area.city_id,
        pincode_id: area.pincode_id,
        name: area.name,
        slug: area.slug,
        latitude: area.latitude || "",
        longitude: area.longitude || "",
        is_active: area.is_active ?? area.isActive ?? true,
      });
    } else {
      setFormData({
        city_id: "",
        pincode_id: "",
        name: "",
        slug: "",
        latitude: "",
        longitude: "",
        is_active: true,
      });
    }
    setErrors({});
  }, [area, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateWithZod(areaSchema, formData);
    if (!result.isValid) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    if (result.data) {
      await onSubmit(result.data);
    }
  };

  const handleNameChange = (name: string) => {
    setFormData((prev) => {
      const next = { ...prev, name };
      // Auto-generate slug only if not editing or slug matches old slugified name
      if (!isEditing || !prev.slug) {
        next.slug = slugify(name);
      }
      return next;
    });
    if (errors.name) setErrors((prev) => ({ ...prev, name: "" }));
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent size="xl">
        <DrawerHeader>
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-violet-500/20 bg-violet-500/10 text-violet-600 dark:text-violet-400">
              {isEditing ? <Pencil className="h-5 w-5" /> : <Navigation className="h-5 w-5" />}
            </div>
            <div>
              <DrawerTitle>{isEditing ? "Edit Area" : "Add Area"}</DrawerTitle>
              <DrawerDescription>
                {isEditing ? (
                  <>
                    Update details for{" "}
                    <span className="font-semibold text-[var(--text-primary)]">
                      {area?.name}
                    </span>
                    .
                  </>
                ) : (
                  "Define a delivery boundary area with coordinates and slug."
                )}
              </DrawerDescription>
            </div>
          </div>
        </DrawerHeader>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <DrawerBody className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <DrawerField>
                <DrawerLabel required>City</DrawerLabel>
                <Select
                  value={formData.city_id}
                  onValueChange={(val) => {
                    setFormData((prev) => ({ ...prev, city_id: val }));
                    if (errors.city_id)
                      setErrors((prev) => ({ ...prev, city_id: "" }));
                  }}
                >
                  <SelectTrigger disabled={isEditing} aria-label="Select city">
                    <SelectValue placeholder="Select a city" />
                  </SelectTrigger>
                  <SelectContent className="max-h-56">
                    {cities.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.city_id && (
                  <p className="text-[11px] font-medium text-red-500">
                    {errors.city_id}
                  </p>
                )}
              </DrawerField>

              <DrawerField>
                <DrawerLabel required>Pincode</DrawerLabel>
                <Select
                  value={formData.pincode_id}
                  onValueChange={(val) => {
                    setFormData((prev) => ({ ...prev, pincode_id: val }));
                    if (errors.pincode_id)
                      setErrors((prev) => ({ ...prev, pincode_id: "" }));
                  }}
                >
                  <SelectTrigger disabled={isEditing} aria-label="Select pincode">
                    <SelectValue placeholder="Select a pincode" />
                  </SelectTrigger>
                  <SelectContent className="max-h-56">
                    {pincodes.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.code}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.pincode_id && (
                  <p className="text-[11px] font-medium text-red-500">
                    {errors.pincode_id}
                  </p>
                )}
              </DrawerField>
            </div>

            <DrawerField>
              <DrawerLabel required>Area Name</DrawerLabel>
              <Input
                placeholder="e.g. 132 Feet Ring Road"
                value={formData.name}
                onChange={(e) => handleNameChange(e.target.value)}
                className="text-xs"
              />
              {errors.name && (
                <p className="text-[11px] font-medium text-red-500">{errors.name}</p>
              )}
            </DrawerField>

            <DrawerField>
              <DrawerLabel required>URL Slug</DrawerLabel>
              <Input
                placeholder="e.g. 132-feet-ring-road"
                value={formData.slug}
                onChange={(e) => {
                  setFormData((prev) => ({ ...prev, slug: e.target.value }));
                  if (errors.slug) setErrors((prev) => ({ ...prev, slug: "" }));
                }}
                className="font-mono text-xs"
              />
              {errors.slug && (
                <p className="text-[11px] font-medium text-red-500">{errors.slug}</p>
              )}
            </DrawerField>

            <div className="grid grid-cols-2 gap-4">
              <DrawerField>
                <DrawerLabel>Latitude</DrawerLabel>
                <Input
                  placeholder="e.g. 23.05500000"
                  value={formData.latitude}
                  onChange={(e) => {
                    setFormData((prev) => ({ ...prev, latitude: e.target.value }));
                    if (errors.latitude)
                      setErrors((prev) => ({ ...prev, latitude: "" }));
                  }}
                  className="font-mono text-xs"
                />
                {errors.latitude && (
                  <p className="text-[11px] font-medium text-red-500">
                    {errors.latitude}
                  </p>
                )}
              </DrawerField>

              <DrawerField>
                <DrawerLabel>Longitude</DrawerLabel>
                <Input
                  placeholder="e.g. 72.54500000"
                  value={formData.longitude}
                  onChange={(e) => {
                    setFormData((prev) => ({
                      ...prev,
                      longitude: e.target.value,
                    }));
                    if (errors.longitude)
                      setErrors((prev) => ({ ...prev, longitude: "" }));
                  }}
                  className="font-mono text-xs"
                />
                {errors.longitude && (
                  <p className="text-[11px] font-medium text-red-500">
                    {errors.longitude}
                  </p>
                )}
              </DrawerField>
            </div>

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
                  <SelectTrigger aria-label="Area status">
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
              {isEditing ? "Save Changes" : "Add Area"}
            </Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
