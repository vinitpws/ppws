# Destructive Actions & Deletion Confirmation Rule

## Mandatory Confirmation Before Deletion
- **Zero Immediate Deletion**: NEVER execute any delete, revoke, remove, or destructive operation immediately on a button click or user trigger.
- **Always Show ConfirmDialog**: ALWAYS open a proper confirmation alert dialog (`@/components/ui/confirm-dialog`) with explicit:
  - **Cancel (No)**: Aborts the action and dismisses the modal without changes.
  - **Confirm (Yes)**: Carries a destructive label (e.g. "Yes, Delete", "Yes, Revoke") and performs the API mutation only upon user confirmation.
- **Visual Feedback**:
  - Show a danger/warning icon and a clear explanation of what is being removed and the consequence.
  - Disable buttons and display a loading indicator on the confirm button while the mutation is pending.
  - Close the dialog and display a Sonner success or error toast upon completion.

## Applicable Scenarios
This rule strictly applies to:
1. Deleting products, categories, tags, or inventory items.
2. Deleting users, roles, or customer accounts.
3. Revoking device sessions or login tokens.
4. Removing user profile photos or uploaded assets.
5. Canceling or refunding orders.
6. Deleting promo codes, coupons, or campaigns.
