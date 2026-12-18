<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Destructive Actions & Deletion Confirmation Rule
When performing any deletion, revocation, or destructive action (e.g. deleting products, categories, users, photos, revoking device sessions, removing items, or canceling orders):
- **NEVER** execute the action directly on click.
- **ALWAYS** display a proper confirmation alert dialog (`ConfirmDialog`) with explicit **Yes** (confirm) and **No** (cancel) options first.
- Only execute the backend deletion or mutation after the user explicitly clicks **Yes**.

# Create & Update Operations (Right-to-Left Drawer Rule)
When creating or updating any entity, item, configuration, or assignment (e.g. creating/editing roles, permissions, products, categories, inventory, customer details, or users):
- **NEVER** use standard centered popup modals (`Dialog`) or cramped inline rows for create or update operations.
- **ALWAYS** use the dedicated right-to-left slide-over Drawer (`@/components/ui/drawer`) with `side="right"` (opens smoothly from right to left).
- **Mandatory Width Specifications (`size` or `sm:max-w-*`)**:
  - `size="md"` (`sm:max-w-md` ~448px): Simple single-purpose creation/edit forms (1–4 basic input fields).
  - `size="lg"` (`sm:max-w-lg` ~512px): Standard entity creation/edit forms (5–8 fields, textarea descriptions, status switches, selects).
  - `size="xl"` (`sm:max-w-xl` ~576px) or `size="2xl"` (`sm:max-w-2xl` ~672px): Multi-column forms, nested configurations, permission matrices, and catalog/role managers.
- **Mandatory Three-Tier Structure**:
  - **Header (`DrawerHeader`)**: Distinct title (`DrawerTitle`), descriptive subtitle (`DrawerDescription`), and accessible close button (`X`).
  - **Body (`DrawerBody`)**: Independent scrollable container (`flex-1 overflow-y-auto px-6 py-5 space-y-4`) ensuring fields are never cut off.
  - **Footer (`DrawerFooter`):** Pinned sticky action bar at the bottom with clear `Cancel` button and primary submit button (`bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)]`) with `isLoading` spinner state.

# Standard Select & Dropdown Components Rule
When implementing dropdown choices, selection inputs, filter bars, or pagination size selectors:
- **NEVER** use raw browser-default HTML `<select>` and `<option>` elements.
- **ALWAYS** use the dedicated design system Select component (`@/components/ui/select`).
- **Sizing Standards (`size`)**:
  - `size="sm"` (`h-9`): Compact toolbars, filter bars, table pagination, and quick-filter buttons.
  - `size="default"` (`h-11`): Standard forms in Drawers, Cards, and Settings.
  - `size="lg"` (`h-12`): High-impact workflows or primary onboarding setup forms.
- **Visual Polish**: Always provide an intuitive `placeholder` via `SelectValue`, active brand checkmark via `SelectItem`, and keyboard navigation support.
