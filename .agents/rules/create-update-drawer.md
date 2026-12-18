# Create & Update Operations (Right-to-Left Drawer Rule)

## Mandatory Slide-Over Drawer for Creation & Modification
- **Zero Centered Dialogs for CRUD Forms**: NEVER use standard centered popup modals (`Dialog`) or cluttered inline table rows when creating, editing, or configuring records.
- **Always Use Right-to-Left Drawer**: ALWAYS use the dedicated right-to-left slide-over Drawer (`@/components/ui/drawer`) with `side="right"` (opens smoothly from right to left).
- **Responsive Width Specification**: Always specify an intentional width based on form complexity:
  - `size="md"` (`sm:max-w-md` ~448px): Simple single-purpose creation/edit forms (1–4 basic input fields).
  - `size="lg"` (`sm:max-w-lg` ~512px): Standard entity creation/edit forms (5–8 fields, textarea descriptions, status switches, selects).
  - `size="xl"` (`sm:max-w-xl` ~576px) or `size="2xl"` (`sm:max-w-2xl` ~672px): Multi-column forms, nested configurations, permission matrices, and catalog/role managers.
  - `size="3xl"` or `size="full"`: Comprehensive audit trails or complex multi-step wizards.

## Structural Requirements
Every Create or Update Drawer MUST adhere to this three-tier layout:
1. **DrawerHeader (Sticky Top)**:
   - Clear entity icon + title (`DrawerTitle`) indicating action (e.g. "Create New Role", "Edit Permission").
   - Descriptive subtitle (`DrawerDescription`) explaining the scope or purpose.
   - Built-in close button (`X`) with accessible tooltip / screen-reader label.
2. **DrawerBody (Scrollable Center)**:
   - Wrapped inside `DrawerBody` (`flex-1 overflow-y-auto p-6 space-y-4`).
   - Grouped fieldsets with clear `<label>` tags, asterisk indicators for required inputs, helper text, and real-time validation error alerts.
3. **DrawerFooter (Sticky Bottom)**:
   - Pinned at the bottom with a subtle top border (`border-t border-[var(--border)] p-4 bg-[var(--surface)]`).
   - Explicit secondary `Cancel` button (variant="outline" or "ghost") to dismiss without saving.
   - Primary `Save Changes` / `Create [Entity]` submit button with:
     - Clear active color (`bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)]`).
     - Async mutation `isLoading` spinner state during submission.
     - Disabled state when required inputs are blank or invalid.

## Applicable Scenarios
This rule strictly applies to:
1. Creating or editing Roles and Permission scopes in RBAC.
2. Creating or editing Products, Variations, Stock units, and Categories.
3. Creating or editing Customer Profiles and User Accounts.
4. Adding or updating Inventory Adjustments and Warehouse Locations.
5. Creating or editing Promotions, Coupons, and Campaigns.
6. Updating System Preferences, Configurations, and Domain Settings.
