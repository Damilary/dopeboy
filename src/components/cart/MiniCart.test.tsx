import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
import { MotionGlobalConfig } from "framer-motion";
import MiniCart from "./MiniCart";
import { CartProvider, useCart } from "@/lib/cart/cartStore";
import type { Product, ProductVariant } from "@/types/commerce";

// Mock next/navigation useRouter
const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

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

describe("Canonical MiniCart Production Reusable", () => {
  beforeEach(() => {
    MotionGlobalConfig.skipAnimations = true;
    mockPush.mockReset();
    vi.spyOn(window, "open").mockImplementation(() => null);
  });

  afterEach(() => {
    MotionGlobalConfig.skipAnimations = false;
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("Tier 1: Displays notification toast when dopeboy:cart-item-added is dispatched", async () => {
    render(
      <CartProvider>
        <MiniCart />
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
    expect(screen.getByText(/SIZE M/i)).toBeInTheDocument();
  });

  it("Tier 2: Docked pill launcher opens 370px companion popover with items", async () => {
    render(
      <CartProvider>
        <AddItemButton />
        <MiniCart />
      </CartProvider>
    );

    fireEvent.click(screen.getByTestId("add-item-btn"));
    const openPill = screen.getByLabelText(/Open Mini-Cart/i);
    expect(openPill).toBeInTheDocument();
    expect(screen.getByText("₦28,000")).toBeInTheDocument();

    fireEvent.click(openPill);

    // Popover is open
    expect(screen.getByText(/Your Bag \(1\)/i)).toBeInTheDocument();
    expect(screen.getByText("Lagos High-Life Heavyweight Tee")).toBeInTheDocument();
    expect(screen.getByText("Selected")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Decrease quantity/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Increase quantity/i })).toBeInTheDocument();
  });

  it("Tier 3: Primary CTA routes cleanly to /checkout", () => {
    render(
      <CartProvider>
        <AddItemButton />
        <MiniCart />
      </CartProvider>
    );

    fireEvent.click(screen.getByTestId("add-item-btn"));
    fireEvent.click(screen.getByLabelText(/Open Mini-Cart/i));

    const checkoutBtn = screen.getByRole("button", { name: /Proceed to Checkout/i });
    expect(checkoutBtn).toBeInTheDocument();

    fireEvent.click(checkoutBtn);
    expect(mockPush).toHaveBeenCalledWith("/checkout");
  });

  it("Tier 3: Secondary CTA dispatches authentic WhatsApp concierge order", () => {
    render(
      <CartProvider>
        <AddItemButton />
        <MiniCart />
      </CartProvider>
    );

    fireEvent.click(screen.getByTestId("add-item-btn"));
    fireEvent.click(screen.getByLabelText(/Open Mini-Cart/i));

    const waBtn = screen.getByRole("button", { name: /WhatsApp Order/i });
    expect(waBtn).toBeInTheDocument();

    fireEvent.click(waBtn);
    expect(window.open).toHaveBeenCalledWith(
      expect.stringContaining("https://wa.me/2348140000000?text="),
      "_blank",
      "noopener,noreferrer"
    );
  });

  it("Pinning: Single click pins session; close button resets session pin", async () => {
    render(
      <CartProvider>
        <AddItemButton />
        <MiniCart />
      </CartProvider>
    );

    fireEvent.click(screen.getByTestId("add-item-btn"));
    fireEvent.click(screen.getByLabelText(/Open Mini-Cart/i));

    const pinBtn = screen.getByRole("button", { name: /Pin cart/i });
    expect(pinBtn).toBeInTheDocument();

    // Click to pin session
    fireEvent.click(pinBtn);
    expect(screen.getByLabelText(/click to unpin/i)).toBeInTheDocument();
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

  it("Quantity mutation: increment, decrement, and item removal", async () => {
    render(
      <CartProvider>
        <AddItemButton />
        <MiniCart />
      </CartProvider>
    );

    fireEvent.click(screen.getByTestId("add-item-btn"));
    fireEvent.click(screen.getByLabelText(/Open Mini-Cart/i));

    // Increase
    const incBtn = screen.getByRole("button", { name: /Increase quantity/i });
    fireEvent.click(incBtn);
    expect(screen.getAllByText("2").length).toBeGreaterThanOrEqual(1);

    // Decrease
    const decBtn = screen.getByRole("button", { name: /Decrease quantity/i });
    fireEvent.click(decBtn);
    expect(screen.getAllByText("1").length).toBeGreaterThanOrEqual(1);

    // Remove
    const removeBtn = screen.getByRole("button", { name: /Remove item/i });
    fireEvent.click(removeBtn);

    // Empty state
    expect(screen.getByText(/Your bag is empty/i)).toBeInTheDocument();
  });
});
