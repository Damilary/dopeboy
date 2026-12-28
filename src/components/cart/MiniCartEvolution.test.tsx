import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
import { MotionGlobalConfig } from "framer-motion";
import MiniCartEvolution from "./MiniCartEvolution";
import { CartProvider, useCart } from "@/lib/cart/cartStore";
import type { Product, ProductVariant } from "@/types/commerce";

const mockVariant: ProductVariant = {
  id: "var-1",
  name: "M",
  sku: "DBY-TEE-01-M",
  availability: "in_stock",
  price: 28000,
  options: { size: "M" },
};

const mockProduct: Product = {
  id: "prod-1",
  slug: "lagos-high-life-tee",
  publicName: "Lagos High-Life Heavyweight Tee",
  publicDescription: "Luxury streetwear tee crafted from 280gsm cotton.",
  category: "T-SHIRTS",
  collections: ["featured"],
  currency: "NGN",
  availability: "in_stock",
  tags: ["tee"],
  retailPrice: 28000,
  images: [{ id: "img-1", url: "/tee.jpg", altText: "Front" }],
  variants: [mockVariant],
};

function AddItemButton() {
  const { addItem } = useCart();
  return (
    <button
      data-testid="add-item-btn"
      onClick={() => addItem(mockProduct, mockVariant, 1)}
    >
      Add Mock Item
    </button>
  );
}

