import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CartItem, Product, ProductVariant } from "@/types/commerce";

const bag = vi.hoisted(() => ({
  useMock: true,
  isOpen: false,
  persistence: "saved" as "saved" | "unavailable",
  reduceMotion: false,
  motionProps: [] as Array<{ initial: unknown; exit: unknown; transition: unknown }>,
  items: [] as CartItem[],
  closeCart: vi.fn(),
  removeItem: vi.fn(),
  updateQuantity: vi.fn(),
}));

vi.mock("@/lib/cart/cartStore", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/cart/cartStore")>();
  return {
    ...actual,
    useCart: () =>
      bag.useMock
        ? { ...bag, subtotal: bag.items.length ? 2500 : 0, itemCount: bag.items.length }
        : actual.useCart(),
  };
});

vi.mock("framer-motion", async () => {
  const React = await import("react");
  type MotionProps = React.HTMLAttributes<HTMLDivElement> & {
    initial?: unknown;
    animate?: unknown;
    exit?: unknown;
    transition?: unknown;
  };
  const Div = React.forwardRef<HTMLDivElement, MotionProps>(
    ({ children, initial, animate, exit, transition, ...props }, ref) => {
      bag.motionProps.push({ initial, exit, transition });
      void animate;
      return React.createElement("div", { ...props, ref }, children);
    }
  );
  Div.displayName = "MotionDiv";
  return {
    useReducedMotion: () => bag.reduceMotion,
    motion: { div: Div },
    AnimatePresence: ({ children }: { children: React.ReactNode }) => children,
  };
});

import CartDrawer from "./CartDrawer";
import { CartProvider, useCart } from "@/lib/cart/cartStore";

const product = (id: string) => ({
  id,
  slug: `slug-${id}`,
  publicName: `Item ${id}`,
  retailPrice: 1200,
  images: [],
});
const item = (id: string): CartItem => ({
  id: `line-${id}`,
  productId: id,
  variantId: `variant-${id}`,
  quantity: 2,
  product: {
    ...product(id),
    publicDescription: "Synthetic",
    category: "fixture",
    collections: [],
    variants: [],
    currency: "NGN",
    availability: "in_stock",
    tags: [],
  },
  variant: {
    id: `variant-${id}`,
    name: "Fixture",
    sku: `SKU-${id}`,
    availability: "in_stock",
    options: { color: "Black", size: "M" },
  },
});
const response = (products: unknown) => ({ ok: true, json: async () => ({ products }) });
const pending = () => {
  let resolve!: (value: unknown) => void;
  const promise = new Promise<unknown>((done) => {
    resolve = done;
  });
  return { promise, resolve };
};

let fetchMock: ReturnType<typeof vi.fn>;

