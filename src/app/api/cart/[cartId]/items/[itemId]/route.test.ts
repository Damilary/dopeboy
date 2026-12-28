import { afterEach, describe, expect, it, vi } from "vitest";

const cartService = vi.hoisted(() => ({ removeItem: vi.fn() }));

vi.mock("@/lib/services/cart.service", () => ({
  CartService: class {
    removeItem = cartService.removeItem;
  },
}));

import { DELETE } from "./route";

describe("cart item removal request size limit", () => {
  afterEach(() => vi.clearAllMocks());

  it("rejects oversized body bytes before removing an item", async () => {
    const request = new Request("http://localhost/api/cart/cart-1/items/item-1", {
      method: "DELETE",
      body: "x".repeat(1024 * 1024 + 1),
    });
    expect(request.headers.has("content-length")).toBe(false);

    const response = await DELETE(request, {
      params: Promise.resolve({ cartId: "cart-1", itemId: "item-1" }),
    });

    expect(response.status).toBe(413);
    expect(cartService.removeItem).not.toHaveBeenCalled();
  });
});
