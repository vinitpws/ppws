import React, { useState, useEffect } from "react";
import { Building2, Pencil } from "lucide-react";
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
import { stateSchema, type StateFormData } from "@/lib/validators/location.schema";
import type { Country, State } from "@/types/location";

interface StateDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  state: State | null; // null => Create, State => Edit
  countries: Country[];
  onSubmit: (data: StateFormData) => Promise<void>;
  isLoading: boolean;
}

export function StateDrawer({
  open,
  onOpenChange,
  state,
  countries,
  onSubmit,
  isLoading,
}: StateDrawerProps) {
  const isEditing = Boolean(state);

  const [formData, setFormData] = useState<StateFormData>({
    country_id: "",
    name: "",
    code: "",
    is_active: true,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (state) {
      setFormData({
        country_id: state.country_id,
        name: state.name,
        code: state.code,
        is_active: state.is_active ?? state.isActive ?? true,
      });
    } else {
      setFormData({
        country_id: "",
        name: "",
        code: "",
        is_active: true,
      });
    }
    setErrors({});
  }, [state, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateWithZod(stateSchema, formData);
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
      <DrawerContent size="lg">
        <DrawerHeader>
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-indigo-500/20 bg-indigo-500/10 text-indigo-600 dark:text-indigo-400">
              {isEditing ? <Pencil className="h-5 w-5" /> : <Building2 className="h-5 w-5" />}
            </div>
            <div>
              <DrawerTitle>{isEditing ? "Edit State" : "Add State"}</DrawerTitle>
              <DrawerDescription>
                {isEditing ? (
                  <>
                    Update details for{" "}
                    <span className="font-semibold text-[var(--text-primary)]">
                      {state?.name}
                    </span>
                    .
                  </>
                ) : (
                  "Add a new state linked to a country."
                )}
              </DrawerDescription>
            </div>
          </div>
        </DrawerHeader>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <DrawerBody className="space-y-5">
            {!isEditing && (
              <DrawerField>
                <DrawerLabel required>Country</DrawerLabel>
                <Select
                  value={formData.country_id}
                  onValueChange={(val) => {
                    setFormData((prev) => ({ ...prev, country_id: val }));
                    if (errors.country_id)
                      setErrors((prev) => ({ ...prev, country_id: "" }));
                  }}
                >
                  <SelectTrigger aria-label="Select country">
                    <SelectValue placeholder="Select a country" />
                  </SelectTrigger>
                  <SelectContent className="max-h-56">
                    {countries.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name} ({c.code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.country_id && (
                  <p className="text-[11px] font-medium text-red-500">
                    {errors.country_id}
                  </p>
                )}
              </DrawerField>
            )}

            <DrawerField>
              <DrawerLabel required>State Name</DrawerLabel>
              <Input
                placeholder="e.g. Gujarat"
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
              <DrawerLabel required>State Code</DrawerLabel>
              <Input
                placeholder="e.g. GJ"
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
                  <SelectTrigger aria-label="State status">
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
              {isEditing ? "Save Changes" : "Add State"}
            </Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
