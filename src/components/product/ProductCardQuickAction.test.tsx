import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MotionGlobalConfig } from "framer-motion";
import ProductCard from "./ProductCard";
import { CartProvider, useCart } from "@/lib/cart/cartStore";
import type { Product } from "@/types/commerce";

const mockProductA: Product = {
  id: "prod-a",
  slug: "prod-a",
  publicName: "Acid Wash Vintage Tee",
  publicDescription: "Description",
  category: "T-SHIRTS",
  collections: ["new-arrivals"],
  currency: "NGN",
  availability: "in_stock",
  tags: ["tees"],
  retailPrice: 32000,
  images: [{ id: "1", url: "/img1.jpg", altText: "Front" }],
  variants: [
    {
      id: "var-a-s",
      name: "S",
      sku: "a-s",
      availability: "in_stock",
      options: { size: "S" },
    },
    {
      id: "var-a-m",
      name: "M",
      sku: "a-m",
      availability: "in_stock",
      options: { size: "M" },
    },
  ],
};

const mockProductB: Product = {
  id: "prod-b",
  slug: "prod-b",
  publicName: "Cyber-Grid Boxy Tee",
  publicDescription: "Description",
  category: "T-SHIRTS",
  collections: ["new-arrivals"],
  currency: "NGN",
  availability: "in_stock",
  tags: ["tees"],
  retailPrice: 30000,
  images: [{ id: "2", url: "/img2.jpg", altText: "Front" }],
  variants: [
    {
      id: "var-b-s",
      name: "S",
      sku: "b-s",
      availability: "in_stock",
      options: { size: "S" },
    },
    {
      id: "var-b-m",
      name: "M",
      sku: "b-m",
      availability: "in_stock",
      options: { size: "M" },
    },
  ],
};

function CartStatus() {
  const { items, isOpen } = useCart();
  return (
    <div data-testid="cart-status">
      <span data-testid="cart-open">{isOpen ? "OPEN" : "CLOSED"}</span>
      <span data-testid="cart-count">{items.length}</span>
      <span data-testid="cart-variant">{items[0]?.variantId}</span>
    </div>
  );
}

