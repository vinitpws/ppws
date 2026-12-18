import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 text-xs font-semibold select-none bg-transparent border-0 p-0 transition-colors",
  {
    variants: {
      variant: {
        // ─────────────── NEUTRALS ───────────────
        default:
          "text-[var(--primary)]",

        secondary:
          "text-slate-600 dark:text-slate-400",

        outline:
          "text-slate-500 dark:text-slate-400",

        zinc:
          "text-zinc-600 dark:text-zinc-400",

        neutral:
          "text-neutral-600 dark:text-neutral-400",

        stone:
          "text-stone-600 dark:text-stone-400",

        gray:
          "text-gray-600 dark:text-gray-400",

        // ─────────────── STATUS COLORS ───────────────
        success:
          "text-[var(--success)]",

        destructive:
          "text-[var(--error)]",

        error:
          "text-[var(--error)]",

        warning:
          "text-[var(--warning)]",

        info:
          "text-[var(--info)]",

        // ─────────────── SPECTRUM ───────────────
        red:
          "text-red-600 dark:text-red-400",

        orange:
          "text-orange-600 dark:text-orange-400",

        amber:
          "text-amber-600 dark:text-amber-400",

        yellow:
          "text-yellow-600 dark:text-yellow-400",

        lime:
          "text-lime-600 dark:text-lime-400",

        green:
          "text-green-600 dark:text-green-400",

        emerald:
          "text-green-600 dark:text-green-400",

        teal:
          "text-teal-600 dark:text-teal-400",

        cyan:
          "text-cyan-600 dark:text-cyan-400",

        sky:
          "text-sky-600 dark:text-sky-400",

        blue:
          "text-blue-600 dark:text-blue-400",

        indigo:
          "text-indigo-600 dark:text-indigo-400",

        violet:
          "text-violet-600 dark:text-violet-400",

        purple:
          "text-purple-600 dark:text-purple-400",

        fuchsia:
          "text-fuchsia-600 dark:text-fuchsia-400",

        pink:
          "text-pink-600 dark:text-pink-400",

        rose:
          "text-rose-600 dark:text-rose-400",

        // ─────────────── SOLID / INVERTED ───────────────
        solid:
          "text-slate-800 dark:text-slate-200",

        solidPrimary:
          "text-[var(--primary)]",

        solidDestructive:
          "text-red-600 dark:text-red-400",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };