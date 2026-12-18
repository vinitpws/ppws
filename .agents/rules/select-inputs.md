# Standard Select & Dropdown Components Rule

## Zero Native `<select>` Tags
- **NEVER** use raw, browser-default HTML `<select>` and `<option>` elements in any part of the application (including data table toolbars, filters, pagination controls, drawers, cards, or settings panels).
- Native `<select>` tags render inconsistent, low-contrast, OS-dependent dropdown menus that break dark/light mode theme coherence, lack custom icons/indicators, and look unstyled and unpolished.

## Mandatory Use of `@/components/ui/select`
- **ALWAYS** use the centralized design system Select component:
  ```tsx
  import {
    Select,
    SelectTrigger,
    SelectValue,
    SelectContent,
    SelectItem,
    SelectGroup,
    SelectLabel,
  } from "@/components/ui/select";
  ```

## Sizing Guidelines
- **`size="sm"` (`h-9`)**:
  - Compact table toolbars, filter bars, search headers, and data table pagination selectors.
- **`size="default"` (`h-11`)**:
  - Standard form inputs inside Drawers, Cards, and administrative creation/edit forms.
- **`size="lg"` (`h-12`)**:
  - High-impact onboarding workflows, landing configuration wizards, or primary setup steps.

## UI & UX Requirements
1. **Clear Value Display**: Always render a descriptive placeholder via `<SelectValue placeholder="..." />`.
2. **Visual Feedback**: The selected option automatically receives a brand color tint and a clear checkmark icon (`Check`).
3. **Controlled & Uncontrolled Support**: Works seamlessly with standard `value` and `onValueChange={(val) => ...}` handlers.
4. **Theme Coherence**: Uses CSS variable tokens (`var(--surface)`, `var(--border)`, `var(--primary)`, `var(--text-primary)`) to ensure 100% harmonious dark and light mode aesthetics.
