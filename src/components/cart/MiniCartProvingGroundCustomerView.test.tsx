import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MotionGlobalConfig } from "framer-motion";
import MiniCartProvingGround from "./MiniCartProvingGround";
import { LabModeProvider } from "@/components/lab/LabModeContext";
import LabPersistentSwitcher from "@/components/lab/LabPersistentSwitcher";
import { CartProvider } from "@/lib/cart/cartStore";
import type { Announcement } from "@/data/site-announcements";

// Mock next/navigation useRouter and usePathname for TopShell / SiteHeader
const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
  usePathname: () => "/lab/mini-cart",
}));

const mockAnnouncements: Announcement[] = [
  {
    id: "test-ann-cart",
    message: "CART EXPERIENCE ANNOUNCEMENT",
    type: "campaign",
    enabled: true,
    priority: 1,
  },
];

function renderInCustomerView(ui: React.ReactElement) {
  return render(
    <CartProvider>
      <LabModeProvider defaultMode="customer">
        {ui}
        <LabPersistentSwitcher />
      </LabModeProvider>
    </CartProvider>
  );
}

describe("MiniCartProvingGround (Customer View Plane)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    MotionGlobalConfig.skipAnimations = true;
    vi.spyOn(window, "open").mockImplementation(() => null);
  });

  afterEach(() => {
    window.localStorage.clear();
    MotionGlobalConfig.skipAnimations = false;
    vi.restoreAllMocks();
  });

  it("mounts authentic TopShell and Footer in Customer View, suppressing the dev console utility bar", () => {
    renderInCustomerView(<MiniCartProvingGround announcements={mockAnnouncements} />);

    // TopShell Announcement is visible
    expect(screen.getByText("CART EXPERIENCE ANNOUNCEMENT")).toBeInTheDocument();

    // Authentic storefront logo link is visible
    expect(screen.getByRole("link", { name: /dopeboy — back to homepage/i })).toBeInTheDocument();

    // Customer-facing heading is rendered
    expect(screen.getByText(/Dopeboy Signature Edit/i)).toBeInTheDocument();
    expect(screen.getByText(/Core Collection/i)).toBeInTheDocument();

    // Dev utility bar ("Console: Trigger Add Notification", "Reset Baseline Bag", "Pin Mode:") is completely suppressed
    expect(screen.queryByText(/Console:/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Trigger Add Notification/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Reset Baseline Bag/i })).not.toBeInTheDocument();

    // Authentic Footer is mounted
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();

    // Lab navigation header is NOT mounted
    expect(screen.queryByText("DOPEBOY LAB")).not.toBeInTheDocument();
  });

  it("allows adding pieces and opening mini-cart drawer in Customer View", () => {
    renderInCustomerView(<MiniCartProvingGround announcements={mockAnnouncements} />);

    // Launcher pill is docked at bottom-right
    const launcher = screen.getByRole("button", { name: /Open Mini-Cart/i });
    expect(launcher).toBeInTheDocument();

    // Add a piece to bag
    const addBtns = screen.getAllByRole("button", { name: /Add to Bag/i });
    fireEvent.click(addBtns[0]);

    // Active notification toast slides in
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.getByText(/Piece Added to Bag/i)).toBeInTheDocument();

    // Mini-cart drawer opens from launcher pill
    fireEvent.click(launcher);
    expect(screen.getByRole("button", { name: "Close Mini-Cart" })).toBeInTheDocument();
  });
});