describe("cart recommendations", () => {
  beforeEach(() => {
    bag.useMock = true;
    bag.isOpen = true;
    bag.persistence = "saved";
    bag.reduceMotion = false;
    bag.motionProps = [];
    bag.items = [item("bag")];
    bag.closeCart.mockReset();
    bag.removeItem.mockReset();
    bag.updateQuantity.mockReset();
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    document.body.style.overflow = "auto";
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    document.body.style.overflow = "";
  });

  it("does not fetch while closed or when the open bag is empty", () => {
    bag.isOpen = false;
    const view = render(<CartDrawer />);
    expect(fetchMock).not.toHaveBeenCalled();
    bag.isOpen = true;
    bag.items = [];
    view.rerender(<CartDrawer />);
    expect(screen.getByText("Your Bag is Empty")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("loads public featured candidates, excludes bag items, deduplicates and retains controls", async () => {
    fetchMock.mockResolvedValue(
      response([product("bag"), product("a"), product("a"), product("b"), product("c")])
    );
    const view = render(<CartDrawer />);
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock).toHaveBeenCalledWith("/api/products?featured=true&limit=8", {
      signal: expect.any(AbortSignal),
    });
    expect(await screen.findByRole("link", { name: /Item a/ })).toHaveAttribute("href", "/product/slug-a");
    expect(screen.getByRole("link", { name: /^Item b(?:\s|$)/ })).toHaveAttribute(
      "href",
      "/product/slug-b"
    );
    expect(screen.queryByRole("link", { name: /Item c/ })).not.toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Item bag/ })).toHaveLength(1);
    expect(screen.getByRole("dialog", { name: "Your Bag (1)" })).toHaveAttribute(
      "aria-modal",
      "true"
    );
    expect(screen.getByRole("button", { name: "Close cart" })).toHaveFocus();
    expect(document.body.style.overflow).toBe("hidden");
    expect(screen.getByText(/Illustrative prices and delivery scenarios/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Simulated Checkout/ })).toHaveAttribute(
      "href",
      "/checkout"
    );
    fireEvent.click(screen.getByRole("button", { name: "Increase quantity" }));
    fireEvent.click(screen.getByRole("button", { name: "Decrease quantity" }));
    fireEvent.click(screen.getByRole("button", { name: "Remove item" }));
    expect(bag.updateQuantity).toHaveBeenNthCalledWith(1, "line-bag", 3);
    expect(bag.updateQuantity).toHaveBeenNthCalledWith(2, "line-bag", 1);
    expect(bag.removeItem).toHaveBeenCalledWith("line-bag");
    fireEvent.click(screen.getByRole("button", { name: "Close cart" }));
    expect(bag.closeCart).toHaveBeenCalledOnce();
    bag.isOpen = false;
    view.rerender(<CartDrawer />);
    expect(document.body.style.overflow).toBe("auto");
  });

  it.each(["error", "http", "malformed", "missing-array", "invalid-json", "empty"])(
    "shows no fallback for %s responses",
    async (kind) => {
      if (kind === "error") fetchMock.mockRejectedValue(new Error("offline"));
      else if (kind === "http") fetchMock.mockResolvedValue({ ok: false });
      else if (kind === "missing-array")
        fetchMock.mockResolvedValue({ ok: true, json: async () => ({}) });
      else if (kind === "invalid-json")
        fetchMock.mockResolvedValue({
          ok: true,
          json: async () => {
            throw new Error("invalid JSON");
          },
        });
      else
        fetchMock.mockResolvedValue(
          response(kind === "empty" ? [] : [{ id: "bad", images: "invalid" }])
        );
      render(<CartDrawer />);
      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(fetchMock).toHaveBeenCalledOnce();
      expect(screen.queryByText("You Might Also Like")).not.toBeInTheDocument();
      expect(screen.getByText("Item bag")).toBeInTheDocument();
    }
  );

  it("clears already-rendered candidates when bag identities change", async () => {
    const next = pending();
    fetchMock
      .mockResolvedValueOnce(response([product("old")]))
      .mockReturnValueOnce(next.promise);
    const view = render(<CartDrawer />);
    expect(await screen.findByRole("link", { name: /Item old/ })).toBeInTheDocument();
    bag.items = [item("old")];
    view.rerender(<CartDrawer />);
    expect(screen.queryByText("You Might Also Like")).not.toBeInTheDocument();
    await act(async () => {
      next.resolve(response([product("old"), product("new")]));
    });
    expect(await screen.findByRole("link", { name: /Item new/ })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Item old/ })).toHaveLength(1);
  });

  it("aborts and ignores stale results when bag identities change", async () => {
    const first = pending();
    const second = pending();
    fetchMock.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    const view = render(<CartDrawer />);
    const signal = (fetchMock.mock.calls[0][1] as { signal: AbortSignal }).signal;
    bag.items = [item("a")];
    view.rerender(<CartDrawer />);
    expect(signal.aborted).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await act(async () => {
      first.resolve(response([product("stale")]));
    });
    expect(screen.queryByText("Item stale")).not.toBeInTheDocument();
    await act(async () => {
      second.resolve(response([product("a"), product("fresh")]));
    });
    expect(await screen.findByRole("link", { name: /Item fresh/ })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /Item a/ })).toHaveLength(1);
  });

  it("aborts on close and unmount and ignores late responses", async () => {
    const first = pending();
    const second = pending();
    fetchMock.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    const view = render(<CartDrawer />);
    const firstSignal = (fetchMock.mock.calls[0][1] as { signal: AbortSignal }).signal;
    bag.isOpen = false;
    view.rerender(<CartDrawer />);
    expect(firstSignal.aborted).toBe(true);
    await act(async () => {
      first.resolve(response([product("stale")]));
    });
    expect(screen.queryByText("Item stale")).not.toBeInTheDocument();
    bag.isOpen = true;
    view.rerender(<CartDrawer />);
    const secondSignal = (fetchMock.mock.calls[1][1] as { signal: AbortSignal }).signal;
    view.unmount();
    expect(secondSignal.aborted).toBe(true);
    await act(async () => {
      second.resolve(response([product("late")]));
    });
    await waitFor(() => expect(screen.queryByText("Item late")).not.toBeInTheDocument());
    expect(document.body.style.overflow).toBe("auto");
  });
});

