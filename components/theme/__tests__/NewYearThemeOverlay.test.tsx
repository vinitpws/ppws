import React from "react";
import { render, screen } from "@testing-library/react";
import { NewYearThemeOverlay } from "@/components/theme/newyear-theme-overlay";
import { useTheme } from "next-themes";
import { usePathname } from "next/navigation";

jest.mock("next-themes", () => ({
  useTheme: jest.fn(),
}));

jest.mock("next/navigation", () => ({
  usePathname: jest.fn(),
}));

const mockedUseTheme = useTheme as jest.Mock;
const mockedUsePathname = usePathname as jest.Mock;

describe("NewYearThemeOverlay", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders nothing when theme is not newyear", () => {
    mockedUseTheme.mockReturnValue({ theme: "light", resolvedTheme: "light" });
    mockedUsePathname.mockReturnValue("/dashboard");

    const { container } = render(<NewYearThemeOverlay />);
    expect(container.firstChild).toBeNull();
  });

  it("renders nothing on auth pages even when theme is newyear", () => {
    mockedUseTheme.mockReturnValue({ theme: "newyear", resolvedTheme: "newyear" });
    mockedUsePathname.mockReturnValue("/login");

    const { container } = render(<NewYearThemeOverlay />);
    expect(container.firstChild).toBeNull();
  });

  it("renders letter-by-letter Happy New Year bunting, balloons, fireworks, and champagne bottles on both sides", () => {
    mockedUseTheme.mockReturnValue({ theme: "newyear", resolvedTheme: "newyear" });
    mockedUsePathname.mockReturnValue("/dashboard");

    const { container } = render(<NewYearThemeOverlay />);

    expect(screen.getByLabelText("Happy New Year 2027")).toBeInTheDocument();
    // Letter-by-letter bunting cards
    const buntingLetters = container.querySelectorAll(".newyear-bunting-card");
    expect(buntingLetters).toHaveLength(16); // H-A-P-P-Y N-E-W Y-E-A-R 2-0-2-7
    expect(screen.getByText("H")).toBeInTheDocument();
    expect(screen.getByText("N")).toBeInTheDocument();
    expect(screen.getByText("W")).toBeInTheDocument();
    expect(screen.getByText("R")).toBeInTheDocument();

    // Floating balloons + both-side champagne bottles + fireworks
    expect(container.querySelectorAll(".newyear-balloon-float")).toHaveLength(10);
    expect(container.querySelectorAll(".newyear-firework-burst")).toHaveLength(2);
    expect(container.querySelectorAll(".newyear-bottle-shake")).toHaveLength(2);
    expect(container.querySelectorAll(".newyear-cork-launch")).toHaveLength(2);
  });
});
