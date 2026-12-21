import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--teal)] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 select-none cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-[var(--teal-dark)] text-white hover:bg-[var(--teal-hover)] active:opacity-95 shadow-xs",
        secondary:
          "bg-[var(--secondary)] text-[var(--secondary-text)] hover:bg-[var(--secondary-hover)] font-semibold shadow-xs",
        teal:
          "bg-[var(--teal-dark)] text-white hover:bg-[var(--teal-hover)] active:opacity-95 shadow-xs",
        crimson:
          "bg-[#C83E4D] text-white hover:bg-[#A32937] focus-visible:ring-[#C83E4D] active:opacity-95 shadow-xs",
        blue:
          "bg-[#205F99] text-white hover:bg-[#174875] focus-visible:ring-[#205F99] active:opacity-95 shadow-xs",
        outline:
          "border border-[var(--input-border)] bg-[var(--surface)] text-[var(--text-primary)] hover:bg-[var(--section-teal)] hover:border-[var(--teal)]/50",
        ghost:
          "text-[var(--text-primary)] hover:bg-[var(--section-teal)] hover:text-[var(--teal-dark)]",
        destructive:
          "bg-[var(--error)] text-white hover:opacity-90 shadow-xs",
        link: "text-[var(--teal-dark)] underline-offset-4 hover:underline p-0 h-auto",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-11 rounded-lg px-6 text-base",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  isLoading?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, isLoading, children, disabled, ...props }, ref) => {
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        disabled={disabled || isLoading}
        {...props}
      >
        {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
