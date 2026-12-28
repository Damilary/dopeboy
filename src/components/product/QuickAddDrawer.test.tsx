import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PRODUCTS } from "@/lib/catalog/data";

const cart = vi.hoisted(() => ({
  addItem: vi.fn(),
  items: [],
  subtotal: 0,
  itemCount: 0,
}));

vi.mock("@/lib/cart/cartStore", () => ({
  useCart: () => cart,
}));

import QuickAddDrawer from "./QuickAddDrawer";

describe("QuickAddDrawer", () => {
  it("shows a controlled retry message when local bag mutation fails", () => {
    cart.addItem.mockImplementation(() => {
      throw new Error("C:\\private\\cart.db");
    });

    render(<QuickAddDrawer product={PRODUCTS[0]} isOpen onClose={vi.fn()} />);
    
    // 1. Enter configuration mode
    fireEvent.click(screen.getByRole("button", { name: /add to bag/i }));
    // 2. Select size
    fireEvent.click(screen.getByRole("button", { name: "S" }));
    // 3. Confirm add
    fireEvent.click(screen.getByRole("button", { name: /add to bag/i }));

    expect(screen.getByRole("alert")).toHaveTextContent("This item could not be added to the local bag. Please try again.");
    expect(screen.getByRole("alert")).not.toHaveTextContent("cart.db");
  });

  it("presents Quick View actions without implying live commerce", () => {
    cart.addItem.mockImplementation(() => undefined);

    render(<QuickAddDrawer product={PRODUCTS[0]} isOpen onClose={vi.fn()} />);

    expect(screen.getByRole("heading", { name: "Quick View" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /view full details/i })).toHaveAttribute("href", `/product/${PRODUCTS[0].slug}`);
    
    // 1. Enter configuration mode
    fireEvent.click(screen.getByRole("button", { name: /add to bag/i }));
    // 2. Select size
    fireEvent.click(screen.getByRole("button", { name: "S" }));
    // 3. Confirm add
    fireEvent.click(screen.getByRole("button", { name: /add to bag/i }));
    
    expect(cart.addItem).toHaveBeenCalledTimes(1);
  });
});