describe("cart persistence and motion", () => {
  beforeEach(() => {
    bag.useMock = true;
    bag.isOpen = true;
    bag.persistence = "saved";
    bag.reduceMotion = false;
    bag.motionProps = [];
    bag.items = [item("bag")];
    fetchMock = vi.fn().mockResolvedValue(response([]));
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    document.body.style.overflow = "";
  });

  it("announces unavailable persistence without hiding the bag", () => {
    bag.persistence = "unavailable";
    render(<CartDrawer />);
    expect(screen.getByRole("status")).toHaveTextContent("changes may not be saved");
    expect(screen.getByText("Item bag")).toBeInTheDocument();
  });

  it.each([true, false])("honors reduced motion preference %s", (reduced) => {
    bag.reduceMotion = reduced;
    bag.items = [];
    render(<CartDrawer />);
    const drawerMotion = bag.motionProps.find((props) => props.transition);
    expect(drawerMotion?.initial).toEqual({ x: reduced ? 0 : "100%" });
    expect(drawerMotion?.exit).toEqual({ x: reduced ? 0 : "100%" });
    expect(drawerMotion?.transition).toMatchObject({ duration: reduced ? 0 : 0.4 });
  });
});

const mockVariant: ProductVariant = {
  id: "var-1",
  name: "M",
  sku: "DBY-TEE-01-M",
  availability: "in_stock",
  price: 28000,
  options: { color: "Onyx Black", size: "M" },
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

function CartTestController() {
  const { openCart, addItem } = useCart();
  return (
    <div>
      <button data-testid="open-empty-cart-btn" onClick={() => openCart()}>
        Open Empty Cart
      </button>
      <button
        data-testid="add-item-and-open-btn"
        onClick={() => {
          addItem(mockProduct, mockVariant, 1);
          openCart();
        }}
      >
        Add Item and Open
      </button>
    </div>
  );
}

describe("CartDrawer Component Suite", () => {
  beforeEach(() => {
    bag.useMock = false;
    bag.reduceMotion = false;
    localStorage.clear();
    fetchMock = vi.fn().mockResolvedValue(response([]));
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    localStorage.clear();
    document.body.style.overflow = "";
  });

  describe("Zero-Arrow Law Enforcement", () => {
    it("Simulated Checkout button contains no arrow glyphs or arrow icons", () => {
      render(
        <CartProvider>
          <CartTestController />
          <CartDrawer />
        </CartProvider>
      );

      fireEvent.click(screen.getByTestId("add-item-and-open-btn"));

      const checkoutLink = screen.getByRole("link", { name: /Simulated Checkout/i });
      expect(checkoutLink).toBeInTheDocument();
      expect(checkoutLink.textContent?.trim()).toBe("Simulated Checkout");

      // Verify no arrow characters or arrow SVGs exist inside the checkout link
      expect(checkoutLink.textContent).not.toMatch(/[→←↑↓➜➔➞➟\->]/);
      const svgs = checkoutLink.querySelectorAll("svg");
      expect(svgs.length).toBe(0);
    });

    it("ensures entire CartDrawer contains zero arrow icons", () => {
      render(
        <CartProvider>
          <CartTestController />
          <CartDrawer />
        </CartProvider>
      );

      fireEvent.click(screen.getByTestId("add-item-and-open-btn"));

      const dialog = screen.getByRole("dialog");
      const svgs = dialog.querySelectorAll("svg");
      // All rendered icons should only be ShoppingBag, X, Minus, Plus
      svgs.forEach((svg) => {
        const svgClasses = svg.getAttribute("class") || "";
        expect(svgClasses).not.toMatch(/arrow/i);
      });
    });
  });

  describe("Touch Target Envelope Compliance (>= 48px)", () => {
    it("close button satisfies >= 48x48px touch envelope", () => {
      render(
        <CartProvider>
          <CartTestController />
          <CartDrawer />
        </CartProvider>
      );

      fireEvent.click(screen.getByTestId("open-empty-cart-btn"));

      const closeBtn = screen.getByRole("button", { name: /Close cart/i });
      expect(closeBtn).toBeInTheDocument();
      expect(closeBtn.className).toContain("min-w-[48px]");
      expect(closeBtn.className).toContain("min-h-[48px]");
    });

    it("footer Continue Shopping button satisfies >= 48px touch height", () => {
      render(
        <CartProvider>
          <CartTestController />
          <CartDrawer />
        </CartProvider>
      );

      fireEvent.click(screen.getByTestId("add-item-and-open-btn"));

      const continueBtn = screen.getByRole("button", { name: /Continue Shopping/i });
      expect(continueBtn).toBeInTheDocument();
      expect(continueBtn.className).toContain("min-h-[48px]");
    });

    it("empty cart Continue Shopping button satisfies >= 48px touch height", () => {
      render(
        <CartProvider>
          <CartTestController />
          <CartDrawer />
        </CartProvider>
      );

      fireEvent.click(screen.getByTestId("open-empty-cart-btn"));

      const continueBtn = screen.getByRole("button", { name: /Continue Shopping/i });
      expect(continueBtn).toBeInTheDocument();
      expect(continueBtn.className).toContain("min-h-[48px]");
    });

    it("item remove button satisfies touch envelope with p-2 and after:inset-[-8px]", () => {
      render(
        <CartProvider>
          <CartTestController />
          <CartDrawer />
        </CartProvider>
      );

      fireEvent.click(screen.getByTestId("add-item-and-open-btn"));

      const removeBtn = screen.getByRole("button", { name: /Remove item/i });
      expect(removeBtn).toBeInTheDocument();
      expect(removeBtn.className).toContain("p-2");
      expect(removeBtn.className).toContain("after:inset-[-8px]");
    });
  });

  describe("Ergonomics & Safe-Area Inset Bottom", () => {
    it("footer applies safe-area-inset-bottom padding for mobile home indicator clearance", () => {
      const { container } = render(
        <CartProvider>
          <CartTestController />
          <CartDrawer />
        </CartProvider>
      );

      fireEvent.click(screen.getByTestId("add-item-and-open-btn"));

      const footer = container.querySelector(
        ".pb-\\[max\\(1\\.5rem\\,env\\(safe-area-inset-bottom\\,0px\\)\\)\\]"
      );
      expect(footer).toBeInTheDocument();
    });
  });

  describe("CartDrawer Interactive Behaviors", () => {
    it("renders empty cart state and closes on Continue Shopping click", async () => {
      render(
        <CartProvider>
          <CartTestController />
          <CartDrawer />
        </CartProvider>
      );

      fireEvent.click(screen.getByTestId("open-empty-cart-btn"));
      expect(screen.getByText(/Your Bag is Empty/i)).toBeInTheDocument();

      const continueBtn = screen.getByRole("button", { name: /Continue Shopping/i });
      fireEvent.click(continueBtn);

      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
    });

    it("closes drawer when close button is clicked", async () => {
      render(
        <CartProvider>
          <CartTestController />
          <CartDrawer />
        </CartProvider>
      );

      fireEvent.click(screen.getByTestId("add-item-and-open-btn"));
      expect(screen.getByRole("dialog")).toBeInTheDocument();

      const closeBtn = screen.getByRole("button", { name: /Close cart/i });
      fireEvent.click(closeBtn);

      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
    });

    it("allows increasing and decreasing quantity, and removing an item", () => {
      render(
        <CartProvider>
          <CartTestController />
          <CartDrawer />
        </CartProvider>
      );

      fireEvent.click(screen.getByTestId("add-item-and-open-btn"));
      expect(screen.getByText("Lagos High-Life Heavyweight Tee")).toBeInTheDocument();

      // Increase quantity
      const incBtn = screen.getByRole("button", { name: /Increase quantity/i });
      fireEvent.click(incBtn);
      expect(screen.getByText("2")).toBeInTheDocument();

      // Decrease quantity
      const decBtn = screen.getByRole("button", { name: /Decrease quantity/i });
      fireEvent.click(decBtn);
      expect(screen.getByText("1")).toBeInTheDocument();

      // Remove item
      const removeBtn = screen.getByRole("button", { name: /Remove item/i });
      fireEvent.click(removeBtn);

      expect(screen.getByText(/Your Bag is Empty/i)).toBeInTheDocument();
    });
  });
});
