import React, { useState, useEffect } from "react";
import { Globe, Pencil } from "lucide-react";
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
import { countrySchema, type CountryFormData } from "@/lib/validators/location.schema";
import type { Country } from "@/types/location";

interface CountryDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  country: Country | null; // null => Create, Country => Edit
  onSubmit: (data: CountryFormData) => Promise<void>;
  isLoading: boolean;
}

export function CountryDrawer({
  open,
  onOpenChange,
  country,
  onSubmit,
  isLoading,
}: CountryDrawerProps) {
  const isEditing = Boolean(country);

  const [formData, setFormData] = useState<CountryFormData>({
    name: "",
    code: "",
    dial_code: "",
    is_active: true,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (country) {
      setFormData({
        name: country.name,
        code: country.code,
        dial_code: country.dial_code || "",
        is_active: country.is_active ?? country.isActive ?? true,
      });
    } else {
      setFormData({
        name: "",
        code: "",
        dial_code: "",
        is_active: true,
      });
    }
    setErrors({});
  }, [country, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateWithZod(countrySchema, formData);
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
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10 text-blue-600 dark:text-blue-400">
              {isEditing ? <Pencil className="h-5 w-5" /> : <Globe className="h-5 w-5" />}
            </div>
            <div>
              <DrawerTitle>{isEditing ? "Edit Country" : "Add Country"}</DrawerTitle>
              <DrawerDescription>
                {isEditing ? (
                  <>
                    Update details for{" "}
                    <span className="font-semibold text-[var(--text-primary)]">
                      {country?.name}
                    </span>
                    .
                  </>
                ) : (
                  "Add a new country to the geographic hierarchy."
                )}
              </DrawerDescription>
            </div>
          </div>
        </DrawerHeader>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <DrawerBody className="space-y-5">
            <DrawerField>
              <DrawerLabel required>Country Name</DrawerLabel>
              <Input
                placeholder="e.g. India"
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

            <DrawerField>
              <DrawerLabel required>ISO Country Code</DrawerLabel>
              <Input
                placeholder="e.g. IN"
                value={formData.code}
                onChange={(e) => {
                  setFormData((prev) => ({
                    ...prev,
                    code: e.target.value.toUpperCase(),
                  }));
                  if (errors.code) setErrors((prev) => ({ ...prev, code: "" }));
                }}
                className="font-mono text-xs uppercase"
              />
              {errors.code && (
                <p className="text-[11px] font-medium text-red-500">{errors.code}</p>
              )}
            </DrawerField>

            <DrawerField>
              <DrawerLabel>Dial Code</DrawerLabel>
              <Input
                placeholder="e.g. +91"
                value={formData.dial_code}
                onChange={(e) => {
                  setFormData((prev) => ({ ...prev, dial_code: e.target.value }));
                  if (errors.dial_code)
                    setErrors((prev) => ({ ...prev, dial_code: "" }));
                }}
                className="font-mono text-xs"
              />
              {errors.dial_code && (
                <p className="text-[11px] font-medium text-red-500">
                  {errors.dial_code}
                </p>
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
                  <SelectTrigger aria-label="Country status">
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
              {isEditing ? "Save Changes" : "Add Country"}
            </Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
