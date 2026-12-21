import { z } from "zod";
import { REGEX_PATTERNS } from "@/lib/regex";

export const loginSchema = z.object({
  email: z
    .string()
    .min(1, "Email is required")
    .email("Please enter a valid email address"),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters"),
  rememberMe: z.boolean().optional().default(false),
});

export type LoginFormData = z.infer<typeof loginSchema>;

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .min(1, "Email is required")
    .email("Please enter a valid email address"),
});

export type ForgotPasswordFormData = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1, "Reset token is required"),
    newPassword: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(REGEX_PATTERNS.PASSWORD_UPPER, "Password must contain at least one uppercase letter")
      .regex(REGEX_PATTERNS.PASSWORD_LOWER, "Password must contain at least one lowercase letter")
      .regex(REGEX_PATTERNS.PASSWORD_DIGIT, "Password must contain at least one number")
      .regex(REGEX_PATTERNS.PASSWORD_SPECIAL, "Password must contain at least one special character"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>;

export const updateProfileSchema = z.object({
  first_name: z.string().min(1, "First name is required"),
  last_name: z.string().min(1, "Last name is required"),
  display_name: z.string().optional(),
  phone: z.string().optional(),
  date_of_birth: z.string().optional(),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional(),
  timezone: z.string().optional(),
  locale: z.string().optional(),
});

export type UpdateProfileFormData = z.infer<typeof updateProfileSchema>;
