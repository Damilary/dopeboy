import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MotionGlobalConfig } from "framer-motion";
import LabLibraryView from "./LabLibraryView";
import { LabModeProvider } from "./LabModeContext";
import LabPersistentSwitcher from "./LabPersistentSwitcher";
import { CartProvider } from "@/lib/cart/cartStore";
import type { Announcement } from "@/data/site-announcements";

// Mock next/navigation useRouter and usePathname for TopShell / SiteHeader
const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  usePathname: () => "/lab/library",
}));

const mockAnnouncements: Announcement[] = [
  {
    id: "test-ann-1",
    message: "ARCHIVE EDIT ANNOUNCEMENT",
    type: "campaign",
    enabled: true,
    priority: 1,
  },
];

function renderWithProviders(ui: React.ReactElement, defaultMode: "customer" | "lab" = "customer") {
  return render(
    <CartProvider>
      <LabModeProvider defaultMode={defaultMode}>
        {ui}
        <LabPersistentSwitcher />
      </LabModeProvider>
    </CartProvider>
  );
}

describe("LabLibraryView (Dual-Plane Design System Archives)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    MotionGlobalConfig.skipAnimations = true;
  });

  afterEach(() => {
    window.localStorage.clear();
    MotionGlobalConfig.skipAnimations = false;
  });

  it("renders in customer view mode by default with authentic TopShell and Footer, suppressing dev noise", () => {
    renderWithProviders(<LabLibraryView announcements={mockAnnouncements} />, "customer");

    // TopShell Announcement is visible
    expect(screen.getByText("ARCHIVE EDIT ANNOUNCEMENT")).toBeInTheDocument();

    // Customer-facing heading
    expect(screen.getByText(/Design Milestones & Proven Systems/i)).toBeInTheDocument();
    expect(screen.getByText(/Atelier Archives & Innovations/i)).toBeInTheDocument();

    // Authentic Footer is mounted
    expect(screen.getByText(/All rights reserved/i)).toBeInTheDocument();

    // Dev source file paths and dev footer are suppressed in Customer View
    expect(screen.queryByText(/Source: src\//i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Dopeboy Commerce Proving Ground Framework/i)).not.toBeInTheDocument();

    // Lab navigation header is NOT mounted
    expect(screen.queryByText("DOPEBOY LAB")).not.toBeInTheDocument();
  });

  it("renders in lab inspector mode with LabNavigation and code telemetry", () => {
    renderWithProviders(<LabLibraryView announcements={mockAnnouncements} />, "lab");

    // Lab Navigation is mounted
    expect(screen.getByText("DOPEBOY LAB")).toBeInTheDocument();

    // Engineering lab heading
    expect(screen.getByText(/Proving Grounds Library/i)).toBeInTheDocument();
    expect(screen.getByText(/Design System & Architecture Archives/i)).toBeInTheDocument();

    // Source code paths are visible in Lab Inspector
    expect(screen.getAllByText(/Source:/i).length).toBeGreaterThanOrEqual(1);

    // Dev footer is mounted
    expect(screen.getByText(/Dopeboy Commerce Proving Ground Framework/i)).toBeInTheDocument();

    // TopShell announcement & authentic Footer are unmounted
    expect(screen.queryByText("ARCHIVE EDIT ANNOUNCEMENT")).not.toBeInTheDocument();
    expect(screen.queryByText(/All rights reserved/i)).not.toBeInTheDocument();
  });

  it("switches smoothly between Customer View and Lab Inspector when toggling switcher", () => {
    renderWithProviders(<LabLibraryView announcements={mockAnnouncements} />, "customer");

    // Initially in Customer View
    expect(screen.getByText(/Design Milestones & Proven Systems/i)).toBeInTheDocument();
    expect(screen.queryByText("DOPEBOY LAB")).not.toBeInTheDocument();

    // Switch to Lab Inspector
    const labBtn = screen.getByRole("button", { name: /lab inspector/i });
    fireEvent.click(labBtn);

    expect(screen.getByText("DOPEBOY LAB")).toBeInTheDocument();
    expect(screen.getByText(/Proving Grounds Library/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Source:/i).length).toBeGreaterThanOrEqual(1);

    // Switch back to Customer View
    const customerBtn = screen.getByRole("button", { name: /customer view/i });
    fireEvent.click(customerBtn);

    expect(screen.getByText(/Design Milestones & Proven Systems/i)).toBeInTheDocument();
    expect(screen.queryByText("DOPEBOY LAB")).not.toBeInTheDocument();
  });
});