describe("ProductCard Quick Action & Cart Integration", () => {
  beforeEach(() => {
    localStorage.clear();
    MotionGlobalConfig.skipAnimations = true;
  });

  afterEach(() => {
    MotionGlobalConfig.skipAnimations = false;
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it("enforces mutual exclusion: opening card B closes card A", async () => {
    render(
      <CartProvider>
        <ProductCard product={mockProductA} />
        <ProductCard product={mockProductB} />
      </CartProvider>
    );

    // Open card A
    const configureBtnA = screen.getByLabelText(`Configure ${mockProductA.publicName}`);
    fireEvent.click(configureBtnA);

    // Card A is now in 'size' stage
    expect(await screen.findByLabelText("Select size S")).toBeInTheDocument();

    // Now open card B
    const configureBtnB = screen.getByLabelText(`Configure ${mockProductB.publicName}`);
    fireEvent.click(configureBtnB);

    // Mutual exclusion: only one card open at a time across the page
    await waitFor(() => {
      expect(screen.getAllByLabelText("Select size S")).toHaveLength(1);
    });
  });

  it("closes expanded card on outside click", async () => {
    render(
      <CartProvider>
        <div data-testid="outside-area">Outside</div>
        <ProductCard product={mockProductA} />
      </CartProvider>
    );

    // Open card A
    const configureBtn = screen.getByLabelText(`Configure ${mockProductA.publicName}`);
    fireEvent.click(configureBtn);

    expect(await screen.findByLabelText("Select size S")).toBeInTheDocument();

    // Click outside
    fireEvent.mouseDown(screen.getByTestId("outside-area"));

    await waitFor(() => {
      expect(screen.queryByLabelText("Select size S")).not.toBeInTheDocument();
    });
  });

  it("closes expanded card on mouse leave after debounce buffer", async () => {
    const { container } = render(
      <CartProvider>
        <ProductCard product={mockProductA} />
      </CartProvider>
    );

    // Open card A
    const configureBtn = screen.getByLabelText(`Configure ${mockProductA.publicName}`);
    fireEvent.click(configureBtn);

    expect(await screen.findByLabelText("Select size S")).toBeInTheDocument();

    // Mouse leaves card container
    const cardEl = container.firstChild as HTMLElement;
    fireEvent.mouseLeave(cardEl);

    await waitFor(
      () => {
        expect(screen.queryByLabelText("Select size S")).not.toBeInTheDocument();
      },
      { timeout: 1000 }
    );
  });

  it("adds the selected variant to cart and opens Your Bag drawer upon variant selection", async () => {
    const onAddToCart = vi.fn();
    render(
      <CartProvider>
        <CartStatus />
        <ProductCard product={mockProductA} onAddToCart={onAddToCart} />
      </CartProvider>
    );

    expect(screen.getByTestId("cart-open")).toHaveTextContent("CLOSED");
    expect(screen.getByTestId("cart-count")).toHaveTextContent("0");

    // Open card A
    const configureBtn = screen.getByLabelText(`Configure ${mockProductA.publicName}`);
    fireEvent.click(configureBtn);

    // Select Size M
    const sizeMBtn = await screen.findByLabelText("Select size M");
    fireEvent.click(sizeMBtn);

    // Item should immediately be added to cart with exact variant
    expect(screen.getByTestId("cart-count")).toHaveTextContent("1");
    expect(screen.getByTestId("cart-variant")).toHaveTextContent("var-a-m");
    expect(onAddToCart).toHaveBeenCalledExactlyOnceWith("var-a-m");

    // After the confirmation choreography (400ms), Your Bag opens
    await waitFor(
      () => {
        expect(screen.getByTestId("cart-open")).toHaveTextContent("OPEN");
      },
      { timeout: 1500 }
    );
  });

  it("adds the selected variant, confirms below title for 2.5s, omits on-image pill, and keeps the drawer closed when suppressed", async () => {
    const onAddToCart = vi.fn();
    const cartEvents: CustomEvent[] = [];
    const onCartEvent = (e: Event) => cartEvents.push(e as CustomEvent);
    window.addEventListener("dopeboy:cart-item-added", onCartEvent);

    try {
      render(
        <CartProvider>
          <CartStatus />
          <ProductCard product={mockProductA} suppressDrawerOpen onAddToCart={onAddToCart} />
        </CartProvider>
      );

      // Initial state: editorial spec is visible
      expect(screen.getByText("Premium Cotton")).toBeInTheDocument();

      // Open card and select size M
      const configureBtn = screen.getByLabelText(`Configure ${mockProductA.publicName}`);
      fireEvent.click(configureBtn);

      const sizeMBtn = await screen.findByLabelText("Select size M");
      fireEvent.click(sizeMBtn);

      expect(screen.getByTestId("cart-count")).toHaveTextContent("1");
      expect(screen.getByTestId("cart-variant")).toHaveTextContent("var-a-m");
      expect(onAddToCart).toHaveBeenCalledExactlyOnceWith("var-a-m");
      expect(cartEvents).toHaveLength(1);
      expect(cartEvents[0].detail.variant.id).toBe("var-a-m");

      // 1. On-image added pill is completely omitted (no redundant popup)
      expect(screen.queryByText(/ADDED ·/i)).not.toBeInTheDocument();

      // 2. Emerald selection notice is displayed below title
      const notice = await screen.findByText("Selected: M");
      expect(notice).toBeInTheDocument();
      expect(notice).toHaveClass("text-emerald-600");

      // 3. Editorial spec is not in the DOM while notice is active, locking out hover flicker
      expect(screen.queryByText("Premium Cotton")).not.toBeInTheDocument();

      // 4. Configure button returns immediately and drawer stays closed beyond 400ms
      await screen.findByLabelText(`Configure ${mockProductA.publicName}`, {}, { timeout: 1500 });
      await new Promise((r) => setTimeout(r, 450));
      expect(screen.getByTestId("cart-open")).toHaveTextContent("CLOSED");

      // 5. After 2.5s duration, notice expires and editorial spec gracefully returns
      await waitFor(
        () => {
          expect(screen.queryByText("Selected: M")).not.toBeInTheDocument();
          expect(screen.getByText("Premium Cotton")).toBeInTheDocument();
        },
        { timeout: 3500 }
      );
    } finally {
      window.removeEventListener("dopeboy:cart-item-added", onCartEvent);
    }
  });

  it("clears active selection notice immediately when user starts a new selection", async () => {
    render(
      <CartProvider>
        <ProductCard product={mockProductA} suppressDrawerOpen />
      </CartProvider>
    );

    // Add size S
    const configureBtn = screen.getByLabelText(`Configure ${mockProductA.publicName}`);
    fireEvent.click(configureBtn);
    const sizeSBtn = await screen.findByLabelText("Select size S");
    fireEvent.click(sizeSBtn);

    // Notice is active
    const notice = await screen.findByText("Selected: S");
    expect(notice).toBeInTheDocument();

    // Click configure again to select another variant (re-query the freshly mounted idle button)
    const reconfigureBtn = await screen.findByLabelText(`Configure ${mockProductA.publicName}`);
    fireEvent.click(reconfigureBtn);

    // Notice should clear immediately upon starting expansion
    await waitFor(() => {
      expect(screen.queryByText("Selected: S")).not.toBeInTheDocument();
    });
    expect(await screen.findByLabelText("Select size M")).toBeInTheDocument();
  });

  it("only offers colors that exist for the chosen size and excludes out-of-stock variants", async () => {
    const product: Product = {
      ...mockProductA,
      variants: [
        { ...mockProductA.variants[0], options: { size: "S", color: "Red" } },
        { ...mockProductA.variants[1], options: { size: "M", color: "Blue" } },
        {
          id: "var-a-m-oos",
          name: "M Green",
          sku: "a-m-green",
          availability: "out_of_stock",
          options: { size: "M", color: "Green" },
        },
      ],
    };
    render(
      <CartProvider>
        <CartStatus />
        <ProductCard product={product} />
      </CartProvider>
    );
    fireEvent.click(screen.getByLabelText(`Configure ${product.publicName}`));
    fireEvent.click(await screen.findByLabelText("Select size M"));
    expect(await screen.findByLabelText("Select color Blue")).toBeInTheDocument();
    expect(screen.queryByLabelText("Select color Red")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Select color Green")).not.toBeInTheDocument();
  });

  it("does not confirm when no real variant exists", () => {
    const product = { ...mockProductA, variants: [] };
    const onAddToCart = vi.fn();
    render(
      <CartProvider>
        <CartStatus />
        <ProductCard product={product} onAddToCart={onAddToCart} />
      </CartProvider>
    );
    fireEvent.click(screen.getByLabelText(`Configure ${product.publicName}`));
    expect(screen.getByRole("status")).toHaveTextContent("Choose an available option");
    expect(screen.getByTestId("cart-count")).toHaveTextContent("0");
    expect(onAddToCart).not.toHaveBeenCalled();
  });

  it("does not confirm when the cart rejects a selected variant", () => {
    const product = {
      ...mockProductA,
      retailPrice: -1,
      variants: [mockProductA.variants[0]],
    };
    const onAddToCart = vi.fn();
    render(
      <CartProvider>
        <CartStatus />
        <ProductCard product={product} onAddToCart={onAddToCart} />
      </CartProvider>
    );
    fireEvent.click(screen.getByLabelText(`Configure ${product.publicName}`));
    expect(screen.getByRole("status")).toHaveTextContent("Could not add");
    expect(screen.getByTestId("cart-count")).toHaveTextContent("0");
    expect(onAddToCart).not.toHaveBeenCalled();
  });
});
