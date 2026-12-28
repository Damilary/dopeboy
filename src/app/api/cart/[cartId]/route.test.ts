import { afterEach, describe, expect, it, vi } from "vitest";

const cartService = vi.hoisted(() => ({ clearCart: vi.fn() }));

vi.mock("@/lib/services/cart.service", () => ({
  CartService: class {
    clearCart = cartService.clearCart;
  },
}));

import { DELETE } from "./route";

describe("cart clear request size limit", () => {
  afterEach(() => vi.clearAllMocks());

  it("rejects oversized body bytes before clearing the cart", async () => {
    const request = new Request("http://localhost/api/cart/cart-1", {
      method: "DELETE",
      body: "x".repeat(1024 * 1024 + 1),
    });
    expect(request.headers.has("content-length")).toBe(false);

    const response = await DELETE(request, { params: Promise.resolve({ cartId: "cart-1" }) });

    expect(response.status).toBe(413);
    expect(cartService.clearCart).not.toHaveBeenCalled();
  });
});
