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
    <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
      <Button type="button" variant="secondary" onClick={onCancel}>
        Cancel
      </Button>

      <Button
        type="submit"
        isLoading={isSubmitting}
        className="gap-2 bg-[#205F99] hover:bg-[#174875] text-white font-semibold px-6"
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
