import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CartProvider } from "@/lib/cart/cartStore";
import { CATEGORIES, PRODUCTS } from "@/lib/catalog/data";
import QuickAddDrawer from "./QuickAddDrawer";

const navigation = vi.hoisted(() => ({
  push: vi.fn(),
  params: new URLSearchParams(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: navigation.push }),
  usePathname: () => "/shop",
  useSearchParams: () => navigation.params,
}));

import ProductGrid from "./ProductGrid";

describe("ProductGrid URL state", () => {
  beforeEach(() => {
    navigation.params = new URLSearchParams();
    navigation.push.mockClear();
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 1024 });
    document.body.style.overflow = "";
    Object.defineProperty(document, "scrollingElement", { configurable: true, value: document.documentElement });
    document.documentElement.scrollTo = vi.fn();
  });

  it("initializes category filtering from a canonical URL slug", () => {
    navigation.params = new URLSearchParams("category=denim");
    render(
      <CartProvider>
        <ProductGrid products={PRODUCTS} categories={CATEGORIES} />
      </CartProvider>,
    );

    expect(screen.getByText("2 items")).toBeInTheDocument();
    expect(screen.queryByText("Textured Knit Polo")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /filter products/i }));
    expect(screen.getAllByRole("button", { name: "Denim" })[0]).toHaveAttribute("aria-pressed", "true");
  });

  it("initializes supported sorting from the URL", () => {
    navigation.params = new URLSearchParams("sort=price-desc");
    render(
      <CartProvider>
        <ProductGrid products={PRODUCTS.slice(0, 3)} categories={CATEGORIES} />
      </CartProvider>,
    );

    expect(screen.getByRole("button", { name: "Price: High to Low" })).toBeInTheDocument();
  });

  it("falls back deterministically for invalid category and sort values", () => {
    navigation.params = new URLSearchParams("category=invalid-value&sort=unknown");
    render(
      <CartProvider>
        <ProductGrid products={PRODUCTS} categories={CATEGORIES} />
      </CartProvider>,
    );

    expect(screen.getByText(`${PRODUCTS.length} items`)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Featured" })).toBeInTheDocument();
  });

  it("keeps the centered catalogue context out of the narrow sticky controls", () => {
    render(
      <CartProvider>
        <ProductGrid products={PRODUCTS} categories={CATEGORIES} />
      </CartProvider>,
    );

    expect(screen.getByText("All Products")).toHaveClass("hidden", "lg:block");
  });

  it("announces filter and sort disclosure state to assistive technology", () => {
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 390 });
    render(
      <CartProvider>
        <ProductGrid products={PRODUCTS} categories={CATEGORIES} />
      </CartProvider>,
    );

    const filterButton = screen.getByRole("button", { name: /filter products/i });
    const sortButton = screen.getByRole("button", { name: "Featured" });
    expect(filterButton).toHaveAttribute("aria-expanded", "false");
    expect(sortButton).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(sortButton);
    expect(sortButton).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(screen.getByRole("button", { name: "Newest First" }));
    expect(sortButton).toHaveTextContent("Newest First");
    expect(sortButton).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(filterButton);
    expect(filterButton).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("dialog", { name: "Filters" })).toBeInTheDocument();
  });

  it("writes a selected category slug to the canonical shop URL", () => {
    render(
      <CartProvider>
        <ProductGrid products={PRODUCTS} categories={CATEGORIES} />
      </CartProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: /filter products/i }));
    fireEvent.click(screen.getAllByRole("button", { name: "Denim" })[0]);
    expect(navigation.push).toHaveBeenCalledWith("/shop?category=denim", { scroll: false });
  });

  it("keeps the mobile filter results action outside the scrolling filter options", () => {
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 390 });
    render(
      <CartProvider>
        <ProductGrid products={PRODUCTS} categories={CATEGORIES} />
      </CartProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: /filter products/i }));
    const dialog = screen.getByRole("dialog", { name: "Filters" });
    const dialogQueries = within(dialog);
    fireEvent.click(dialogQueries.getByRole("button", { name: "Denim" }));

    const options = dialogQueries.getByRole("group", { name: "Filter options" });
    const showResults = dialogQueries.getByRole("button", { name: `Show ${PRODUCTS.filter((product) => product.category === "denim").length} Results` });
    expect(options).toContainElement(dialogQueries.getByRole("button", { name: "Denim" }));
    expect(options).not.toContainElement(showResults);
  });

  it("writes supported sorting while preserving category state", () => {
    navigation.params = new URLSearchParams("category=denim");
    render(
      <CartProvider>
        <ProductGrid products={PRODUCTS} categories={CATEGORIES} initialCategory="denim" />
      </CartProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Featured" }));
    fireEvent.click(screen.getByRole("button", { name: "Price: High to Low" }));
    expect(navigation.push).toHaveBeenCalledWith("/shop?category=denim&sort=price-desc", { scroll: false });
  });

  it("shows numbered catalogue navigation while loading a normal catalogue automatically", () => {
    render(
      <CartProvider>
        <ProductGrid products={PRODUCTS} categories={CATEGORIES} />
      </CartProvider>,
    );

    expect(screen.getByRole("navigation", { name: "Catalogue pages" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Go to catalogue page 1" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: "Go to catalogue page 2" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Load More" })).not.toBeInTheDocument();

    const secondPageAnchor = document.querySelector<HTMLElement>('[data-catalogue-page="2"]');
    expect(secondPageAnchor).not.toBeNull();
    secondPageAnchor!.getBoundingClientRect = vi.fn(() => ({
      top: 600,
      bottom: 600,
      left: 0,
      right: 0,
      width: 0,
      height: 0,
      x: 0,
      y: 600,
      toJSON: () => ({}),
    }));
    fireEvent.click(screen.getByRole("button", { name: "Go to catalogue page 2" }));
    expect(screen.getByRole("button", { name: "Go to catalogue page 2" })).toHaveAttribute("aria-current", "page");
    expect(document.documentElement.scrollTo).toHaveBeenCalledWith({ top: 436, behavior: "auto" });
  });

  it("waits until more than 60 products before offering progressive loading", () => {
    const largeCatalogue = Array.from({ length: 61 }, (_, index) => {
      const source = PRODUCTS[index % PRODUCTS.length];
      return {
        ...source,
        id: `large-${index + 1}`,
        slug: `${source.slug}-${index + 1}`,
        publicName: `${source.publicName} ${index + 1}`,
      };
    });

    render(
      <CartProvider>
        <ProductGrid products={largeCatalogue} categories={CATEGORIES} />
      </CartProvider>,
    );

    expect(screen.getAllByRole("button", { name: /quick view/i })).toHaveLength(60);
    fireEvent.click(screen.getByRole("button", { name: "Load More" }));
    expect(screen.getAllByRole("button", { name: /quick view/i })).toHaveLength(61);
    expect(screen.queryByRole("button", { name: "Load More" })).not.toBeInTheDocument();
  });

  it("does not lock mobile shop scrolling from the hidden desktop Quick View", () => {
    Object.defineProperty(window, "innerWidth", { configurable: true, value: 390 });
    render(
      <CartProvider>
        <QuickAddDrawer product={PRODUCTS[0]} isOpen onClose={vi.fn()} desktopOnly />
      </CartProvider>,
    );

    // ProductGrid keeps this hidden desktop presentation mounted alongside the mobile portal.
    // It must not take ownership of the shared document scroll lock at a mobile viewport.
    expect(document.body.style.overflow).toBe("");
  });
});
