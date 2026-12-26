"use client";

import * as React from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { isValidUuid } from "@/lib/regex";

/**
 * Returns true on touch/mobile viewports where auto-focusing a dropdown's search input
 * would immediately pop open the on-screen virtual keyboard.
 */
export function isMobileOrTouchViewport(): boolean {
  if (typeof window === "undefined") return false;
  const coarsePointer =
    typeof window.matchMedia === "function" &&
    (window.matchMedia("(pointer: coarse)").matches ||
      window.matchMedia("(hover: none)").matches);
  return coarsePointer || window.innerWidth < 1024;
}

export function blurActiveTextInput(): void {
  if (typeof document === "undefined") return;
  const active = document.activeElement;
  if (
    active instanceof HTMLInputElement ||
    active instanceof HTMLTextAreaElement
  ) {
    active.blur();
  }
}

export function preventMobilePopoverOpenAutoFocus(
  event: Event,
  container?: HTMLElement | null
): void {
  if (!isMobileOrTouchViewport()) return;
  event.preventDefault();
  container?.focus({ preventScroll: true });
}

interface SelectContextType {
  value: string;
  onValueChange: (val: string) => void;
  open: boolean;
  setOpen: (open: boolean) => void;
  labels: Record<string, string>;
  registerLabel: (val: string, label: string) => void;
}

const SelectContext = React.createContext<SelectContextType | undefined>(undefined);
const SelectSearchContext = React.createContext<string>("");

function useSelect() {
  const context = React.useContext(SelectContext);
  if (!context) {
    throw new Error("Select components must be used within a <Select>");
  }
  return context;
}

function getTextContent(node: React.ReactNode): string {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(getTextContent).join(" ").trim();
  if (React.isValidElement(node)) {
    const props = node.props as { children?: React.ReactNode };
    if (props && props.children) {
      return getTextContent(props.children);
    }
  }
  return "";
}

function extractLabelsFromChildren(
  node: React.ReactNode,
  acc: Record<string, string> = {}
): Record<string, string> {
  React.Children.forEach(node, (child) => {
    if (!React.isValidElement(child)) return;

    const props = child.props as Record<string, any>;
    if (props) {
      if (typeof props.value === "string" || typeof props.value === "number") {
        const text = getTextContent(props.children);
        if (text) {
          acc[String(props.value)] = text;
        }
      }
      if (props.children) {
        extractLabelsFromChildren(props.children, acc);
      }
    }
  });

  return acc;
}

export function Select({
  value,
  defaultValue = "",
  onValueChange,
  children,
  open: controlledOpen,
  onOpenChange,
}: {
  value?: string;
  defaultValue?: string;
  onValueChange?: (val: string) => void;
  children: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [uncontrolledValue, setUncontrolledValue] = React.useState(defaultValue);
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(false);
  const [dynamicLabels, setDynamicLabels] = React.useState<Record<string, string>>({});

  // Synchronously scan children on the very first render so option labels
  // are immediately available without requiring the popover to be opened first!
  const staticLabels = React.useMemo(
    () => extractLabelsFromChildren(children),
    [children]
  );

  const mergedLabels = React.useMemo(
    () => ({ ...staticLabels, ...dynamicLabels }),
    [staticLabels, dynamicLabels]
  );

  const isControlled = value !== undefined;
  const currentValue = isControlled ? value : uncontrolledValue;

  const isOpen = controlledOpen !== undefined ? controlledOpen : uncontrolledOpen;
  const setOpen = React.useCallback(
    (newOpen: boolean) => {
      if (controlledOpen === undefined) {
        setUncontrolledOpen(newOpen);
      }
      onOpenChange?.(newOpen);
    },
    [controlledOpen, onOpenChange]
  );

  const handleValueChange = React.useCallback(
    (newVal: string) => {
      if (!isControlled) {
        setUncontrolledValue(newVal);
      }
      onValueChange?.(newVal);
    },
    [isControlled, onValueChange]
  );

  const registerLabel = React.useCallback((val: string, label: string) => {
    setDynamicLabels((prev) => {
      if (prev[val] === label) return prev;
      return { ...prev, [val]: label };
    });
  }, []);

  return (
    <SelectContext.Provider
      value={{
        value: currentValue,
        onValueChange: handleValueChange,
        open: isOpen,
        setOpen,
        labels: mergedLabels,
        registerLabel,
      }}
    >
      <PopoverPrimitive.Root open={isOpen} onOpenChange={setOpen}>
        {children}
      </PopoverPrimitive.Root>
    </SelectContext.Provider>
  );
}

export interface SelectTriggerProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  className?: string;
  size?: "sm" | "default" | "lg";
}

