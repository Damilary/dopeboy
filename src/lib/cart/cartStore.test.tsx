import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CartProvider, useCart } from "./cartStore";
import type { Product, ProductVariant } from "@/types/commerce";

const variant: ProductVariant = { id: "v1", name: "Medium", sku: "sku", availability: "in_stock", options: { size: "M" }, price: 12 };
const product: Product = { id: "p1", slug: "product", publicName: "Item", publicDescription: "Fixture", category: "apparel", collections: [], images: [], variants: [variant], retailPrice: 10, currency: "NGN", availability: "in_stock", tags: [], internal: { vendorId: "private" } };
const row = { id: "p1::v1", productId: "p1", variantId: "v1", quantity: 2, product, variant };
function Probe() {
  const cart = useCart();
  return <><output data-testid="state">{JSON.stringify({ items: cart.items, subtotal: cart.subtotal, count: cart.itemCount, persistence: cart.persistence })}</output>
    <button onClick={() => cart.addItem(product, variant)}>Add</button>
    <button onClick={() => cart.updateQuantity("p1::v1", 0)}>Zero</button>
    <button onClick={() => cart.updateQuantity("p1::v1", Number.NaN)}>Invalid</button>
    <button onClick={() => cart.clearCart()}>Clear</button></>;
}
const state = () => JSON.parse(screen.getByTestId("state").textContent || "{}");
const start = () => render(<CartProvider><Probe /></CartProvider>);

beforeEach(() => localStorage.clear());
afterEach(() => { cleanup(); vi.restoreAllMocks(); localStorage.clear(); });

describe("cart persistence", () => {
  it("hydrates valid rows, drops malformed and duplicate rows and strips private and unknown fields", async () => {
    const invalid = [{ ...row, id: "wrong" }, { ...row, quantity: -1 }, { ...row, quantity: 1.5 }, { ...row, productId: "other" },
      { ...row, product: { ...product, retailPrice: -1 } }, { ...row, variant: { ...variant, price: Number.MAX_VALUE } },
      { ...row, product: { ...product, variants: [] } }, null];
    localStorage.setItem("dopeboy_cart", JSON.stringify([...invalid, { ...row, extra: "secret", product: { ...product, extra: "secret" }, variant: { ...variant, extra: "secret" } }, row]));
    start();
    await waitFor(() => expect(state().persistence).toBe("saved"));
    expect(state().items).toHaveLength(1); expect(state().subtotal).toBe(24); expect(state().count).toBe(2);
    const saved = localStorage.getItem("dopeboy_cart") || "";
    expect(saved).not.toContain("private"); expect(saved).not.toContain("secret"); expect(saved).not.toContain("internal");
  });
  it.each(["{", "{}", "null", "[null, 7, {}]"])("recovers malformed stored value %s", async (value) => {
    localStorage.setItem("dopeboy_cart", value); start();
    await waitFor(() => expect(state().persistence).toBe("saved"));
    expect(state().items).toEqual([]); fireEvent.click(screen.getByText("Add")); expect(state().items).toHaveLength(1);
  });
  it("keeps memory usable and does not overwrite unread storage when get is denied", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("denied"); });
    const set = vi.spyOn(Storage.prototype, "setItem"); start();
    await waitFor(() => expect(state().persistence).toBe("unavailable"));
    fireEvent.click(screen.getByText("Add")); expect(state().count).toBe(1); expect(set).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText("Zero")); expect(state().items).toEqual([]);
  });
  it("keeps memory usable when writes fail and reports recovery on a later successful write", async () => {
    const set = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("quota"); }); start();
    await waitFor(() => expect(state().persistence).toBe("unavailable"));
    fireEvent.click(screen.getByText("Add")); expect(state().count).toBe(1);
    fireEvent.click(screen.getByText("Invalid")); expect(state().count).toBe(1);
    set.mockRestore(); fireEvent.click(screen.getByText("Add"));
    await waitFor(() => expect(state().persistence).toBe("saved")); expect(state().count).toBe(2);
    fireEvent.click(screen.getByText("Zero")); expect(state().items).toEqual([]);
  });
});
