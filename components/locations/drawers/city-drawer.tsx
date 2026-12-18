import React, { useState, useEffect } from "react";
import { Map as MapIcon, Pencil } from "lucide-react";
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
import { citySchema, type CityFormData } from "@/lib/validators/location.schema";
import type { City, State } from "@/types/location";

interface CityDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  city: City | null; // null => Create, City => Edit
  states: State[];
  onSubmit: (data: CityFormData) => Promise<void>;
  isLoading: boolean;
}

export function CityDrawer({
  open,
  onOpenChange,
  city,
  states,
  onSubmit,
  isLoading,
}: CityDrawerProps) {
  const isEditing = Boolean(city);

  const [formData, setFormData] = useState<CityFormData>({
    state_id: "",
    name: "",
    is_active: true,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (city) {
      setFormData({
        state_id: city.state_id,
        name: city.name,
        is_active: city.is_active ?? city.isActive ?? true,
      });
    } else {
      setFormData({
        state_id: "",
        name: "",
        is_active: true,
      });
    }
    setErrors({});
  }, [city, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateWithZod(citySchema, formData);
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
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              {isEditing ? <Pencil className="h-5 w-5" /> : <MapIcon className="h-5 w-5" />}
            </div>
            <div>
              <DrawerTitle>{isEditing ? "Edit City" : "Add City"}</DrawerTitle>
              <DrawerDescription>
                {isEditing ? (
                  <>
                    Update details for{" "}
                    <span className="font-semibold text-[var(--text-primary)]">
                      {city?.name}
                    </span>
                    .
                  </>
                ) : (
                  "Add a new city linked to a state."
                )}
              </DrawerDescription>
            </div>
          </div>
        </DrawerHeader>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <DrawerBody className="space-y-5">
            <DrawerField>
              <DrawerLabel required>State</DrawerLabel>
              <Select
                value={formData.state_id}
                onValueChange={(val) => {
                  setFormData((prev) => ({ ...prev, state_id: val }));
                  if (errors.state_id)
                    setErrors((prev) => ({ ...prev, state_id: "" }));
                }}
              >
                <SelectTrigger aria-label="Select state">
                  <SelectValue placeholder="Select a state" />
                </SelectTrigger>
                <SelectContent className="max-h-56">
                  {states.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name} ({s.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.state_id && (
                <p className="text-[11px] font-medium text-red-500">
                  {errors.state_id}
                </p>
              )}
            </DrawerField>

            <DrawerField>
              <DrawerLabel required>City Name</DrawerLabel>
              <Input
                placeholder="e.g. Ahmedabad"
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
                  <SelectTrigger aria-label="City status">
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
              {isEditing ? "Save Changes" : "Add City"}
            </Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