export const SelectTrigger = React.forwardRef<
  HTMLButtonElement,
  SelectTriggerProps
>(({ className, children, size = "default", onPointerDown, ...props }, ref) => {
  const { open } = useSelect();

  return (
    <PopoverPrimitive.Trigger asChild>
      <button
        ref={ref}
        type="button"
        onPointerDown={(e) => {
          blurActiveTextInput();
          onPointerDown?.(e);
        }}
        className={cn(
          "flex w-full items-center justify-between border border-[var(--input-border)] bg-[var(--surface)] text-[var(--text-primary)] transition-all cursor-pointer select-none",
          "hover:border-[var(--teal)]/60 hover:bg-[var(--section-teal)]/50",
          "focus:outline-none focus:ring-2 focus:ring-[var(--teal)]/20 focus:border-[var(--teal)]",
          "disabled:cursor-not-allowed disabled:opacity-50",
          open && "ring-2 ring-[var(--teal)]/20 border-[var(--teal)] shadow-xs",
          size === "sm" && "h-9 rounded-lg px-3 py-1.5 text-xs",
          size === "default" && "h-11 rounded-lg px-3.5 py-2 text-sm",
          size === "lg" && "h-12 rounded-xl px-4 py-2.5 text-base",
          className
        )}
        {...props}
      >
        {children}
        <ChevronDown
          className={cn(
            "h-4 w-4 text-[var(--text-muted)] transition-transform duration-200 shrink-0 ml-2",
            open && "rotate-180 text-[var(--teal-dark)]"
          )}
        />
      </button>
    </PopoverPrimitive.Trigger>
  );
});
SelectTrigger.displayName = "SelectTrigger";

export function SelectValue({
  placeholder = "Select an option...",
  className,
}: {
  placeholder?: string;
  className?: string;
}) {
  const { value, labels } = useSelect();
  const rawLabel = labels[value];
  const displayLabel =
    rawLabel && !isValidUuid(rawLabel)
      ? rawLabel
      : value && !isValidUuid(value)
        ? value
        : "";

  return (
    <span
      className={cn(
        "truncate text-left",
        !displayLabel ? "text-[var(--text-muted)]" : "text-[var(--text-primary)] font-medium",
        className
      )}
    >
      {displayLabel || placeholder}
    </span>
  );
}

