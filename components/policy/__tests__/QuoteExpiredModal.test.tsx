import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { QuoteExpiredModal } from "@/components/policy/QuoteExpiredModal";

describe("QuoteExpiredModal", () => {
  it("renders nothing when closed", () => {
    const { container } = render(
      <QuoteExpiredModal
        open={false}
        onClose={jest.fn()}
        onMoveToStep4={jest.fn()}
        generatedDateLabel="25 Dec 2026"
        currentDateLabel="26 Dec 2026"
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it("renders date comparison, message, quote number, and triggers close / Move to Step 4", () => {
    const onClose = jest.fn();
    const onMoveToStep4 = jest.fn();

    render(
      <QuoteExpiredModal
        open={true}
        onClose={onClose}
        onMoveToStep4={onMoveToStep4}
        generatedDateLabel="25 Dec 2026"
        currentDateLabel="26 Dec 2026"
        quoteNo="QT-BAJAJ-999"
        brandTheme="bajaj"
      />
    );

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Quotation Expired")).toBeInTheDocument();
    expect(
      screen.getByText("Please recreate your quotation to continue payment")
    ).toBeInTheDocument();
    expect(screen.getByText("Generated On")).toBeInTheDocument();
    expect(screen.getByText("Payment Date")).toBeInTheDocument();
    expect(screen.getAllByText("25 Dec 2026").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("26 Dec 2026").length).toBeGreaterThanOrEqual(1);
    expect(
      screen.getByText("Quotation No: QT-BAJAJ-999")
    ).toBeInTheDocument();

    // Backdrop dismiss
    fireEvent.click(screen.getByTestId("quote-expired-backdrop"));
    expect(onClose).toHaveBeenCalledTimes(1);

    // Cancel dismiss
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalledTimes(2);

    // Move to Step 4
    fireEvent.click(screen.getByRole("button", { name: /Move to Step 4/i }));
    expect(onClose).toHaveBeenCalledTimes(3);
    expect(onMoveToStep4).toHaveBeenCalledTimes(1);
  });
});
