"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Calculator, CheckCircle2 } from "lucide-react";

interface BajajFormActionsProps {
  isSubmitting: boolean;
  isEditMode?: boolean;
  onCancel: () => void;
}

export function BajajFormActions({
  isSubmitting,
  isEditMode = false,
  onCancel,
}: BajajFormActionsProps) {
  return (
    <div className="flex flex-row items-center justify-end gap-2.5 sm:gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 sm:px-5 sm:py-3.5 shadow-2xs">
      <Button
        type="button"
        variant="secondary"
        onClick={onCancel}
        className="flex-1 sm:flex-none sm:min-w-[120px]"
      >
        Cancel
      </Button>

      <Button
        type="submit"
        isLoading={isSubmitting}
        className="flex-1 sm:flex-none gap-2 bg-[#205F99] hover:bg-[#174875] text-white font-semibold px-4 sm:px-6"
      >
        {isEditMode ? (
          <>
            <CheckCircle2 className="h-4 w-4" />
            Update Quotation
          </>
        ) : (
          <>
            <Calculator className="h-4 w-4" />
            Generate Bajaj Full Quote
          </>
        )}
      </Button>
    </div>
  );
}
