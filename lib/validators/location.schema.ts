import { z } from "zod";

export const countrySchema = z.object({
  name: z.string().trim().min(1, "Country name is required"),
  code: z
    .string()
    .trim()
    .min(2, "Country code must be at least 2 characters")
    .max(3, "Country code must be at most 3 characters")
    .toUpperCase(),
  dial_code: z.string().trim().optional().or(z.literal("")),
  is_active: z.boolean().optional().default(true),
});

export type CountryFormData = z.infer<typeof countrySchema>;

export const stateSchema = z.object({
  country_id: z.string().min(1, "Please select a country"),
  name: z.string().trim().min(1, "State name is required"),
  code: z
    .string()
    .trim()
    .min(1, "State code is required")
    .max(10, "State code too long")
    .toUpperCase(),
  is_active: z.boolean().optional().default(true),
});

export type StateFormData = z.infer<typeof stateSchema>;

export const citySchema = z.object({
  state_id: z.string().min(1, "Please select a state"),
  name: z.string().trim().min(1, "City name is required"),
  is_active: z.boolean().optional().default(true),
});

export type CityFormData = z.infer<typeof citySchema>;

export const pincodeSchema = z.object({
  city_id: z.string().min(1, "Please select a city"),
  code: z
    .string()
    .trim()
    .min(3, "Pincode must be at least 3 digits")
    .max(10, "Pincode is too long"),
  is_active: z.boolean().optional().default(true),
});

export type PincodeFormData = z.infer<typeof pincodeSchema>;

export const areaSchema = z.object({
  city_id: z.string().min(1, "Please select a city"),
  pincode_id: z.string().min(1, "Please select a pincode"),
  name: z.string().trim().min(1, "Area name is required"),
  slug: z
    .string()
    .trim()
    .min(1, "Slug is required")
    .regex(/^[a-z0-9-]+$/, "Slug must contain only lowercase letters, numbers, and hyphens"),
  latitude: z
    .string()
    .trim()
    .optional()
    .or(z.literal(""))
    .refine((val) => !val || !isNaN(Number(val)), "Latitude must be a valid number"),
  longitude: z
    .string()
    .trim()
    .optional()
    .or(z.literal(""))
    .refine((val) => !val || !isNaN(Number(val)), "Longitude must be a valid number"),
  is_active: z.boolean().optional().default(true),
});

export type AreaFormData = z.infer<typeof areaSchema>;

export const serviceAreaSchema = z.object({
  area_id: z.string().min(1, "Please select a parent area"),
  name: z.string().trim().min(1, "Service area name is required"),
  is_active: z.boolean().optional().default(true),
});

export type ServiceAreaFormData = z.infer<typeof serviceAreaSchema>;

export const resolveStoreSchema = z.object({
  area_id: z.string().trim().min(1, "Area ID or Slug is required"),
});

export type ResolveStoreFormData = z.infer<typeof resolveStoreSchema>;
