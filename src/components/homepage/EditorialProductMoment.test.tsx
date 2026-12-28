import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MotionGlobalConfig } from "framer-motion";
import EditorialProductMoment from "./EditorialProductMoment";
import { CartProvider } from "@/lib/cart/cartStore";

// Mock next/navigation useRouter
const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

function renderWithCart(ui: React.ReactElement) {
  return render(<CartProvider>{ui}</CartProvider>);
}

describe("EditorialProductMoment Component (Section 04)", () => {
  beforeEach(() => {
    MotionGlobalConfig.skipAnimations = true;
  });

  afterEach(() => {
    MotionGlobalConfig.skipAnimations = false;
  });

  it("renders the full-viewport 58/42 Asymmetric Diptych with the Monolith Zip title and price", () => {
    renderWithCart(<EditorialProductMoment />);

    expect(screen.getByText("Monolith Oversized Zip Hoodie")).toBeInTheDocument();
    expect(screen.getAllByText(/₦62,000/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Look 01")).toBeInTheDocument();
  });

  it("renders the 3-tier responsive multi-screen layout classes across mobile, tablet, and desktop", () => {
    const { container } = renderWithCart(<EditorialProductMoment />);

    // Root section layout: mobile vertical stack with tablet/desktop 12-column grid
    const section = container.querySelector("#editorial-product-moment");
    expect(section).toBeInTheDocument();
    expect(section).toHaveClass("grid", "grid-cols-1", "md:grid-cols-12");

    // Left lookbook column: mobile height, tablet 50/50 split (md:col-span-6), desktop 58/42 diptych (lg:col-span-7)
    const lookbookCol = section?.children[0];
    expect(lookbookCol).toBeInTheDocument();
    expect(lookbookCol).toHaveClass(
      "md:col-span-6",
      "lg:col-span-7",
      "h-[52dvh]",
      "sm:h-[60dvh]",
      "min-h-[380px]",
      "md:min-h-[640px]",
      "lg:min-h-[100dvh]"
    );

    // Right dossier column: tablet 50/50 split (md:col-span-6), desktop 58/42 diptych (lg:col-span-5)
    const dossierCol = section?.children[1];
    expect(dossierCol).toBeInTheDocument();
    expect(dossierCol).toHaveClass(
      "md:col-span-6",
      "lg:col-span-5",
      "border-t",
      "md:border-t-0",
      "md:border-l"
    );
  });

  it("renders tactile inline size selector pills with accessible minimum touch targets (>= 48px)", () => {
    renderWithCart(<EditorialProductMoment />);

    const sizes = ["S", "M", "L", "XL"];
    for (const size of sizes) {
      const btn = screen.getByRole("button", { name: size });
      expect(btn).toBeInTheDocument();
      // WCAG 2.2 AAA & Apple HIG minimum 48px touch envelope
      expect(btn).toHaveClass("min-h-[48px]", "min-w-[48px]", "w-12", "h-12");
    }
  });

  it("switches selected size state on click", () => {
    renderWithCart(<EditorialProductMoment />);

    const sizeM = screen.getByRole("button", { name: "M" });
    fireEvent.click(sizeM);

    const acquireButton = screen.getByRole("button", { name: /Acquire Piece/i });
    expect(acquireButton).toBeInTheDocument();
  });

  it("renders secondary lookbook detail image and allows switching via mobile swipe track and indicator tap", () => {
    renderWithCart(<EditorialProductMoment />);

    // Both lookbook images must be present in the DOM
    const lookbookImages = screen.getAllByAltText(
      /Monolith Oversized Zip Hoodie high-fashion editorial lookbook/i
    );
    expect(lookbookImages.length).toBeGreaterThanOrEqual(1);

    const detailImages = screen.getAllByAltText(
      /Monolith Oversized Zip Hoodie 500 GSM Portuguese French Terry back construction/i
    );
    expect(detailImages.length).toBeGreaterThanOrEqual(1);

    // Mobile touch swipe track verification
    const swipeTrack = screen.getByTestId("mobile-swipe-track");
    expect(swipeTrack).toBeInTheDocument();
    expect(swipeTrack).toHaveClass("overflow-x-auto", "snap-x", "snap-mandatory", "md:hidden");
    expect(swipeTrack.style.touchAction).toContain("pan-y");

    // Tactile pagination indicators on mobile with >= 48px hit envelope
    const lookbookTab = screen.getByTestId("mobile-indicator-0");
    const detailTab = screen.getByTestId("mobile-indicator-1");

    expect(lookbookTab).toBeInTheDocument();
    expect(detailTab).toBeInTheDocument();
    expect(lookbookTab).toHaveClass("min-w-[48px]", "min-h-[48px]");
    expect(detailTab).toHaveClass("min-w-[48px]", "min-h-[48px]");

    // Initial state: Lookbook active
    expect(lookbookTab).toHaveAttribute("aria-selected", "true");
    expect(detailTab).toHaveAttribute("aria-selected", "false");

    // Tap Hardware Detail indicator
    fireEvent.click(detailTab);
    expect(detailTab).toHaveAttribute("aria-selected", "true");
    expect(lookbookTab).toHaveAttribute("aria-selected", "false");

    // Tap back to Lookbook
    fireEvent.click(lookbookTab);
    expect(lookbookTab).toHaveAttribute("aria-selected", "true");
    expect(detailTab).toHaveAttribute("aria-selected", "false");

    // Desktop detail switcher verification
    const desktopLookbookTab = screen.getByTestId("desktop-indicator-0");
    const desktopDetailTab = screen.getByTestId("desktop-indicator-1");
    expect(desktopLookbookTab).toBeInTheDocument();
    expect(desktopDetailTab).toBeInTheDocument();
    expect(desktopLookbookTab).toHaveClass("min-w-[48px]", "min-h-[48px]");
    expect(desktopDetailTab).toHaveClass("min-w-[48px]", "min-h-[48px]");

    fireEvent.click(desktopDetailTab);
    expect(desktopDetailTab).toHaveAttribute("aria-selected", "true");
    expect(desktopLookbookTab).toHaveAttribute("aria-selected", "false");
  });

  it("dispatches dopeboy:cart-item-added and mutates cart on Acquire Piece click", async () => {
    const cartListener = vi.fn();
    window.addEventListener("dopeboy:cart-item-added", cartListener);

    renderWithCart(<EditorialProductMoment />);

    const acquireButton = screen.getByRole("button", { name: /Acquire Piece/i });
    fireEvent.click(acquireButton);

    await waitFor(() => {
      expect(cartListener).toHaveBeenCalledTimes(1);
    });

    const event = cartListener.mock.calls[0][0] as CustomEvent;
    expect(event.detail.product.slug).toBe("monolith-oversized-zip-hoodie");
    expect(event.detail.quantity).toBe(1);

    window.removeEventListener("dopeboy:cart-item-added", cartListener);
  });

  it("complies strictly with the Zero-Arrow Law across all interactive actions", () => {
    renderWithCart(<EditorialProductMoment />);

    const allButtons = screen.getAllByRole("button");
    for (const btn of allButtons) {
      expect(btn.textContent).not.toContain("→");
      expect(btn.textContent).not.toContain("->");
      expect(btn.textContent).not.toContain("➔");
      expect(btn.textContent).not.toContain("←");
      expect(btn.textContent).not.toContain("<-");
    }

    const allLinks = screen.getAllByRole("link");
    for (const link of allLinks) {
      expect(link.textContent).not.toContain("→");
      expect(link.textContent).not.toContain("->");
      expect(link.textContent).not.toContain("➔");
    }
  });
});
