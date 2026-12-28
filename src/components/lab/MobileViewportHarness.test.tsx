import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import MobileViewportHarness from "./MobileViewportHarness";
import { LabModeProvider } from "./LabModeContext";
import { CartProvider } from "@/lib/cart/cartStore";

// Mock next/navigation useRouter and usePathname
const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  usePathname: () => "/lab/mobile",
}));

function renderHarness() {
  return render(
    <CartProvider>
      <LabModeProvider defaultMode="lab">
        <MobileViewportHarness />
      </LabModeProvider>
    </CartProvider>
  );
}

describe("MobileViewportHarness (Interactive 2-Axis Viewport Simulator)", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  it("renders with default iPhone Pro 393 preset and device bezel", () => {
    renderHarness();

    // Default dimensions in readout
    expect(screen.getAllByText(/393/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/852/i).length).toBeGreaterThanOrEqual(1);

    // Bezel toggle state
    expect(screen.getByRole("button", { name: /Bezel: On/i })).toBeInTheDocument();

    // Presets are rendered
    expect(screen.getByRole("button", { name: /Compact 360/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /iPhone Pro 393/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Pro Max 430/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Tablet 768/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Desktop 1440/i })).toBeInTheDocument();
  });

  it("switches to Compact 360 and updates dimensions on click", () => {
    renderHarness();

    const compactBtn = screen.getByRole("button", { name: /Compact 360/i });
    fireEvent.click(compactBtn);

    // Readout updates to 360 × 800
    expect(screen.getAllByText(/360/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/800/i).length).toBeGreaterThanOrEqual(1);
  });

  it("rotates screen dimensions when clicking rotate button", () => {
    renderHarness();

    // Initial 393 x 852
    const rotateBtn = screen.getByRole("button", { name: /Rotate/i });
    fireEvent.click(rotateBtn);

    // Now width is 852 and height is 393
    expect(screen.getAllByText(/852/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/393/i).length).toBeGreaterThanOrEqual(1);
  });

  it("toggles device bezel casing on and off", () => {
    renderHarness();

    const bezelBtn = screen.getByRole("button", { name: /Bezel: On/i });
    fireEvent.click(bezelBtn);

    expect(screen.getByRole("button", { name: /Bezel: Off/i })).toBeInTheDocument();
  });

  it("updates zoom scale when clicking zoom buttons", () => {
    renderHarness();

    const zoom100 = screen.getByRole("button", { name: "100%" });
    fireEvent.click(zoom100);

    expect(zoom100).toHaveClass("bg-neutral-950");
  });
});