describe("MiniCartEvolution Component", () => {
  beforeEach(() => {
    MotionGlobalConfig.skipAnimations = true;
    vi.spyOn(window, "open").mockImplementation(() => null);
  });

  afterEach(() => {
    MotionGlobalConfig.skipAnimations = false;
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("Tier 1: Displays discreet luxury toast and jiggle micro-interaction when dopeboy:cart-item-added is dispatched", async () => {
    render(
      <CartProvider>
        <MiniCartEvolution />
      </CartProvider>
    );

    expect(screen.queryByText(/Piece Added to Bag/i)).not.toBeInTheDocument();

    act(() => {
      window.dispatchEvent(
        new CustomEvent("dopeboy:cart-item-added", {
          detail: {
            product: mockProduct,
            variant: mockVariant,
            quantity: 1,
          },
        })
      );
    });

    expect(screen.getByText(/Piece Added to Bag/i)).toBeInTheDocument();
    expect(screen.getByText("Lagos High-Life Heavyweight Tee")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "View Bag" })).toBeInTheDocument();
  });

  it("Tier 2: Docked pill renders item count and subtotal when items exist in cart", () => {
    render(
      <CartProvider>
        <AddItemButton />
        <MiniCartEvolution />
      </CartProvider>
    );

    // Initial: cart is empty, docked pill not visible
    expect(screen.queryByLabelText(/Open Mini-Cart/i)).not.toBeInTheDocument();

    // Add item
    fireEvent.click(screen.getByTestId("add-item-btn"));

    // Docked pill should now appear with count '1'
    const openPill = screen.getByLabelText(/Open Mini-Cart/i);
    expect(openPill).toBeInTheDocument();
    expect(openPill).toHaveTextContent("1");
    expect(openPill).toHaveTextContent("₦28,000");
  });

  it("Tier 2: Clicking docked pill opens sleek luxury drawer with items and frictionless close", async () => {
    render(
      <CartProvider>
        <AddItemButton />
        <MiniCartEvolution />
      </CartProvider>
    );

    fireEvent.click(screen.getByTestId("add-item-btn"));
    const openPill = screen.getByLabelText(/Open Mini-Cart/i);
    fireEvent.click(openPill);

    // Drawer should be open
    expect(screen.getByText(/Your Bag \(1\)/i)).toBeInTheDocument();
    expect(screen.getByText("Lagos High-Life Heavyweight Tee")).toBeInTheDocument();
    
    // Check 2-zone layout and full-bleed dividers
    const closeBtn = screen.getByRole("button", { name: /Close Mini-Cart/i });
    expect(closeBtn).toBeInTheDocument();
    expect(closeBtn.className).toContain("hover:text-rose-600");

    // Item card Zone 2 action controls
    expect(screen.getByText("Selected")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Decrease quantity/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Increase quantity/i })).toBeInTheDocument();

    // Frictionless 1-tap close
    fireEvent.click(closeBtn);

    // Drawer closes smoothly
    await waitFor(() => {
      expect(screen.queryByText(/Your Bag \(1\)/i)).not.toBeInTheDocument();
    });
  });

  it("Tier 3: Direct 1-tap WhatsApp Concierge dispatch without modal trap", () => {
    render(
      <CartProvider>
        <AddItemButton />
        <MiniCartEvolution />
      </CartProvider>
    );

    fireEvent.click(screen.getByTestId("add-item-btn"));
    fireEvent.click(screen.getByLabelText(/Open Mini-Cart/i));

    // Click WhatsApp concierge button
    const waButton = screen.getByRole("button", { name: /WhatsApp Order/i });
    fireEvent.click(waButton);

    // Direct dispatch executed (window.open called) and inline confirmation banner shown
    expect(window.open).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/Concierge Order Staged/i)).toBeInTheDocument();
  });

  it("Tier 3: Instant Checkout expands inline checkout inside drawer with zero arrows", () => {
    render(
      <CartProvider>
        <AddItemButton />
        <MiniCartEvolution />
      </CartProvider>
    );

    fireEvent.click(screen.getByTestId("add-item-btn"));
    fireEvent.click(screen.getByLabelText(/Open Mini-Cart/i));

    // Click Instant Checkout button
    const payOnlineButton = screen.getByRole("button", { name: /Instant Checkout/i });
    fireEvent.click(payOnlineButton);

    // Inline Paystack form active within drawer
    expect(screen.getByText(/Pay Online with Paystack/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Damilare Adebayo/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/client@crestoraventures.com/i)).toBeInTheDocument();

    // Frictionless back to bag button
    const backBtn = screen.getByRole("button", { name: /Back to Bag/i });
    expect(backBtn).toBeInTheDocument();
    fireEvent.click(backBtn);
    expect(screen.getByText(/Your Bag \(1\)/i)).toBeInTheDocument();
  });

  it("Notification Toaster: Consecutive adds on same piece display dynamic multiplier badge", () => {
    render(
      <CartProvider>
        <MiniCartEvolution />
      </CartProvider>
    );

    // Initial add: piece added
    act(() => {
      window.dispatchEvent(
        new CustomEvent("dopeboy:cart-item-added", {
          detail: { product: mockProduct, variant: mockVariant, quantity: 1 },
        })
      );
    });
    expect(screen.getByText(/Piece Added to Bag/i)).toBeInTheDocument();
    expect(screen.queryByText(/× 2/i)).not.toBeInTheDocument();

    // Consecutive add: same piece added again
    act(() => {
      window.dispatchEvent(
        new CustomEvent("dopeboy:cart-item-added", {
          detail: { product: mockProduct, variant: mockVariant, quantity: 1 },
        })
      );
    });
    expect(screen.getByText("× 2")).toBeInTheDocument();

    // 3rd add: multiplier increments to × 3
    act(() => {
      window.dispatchEvent(
        new CustomEvent("dopeboy:cart-item-added", {
          detail: { product: mockProduct, variant: mockVariant, quantity: 1 },
        })
      );
    });
    expect(screen.getByText("× 3")).toBeInTheDocument();
  });

  it("Notification Toaster: Hover-pause freezes timer; mouse leave resumes dismissal", async () => {
    vi.useFakeTimers();

    render(
      <CartProvider>
        <MiniCartEvolution />
      </CartProvider>
    );

    act(() => {
      window.dispatchEvent(
        new CustomEvent("dopeboy:cart-item-added", {
          detail: { product: mockProduct, variant: mockVariant, quantity: 1 },
        })
      );
    });

    const toast = screen.getByRole("status");
    expect(toast).toBeInTheDocument();

    // Fast-forward 3000ms
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(screen.getByText(/Piece Added to Bag/i)).toBeInTheDocument();

    // Hover mouse on toast to freeze
    fireEvent.mouseEnter(toast);

    // Advance by 10,000ms while paused — toast should NOT dismiss
    act(() => {
      vi.advanceTimersByTime(10000);
    });
    expect(screen.getByText(/Piece Added to Bag/i)).toBeInTheDocument();

    // Mouse leave resumes countdown
    fireEvent.mouseLeave(toast);

    // Advance timers past remaining duration
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    vi.useRealTimers();

    await waitFor(() => {
      expect(screen.queryByText(/Piece Added to Bag/i)).not.toBeInTheDocument();
    });
  });

  it("Pinned Mini-Cart: Single click pins session (tapout disabled); closing via X resets pin", async () => {
    render(
      <CartProvider>
        <AddItemButton />
        <MiniCartEvolution />
      </CartProvider>
    );

    fireEvent.click(screen.getByTestId("add-item-btn"));
    fireEvent.click(screen.getByLabelText(/Open Mini-Cart/i));

    // Initially unpinned
    const pinBtn = screen.getByRole("button", { name: /Pin cart/i });
    expect(pinBtn).toBeInTheDocument();
    expect(screen.queryByText("PINNED")).not.toBeInTheDocument();

    // Single click: Pin for active session
    fireEvent.click(pinBtn);
    expect(screen.getByText("PINNED")).toBeInTheDocument();

    // Click outside on document body: tapout is suspended
    fireEvent.mouseDown(document.body);
    expect(screen.getByText(/Your Bag \(1\)/i)).toBeInTheDocument();

    // Explicit close via X button closes drawer AND unpins session pin
    const closeBtn = screen.getByRole("button", { name: /Close Mini-Cart/i });
    fireEvent.click(closeBtn);

    await waitFor(() => {
      expect(screen.queryByText(/Your Bag \(1\)/i)).not.toBeInTheDocument();
    });

    // Reopen drawer: pin has reset to unpinned default
    fireEvent.click(screen.getByLabelText(/Open Mini-Cart/i));
    expect(screen.queryByText("PINNED")).not.toBeInTheDocument();
  });

  it("Pinned Mini-Cart: Long press locks persistent pin across closes", async () => {
    vi.useFakeTimers();

    render(
      <CartProvider>
        <AddItemButton />
        <MiniCartEvolution />
      </CartProvider>
    );

    fireEvent.click(screen.getByTestId("add-item-btn"));
    fireEvent.click(screen.getByLabelText(/Open Mini-Cart/i));

    const pinBtn = screen.getByRole("button", { name: /Pin cart/i });

    // Long press 500ms
    fireEvent.pointerDown(pinBtn);
    act(() => {
      vi.advanceTimersByTime(550);
    });
    fireEvent.pointerUp(pinBtn);

    // Mode is now LOCKED
    expect(screen.getByText("LOCKED")).toBeInTheDocument();

    // Close via X
    const closeBtn = screen.getByRole("button", { name: /Close Mini-Cart/i });
    fireEvent.click(closeBtn);

    // Reopen drawer: LOCKED state persists!
    fireEvent.click(screen.getByLabelText(/Open Mini-Cart/i));
    expect(screen.getByText("LOCKED")).toBeInTheDocument();

    vi.useRealTimers();
  });

  it("Pinned Mini-Cart: In-cart addition while pinned suppresses floating toast and scrolls to item", () => {
    render(
      <CartProvider>
        <AddItemButton />
        <MiniCartEvolution />
      </CartProvider>
    );

    fireEvent.click(screen.getByTestId("add-item-btn"));
    fireEvent.click(screen.getByLabelText(/Open Mini-Cart/i));

    // Pin the cart
    const pinBtn = screen.getByRole("button", { name: /Pin cart/i });
    fireEvent.click(pinBtn);
    expect(screen.getByText("PINNED")).toBeInTheDocument();

    // Add item while open and pinned
    act(() => {
      window.dispatchEvent(
        new CustomEvent("dopeboy:cart-item-added", {
          detail: { product: mockProduct, variant: mockVariant, quantity: 1 },
        })
      );
    });

    // Floating notification toast should be SUPPRESSED (not rendered)
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});
