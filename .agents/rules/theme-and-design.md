# Tiding Admin Design & Theme System Rules

## Visual Guidelines & Non-Gradient Rule
- Strictly adhere to the brand color variables defined in `:root` and `.dark` (`--primary: #18A818`, `--secondary: #78D808`, `--brand-navy: #081828`, `--border: #E2EAE2`).
- **Zero Gradient / Radiant Rule**: Never introduce radiant or gradient background styles (`bg-gradient-to-*` or CSS radial gradients). All cards, sidebars, headers, and buttons must use solid, clean surfaces with crisp borders.
- Typography: Use Poppins font family across all components and typography trees.

## Component Standards
- Buttons: Use `@/components/ui/button` with `primary`, `secondary`, or `outline` variants.
- Feedback: Use fixed-position Sonner toasts (`sonner.tsx`) with messages sourced from `lib/constants/messages.constants.ts`.
- Data Tables: Use `@/components/ui/table` with rounded border and subtle row hover effects.
- Missing Data: Always pass safe fallbacks (`—` or `N/A`) through `lib/formatters/` so null or malformed data never breaks the UI.
