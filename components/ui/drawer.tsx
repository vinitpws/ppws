"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

const Drawer = DialogPrimitive.Root;
const DrawerTrigger = DialogPrimitive.Trigger;
const DrawerPortal = DialogPrimitive.Portal;
const DrawerClose = DialogPrimitive.Close;

const DrawerOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(
      "fixed inset-0 z-50 bg-black/60 backdrop-blur-xs drawer-overlay",
      "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
      className
    )}
    {...props}
  />
));
DrawerOverlay.displayName = DialogPrimitive.Overlay.displayName;

export type DrawerSide = "right" | "left" | "top" | "bottom";
export type DrawerSize = "sm" | "md" | "lg" | "xl" | "2xl" | "3xl" | "full";

const drawerSizeMap: Record<DrawerSize, string> = {
  sm: "sm:max-w-sm", // 384px
  md: "sm:max-w-md", // 448px (Default standard forms)
  lg: "sm:max-w-lg", // 512px (Entity CRUD forms with descriptions)
  xl: "sm:max-w-xl", // 576px (Multi-column forms)
  "2xl": "sm:max-w-2xl", // 672px (Permission matrices & complex schemas)
  "3xl": "sm:max-w-3xl", // 768px (Advanced config panels)
  full: "sm:max-w-[calc(100vw-2rem)]", // Wide full-screen slide over
};

export interface DrawerContentProps
  extends React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> {
  side?: DrawerSide;
  size?: DrawerSize;
  hideCloseButton?: boolean;
}

const DrawerContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  DrawerContentProps
>(
  (
    {
      className,
      children,
      side = "right",
      size = "md",
      hideCloseButton = false,
      ...props
    },
    ref
  ) => {
    const isRight = side === "right";

    return (
      <DrawerPortal>
        <DrawerOverlay />
        <DialogPrimitive.Content
          ref={ref}
          className={cn(
            "fixed z-50 flex flex-col bg-[var(--surface)] text-[var(--text-primary)] shadow-2xl transition ease-in-out duration-300 focus:outline-none",
            // Right-to-Left Slide-over (Default)
            isRight &&
              "inset-y-0 right-0 h-full w-full border-l border-[var(--border)] drawer-content-right data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right",
            side === "left" &&
              "inset-y-0 left-0 h-full w-full border-r border-[var(--border)] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left",
            side === "top" &&
              "inset-x-0 top-0 w-full border-b border-[var(--border)] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-top data-[state=open]:slide-in-from-top",
            side === "bottom" &&
              "inset-x-0 bottom-0 w-full max-h-[85vh] rounded-t-2xl border-t border-[var(--border)] drawer-content-bottom data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom",
            // Responsive width configuration for vertical panels (left/right)
            (isRight || side === "left") && drawerSizeMap[size],
            className
          )}
          {...props}
        >
          {children}

          {!hideCloseButton && (
            <DialogPrimitive.Close
              className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] opacity-70 transition-all hover:bg-[var(--surface-secondary)] hover:text-[var(--text-primary)] hover:opacity-100 focus:outline-none cursor-pointer"
              title="Close panel (Esc)"
            >
              <X className="h-4 w-4" />
              <span className="sr-only">Close</span>
            </DialogPrimitive.Close>
          )}
        </DialogPrimitive.Content>
      </DrawerPortal>
    );
  }
);
DrawerContent.displayName = DialogPrimitive.Content.displayName;

const DrawerHeader = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "flex flex-col space-y-1.5 px-6 py-5 border-b border-[var(--border)] shrink-0 bg-[var(--surface)]",
      className
    )}
    {...props}
  />
);
DrawerHeader.displayName = "DrawerHeader";

const DrawerTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn(
      "text-lg font-bold leading-none tracking-tight text-[var(--text-primary)] pr-8",
      className
    )}
    {...props}
  />
));
DrawerTitle.displayName = DialogPrimitive.Title.displayName;

const DrawerDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn("text-xs text-[var(--text-secondary)] leading-relaxed", className)}
    {...props}
  />
));
DrawerDescription.displayName = DialogPrimitive.Description.displayName;

const DrawerBody = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "flex-1 overflow-y-auto px-6 py-6 space-y-5 text-xs",
      className
    )}
    {...props}
  />
);
DrawerBody.displayName = "DrawerBody";

/**
 * Standard Form Field Wrapper for Drawer inputs ensuring consistent,
 * generous spacing between labels, inputs, and helper messages.
 */
const DrawerField = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn("flex flex-col space-y-2 text-xs", className)}
    {...props}
  />
);
DrawerField.displayName = "DrawerField";

/**
 * Standard Form Label for Drawer inputs with optional required asterisk
 */
const DrawerLabel = React.forwardRef<
  HTMLLabelElement,
  React.LabelHTMLAttributes<HTMLLabelElement> & { required?: boolean }
>(({ className, required, children, ...props }, ref) => (
  <label
    ref={ref}
    className={cn(
      "block text-xs font-semibold text-[var(--text-primary)] select-none",
      className
    )}
    {...props}
  >
    {children}
    {required && <span className="ml-1 text-red-500">*</span>}
  </label>
));
DrawerLabel.displayName = "DrawerLabel";

const DrawerFooter = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "flex items-center justify-end gap-3 px-6 py-4 border-t border-[var(--border)] shrink-0 bg-[var(--surface)]",
      className
    )}
    {...props}
  />
);
DrawerFooter.displayName = "DrawerFooter";

export {
  Drawer,
  DrawerTrigger,
  DrawerPortal,
  DrawerClose,
  DrawerOverlay,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerBody,
  DrawerFooter,
  DrawerField,
  DrawerLabel,
};
