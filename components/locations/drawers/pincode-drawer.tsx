import React, { useState, useEffect } from "react";
import { Hash, Pencil } from "lucide-react";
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
import { pincodeSchema, type PincodeFormData } from "@/lib/validators/location.schema";
import type { City, Pincode } from "@/types/location";

interface PincodeDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pincode: Pincode | null; // null => Create, Pincode => Edit
  cities: City[];
  onSubmit: (data: PincodeFormData) => Promise<void>;
  isLoading: boolean;
}

export function PincodeDrawer({
  open,
  onOpenChange,
  pincode,
  cities,
  onSubmit,
  isLoading,
}: PincodeDrawerProps) {
  const isEditing = Boolean(pincode);

  const [formData, setFormData] = useState<PincodeFormData>({
    city_id: "",
    code: "",
    is_active: true,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (pincode) {
      setFormData({
        city_id: pincode.city_id,
        code: pincode.code,
        is_active: pincode.is_active ?? pincode.isActive ?? true,
      });
    } else {
      setFormData({
        city_id: "",
        code: "",
        is_active: true,
      });
    }
    setErrors({});
  }, [pincode, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateWithZod(pincodeSchema, formData);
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
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400">
              {isEditing ? <Pencil className="h-5 w-5" /> : <Hash className="h-5 w-5" />}
            </div>
            <div>
              <DrawerTitle>{isEditing ? "Edit Pincode" : "Add Pincode"}</DrawerTitle>
              <DrawerDescription>
                {isEditing ? (
                  <>
                    Update postal code details for{" "}
                    <span className="font-mono font-semibold text-[var(--text-primary)]">
                      {pincode?.code}
                    </span>
                    .
                  </>
                ) : (
                  "Add a new postal code linked to a city."
                )}
              </DrawerDescription>
            </div>
          </div>
        </DrawerHeader>

        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <DrawerBody className="space-y-5">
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
                <SelectTrigger aria-label="Select city">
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
              <DrawerLabel required>Pincode / Postal Code</DrawerLabel>
              <Input
                placeholder="e.g. 380001"
                value={formData.code}
                onChange={(e) => {
                  setFormData((prev) => ({ ...prev, code: e.target.value }));
                  if (errors.code) setErrors((prev) => ({ ...prev, code: "" }));
                }}
                className="font-mono text-xs"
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
                  <SelectTrigger aria-label="Pincode status">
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
              {isEditing ? "Save Changes" : "Add Pincode"}
            </Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
