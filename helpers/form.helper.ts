import { z } from "zod";

export interface ValidationResult<T> {
  isValid: boolean;
  data?: T;
  errors: Record<string, string>;
}

/**
 * Validates any form payload against a Zod schema without requiring third-party form libraries.
 * Returns a typed error map keyed by field name.
 */
export function validateWithZod<T>(
  schema: z.ZodSchema<T>,
  values: unknown
): ValidationResult<T> {
  const result = schema.safeParse(values);

  if (result.success) {
    return {
      isValid: true,
      data: result.data,
      errors: {},
    };
  }

  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const path = issue.path[0] ? String(issue.path[0]) : "form";
    if (!errors[path]) {
      errors[path] = issue.message;
    }
  }

  return {
    isValid: false,
    errors,
  };
}
