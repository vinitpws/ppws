import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AppSelect } from "@/components/ui/app-select";

describe("AppSelect mobile keyboard prevention", () => {
  const originalInnerWidth = window.innerWidth;
  const originalMatchMedia = window.matchMedia;

  afterEach(() => {
    Object.defineProperty(window, "innerWidth", {
      writable: true,
      configurable: true,
      value: originalInnerWidth,
    });
    window.matchMedia = originalMatchMedia;
  });

  it("does not auto-focus the search input when opened on mobile viewports", async () => {
    Object.defineProperty(window, "innerWidth", {
      writable: true,
      configurable: true,
      value: 390,
    });
    window.matchMedia = jest.fn().mockImplementation((query: string) => ({
      matches: query.includes("pointer: coarse"),
      media: query,
      onchange: null,
      addListener: jest.fn(),
      removeListener: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      dispatchEvent: jest.fn(),
    }));

    const onChange = jest.fn();
    render(
      <AppSelect
        options={[
          { label: "1 Year", value: "1" },
          { label: "2 Years", value: "2" },
        ]}
        value=""
        onChange={onChange}
        placeholder="Select duration"
        searchPlaceholder="Search duration..."
      />
    );

    const trigger = screen.getByRole("button");
    fireEvent.pointerDown(trigger);
    fireEvent.click(trigger);

    const searchInput = await screen.findByPlaceholderText("Search duration...");
    expect(searchInput).toBeInTheDocument();
    await waitFor(() => {
      expect(document.activeElement).not.toBe(searchInput);
    });

    // Selecting an option still works and closes the dropdown
    fireEvent.click(screen.getByRole("button", { name: "2 Years" }));
    expect(onChange).toHaveBeenCalledWith("2");
  });

  it("never displays a raw UUID when an option label is missing", () => {
    const rawUuid = "c673e0c7-0531-4445-9b6c-f4d84cda0bb4";
    render(
      <AppSelect
        options={[]}
        value={rawUuid}
        onChange={jest.fn()}
        placeholder="Select plan..."
      />
    );

    expect(screen.queryByText(rawUuid)).not.toBeInTheDocument();
    expect(screen.getByText("Select plan...")).toBeInTheDocument();
  });
});