export function SelectContent({
  children,
  className,
  align = "start",
  sideOffset = 6,
  searchable = false,
  searchPlaceholder = "Search option...",
}: {
  children: React.ReactNode;
  className?: string;
  align?: "start" | "center" | "end";
  sideOffset?: number;
  searchable?: boolean;
  searchPlaceholder?: string;
}) {
  const { open } = useSelect();
  const [searchQuery, setSearchQuery] = React.useState("");
  const contentRef = React.useRef<HTMLDivElement>(null);
  const scrollRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!open) {
      setSearchQuery("");
    }
  }, [open]);

  React.useEffect(() => {
    const el = contentRef.current;
    const scrollEl = scrollRef.current;
    if (!el) return;

    // Direct native wheel handler stops event from bubbling to window/document,
    // where Radix Dialog's react-remove-scroll intercepts and calls preventDefault().
    const handleNativeWheel = (e: WheelEvent) => {
      e.stopPropagation();
    };

    const handleNativeTouchMove = (e: TouchEvent) => {
      e.stopPropagation();
    };

    el.addEventListener("wheel", handleNativeWheel, { passive: true });
    el.addEventListener("touchmove", handleNativeTouchMove, { passive: true });

    if (scrollEl && scrollEl !== el) {
      scrollEl.addEventListener("wheel", handleNativeWheel, { passive: true });
      scrollEl.addEventListener("touchmove", handleNativeTouchMove, { passive: true });
    }

    return () => {
      el.removeEventListener("wheel", handleNativeWheel);
      el.removeEventListener("touchmove", handleNativeTouchMove);
      if (scrollEl && scrollEl !== el) {
        scrollEl.removeEventListener("wheel", handleNativeWheel);
        scrollEl.removeEventListener("touchmove", handleNativeTouchMove);
      }
    };
  }, []);

  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        ref={contentRef}
        tabIndex={-1}
        align={align}
        sideOffset={sideOffset}
        data-radix-scroll-lock-ignore="true"
        onOpenAutoFocus={(e) => {
          preventMobilePopoverOpenAutoFocus(e, contentRef.current);
        }}
        onWheel={(e) => e.stopPropagation()}
        className={cn(
          "z-[99999] w-[var(--radix-popover-trigger-width)] min-w-[8.5rem] max-h-72 overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1 text-[var(--text-primary)] shadow-xl outline-none flex flex-col",
          "animate-in fade-in-0 zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=top]:slide-in-from-bottom-2 duration-150",
          className
        )}
      >
        <div
          ref={scrollRef}
          data-radix-scroll-lock-ignore="true"
          className="flex-1 min-h-0 overflow-y-auto space-y-0.5 p-0.5 overscroll-contain touch-pan-y"
          style={{ overscrollBehavior: "contain", WebkitOverflowScrolling: "touch" }}
        >
          {searchable && (
            <div className="sticky top-0 z-10 bg-[var(--surface)] pb-1.5 pt-0.5 px-0.5 border-b border-[var(--border-light)] mb-1">
              <div className="relative flex items-center">
                <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[var(--text-muted)]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.stopPropagation()}
                  placeholder={searchPlaceholder}
                  className="h-8 w-full rounded-lg border border-[var(--input-border)] bg-[var(--background)] pl-8 pr-7 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-[var(--teal)] focus:ring-2 focus:ring-[var(--teal)]/20"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2 text-[var(--text-muted)] hover:text-[var(--teal-dark)] cursor-pointer"
                    aria-label="Clear filter"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}
          <SelectSearchContext.Provider value={searchQuery}>
            {children}
          </SelectSearchContext.Provider>
        </div>
      </PopoverPrimitive.Content>
    </PopoverPrimitive.Portal>
  );
}

export function SelectItem({
  value,
  children,
  className,
  disabled,
}: {
  value: string;
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
}) {
  const { value: selectedValue, onValueChange, setOpen, registerLabel } = useSelect();
  const searchQuery = React.useContext(SelectSearchContext);
  const isSelected = selectedValue === value;

  const textLabel = React.useMemo(
    () => getTextContent(children) || (isValidUuid(value) ? "" : value),
    [children, value]
  );

  React.useEffect(() => {
    if (typeof children === "string" && !isValidUuid(children)) {
      registerLabel(value, children);
    }
  }, [value, children, registerLabel]);

  if (
    searchQuery.trim() &&
    !textLabel.toLowerCase().includes(searchQuery.trim().toLowerCase()) &&
    (isValidUuid(value) ||
      !value.toLowerCase().includes(searchQuery.trim().toLowerCase()))
  ) {
    return null;
  }

  const handleSelect = (e: React.MouseEvent) => {
    e.preventDefault();
    if (disabled) return;
    blurActiveTextInput();
    onValueChange(value);
    setOpen(false);
  };

  return (
    <button
      type="button"
      onClick={handleSelect}
      disabled={disabled}
      className={cn(
        "relative flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-xs sm:text-sm font-medium transition-colors select-none cursor-pointer outline-none text-left",
        isSelected
          ? "bg-[var(--teal-light)] text-[var(--teal-dark)] font-semibold"
          : "text-[var(--text-primary)] hover:bg-[var(--section-teal)] hover:text-[var(--teal-dark)] focus-visible:bg-[var(--section-teal)] focus-visible:text-[var(--teal-dark)]",
        disabled && "pointer-events-none opacity-40",
        className
      )}
    >
      <div className="flex-1 min-w-0 text-left">{children}</div>
      {isSelected && (
        <Check className="h-4 w-4 text-[var(--success)] shrink-0 ml-2 animate-in zoom-in-50 duration-150" />
      )}
    </button>
  );
}

export function SelectGroup({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={cn("space-y-0.5", className)}>{children}</div>;
}

export function SelectLabel({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]",
        className
      )}
    >
      {children}
    </div>
  );
}
