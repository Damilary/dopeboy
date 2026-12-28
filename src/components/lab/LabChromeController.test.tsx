import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MotionGlobalConfig } from "framer-motion";
import LabChromeController from "./LabChromeController";
import { LabModeProvider } from "./LabModeContext";
import LabPersistentSwitcher from "./LabPersistentSwitcher";
import { CartProvider } from "@/lib/cart/cartStore";
import type { Announcement } from "@/data/site-announcements";

// Mock next/navigation useRouter and usePathname
const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  usePathname: () => "/lab/editorial-moment",
}));

const mockAnnouncements: Announcement[] = [
  {
    id: "test-ann-1",
    message: "SPECIAL DROP ANNOUNCEMENT",
    mobileMessage: "SPECIAL DROP",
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

describe("LabChromeController (Dual-Plane Storefront Switcher)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    MotionGlobalConfig.skipAnimations = true;
  });

  afterEach(() => {
    window.localStorage.clear();
    MotionGlobalConfig.skipAnimations = false;
  });

  it("renders in customer view mode by default with authentic TopShell and Footer", () => {
    renderWithProviders(
      <LabChromeController announcements={mockAnnouncements}>
        <div data-testid="test-content">Homepage Sections Flow</div>
      </LabChromeController>,
      "customer"
    );

    // Customer mode buttons state
    const customerBtn = screen.getByRole("button", { name: /customer view/i });
    const labBtn = screen.getByRole("button", { name: /lab inspector/i });
    expect(customerBtn).toHaveAttribute("aria-pressed", "true");
    expect(labBtn).toHaveAttribute("aria-pressed", "false");

    // Children content rendered
    expect(screen.getByTestId("test-content")).toBeInTheDocument();

    // Authentic Storefront TopShell is mounted
    expect(screen.getByText("SPECIAL DROP ANNOUNCEMENT")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /dopeboy — back to homepage/i })).toBeInTheDocument();

    // Authentic Footer is mounted
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();

    // Lab navigation header is NOT mounted
    expect(screen.queryByText("DOPEBOY LAB")).not.toBeInTheDocument();
    expect(screen.queryByText(/Jump to Section 04/i)).not.toBeInTheDocument();
  });

  it("switches to Lab Inspector mode when clicking the Lab Inspector button", () => {
    renderWithProviders(
      <LabChromeController announcements={mockAnnouncements}>
        <div data-testid="test-content">Homepage Sections Flow</div>
      </LabChromeController>,
      "customer"
    );

    const labBtn = screen.getByRole("button", { name: /lab inspector/i });
    fireEvent.click(labBtn);

    // Lab Inspector active state
    expect(labBtn).toHaveAttribute("aria-pressed", "true");
    const customerBtn = screen.getByRole("button", { name: /customer view/i });
    expect(customerBtn).toHaveAttribute("aria-pressed", "false");

    // Lab Navigation & Telemetry Ribbon are mounted
    expect(screen.getByText("DOPEBOY LAB")).toBeInTheDocument();
    expect(screen.getByText(/Jump to Section 04/i)).toBeInTheDocument();
    expect(screen.getByText(/Staging Twin: Full Homepage Flow/i)).toBeInTheDocument();

    // TopShell announcement & Footer are unmounted
    expect(screen.queryByText("SPECIAL DROP ANNOUNCEMENT")).not.toBeInTheDocument();
    expect(screen.queryByRole("contentinfo")).not.toBeInTheDocument();

    // Content remains mounted seamlessly
    expect(screen.getByTestId("test-content")).toBeInTheDocument();
  });

  it("switches back to Customer View when clicking Customer View button", () => {
    renderWithProviders(
      <LabChromeController announcements={mockAnnouncements}>
        <div data-testid="test-content">Homepage Sections Flow</div>
      </LabChromeController>,
      "lab"
    );

    // Initial state is Lab
    expect(screen.getByText("DOPEBOY LAB")).toBeInTheDocument();

    // Click Customer View
    const customerBtn = screen.getByRole("button", { name: /customer view/i });
    fireEvent.click(customerBtn);

    // Customer View active
    expect(customerBtn).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("SPECIAL DROP ANNOUNCEMENT")).toBeInTheDocument();
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
    expect(screen.queryByText("DOPEBOY LAB")).not.toBeInTheDocument();
  });
});
