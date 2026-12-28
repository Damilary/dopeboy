import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PRODUCTS } from "@/lib/catalog/data";

const navigation = vi.hoisted(() => ({ push: vi.fn() }));
const product = PRODUCTS[0];
const variant = product.variants[0];

vi.mock("next/navigation", () => ({
  useRouter: () => navigation,
}));

vi.mock("@/lib/cart/cartStore", () => ({
  useCart: () => ({
    items: [{
      id: `${product.id}::${variant.id}`,
      productId: product.id,
      variantId: variant.id,
      product,
      variant,
      quantity: 1,
    }],
    subtotal: product.retailPrice,
    clearCart: vi.fn(),
  }),
}));

import CheckoutPage from "./page";

function advanceToPayment() {
  fireEvent.change(screen.getByPlaceholderText("Full Name"), { target: { value: "Damilare Test" } });
  fireEvent.change(screen.getByPlaceholderText("Email Address"), { target: { value: "test@example.com" } });
  fireEvent.change(screen.getByPlaceholderText("Phone Number"), { target: { value: "08000000000" } });
  fireEvent.click(screen.getByRole("button", { name: /continue to shipping/i }));

  fireEvent.change(screen.getByPlaceholderText("Address Line 1"), { target: { value: "1 Test Street" } });
  fireEvent.change(screen.getByPlaceholderText("City / Town"), { target: { value: "Lagos" } });
  fireEvent.click(screen.getByRole("button", { name: /continue to delivery/i }));
  fireEvent.click(screen.getByRole("button", { name: /continue to payment/i }));
}

describe("CheckoutPage", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders an explicit local-beta payment boundary when mock mode is enabled", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response(JSON.stringify({
      commerce: { checkoutAvailable: true },
    }), { headers: { "Content-Type": "application/json" } }));
    render(<CheckoutPage />);
    await waitFor(() => expect(screen.getByText(/no real payment, order, delivery/i)).toBeInTheDocument());
    expect(screen.getByText(/no real payment, order, delivery/i)).toBeInTheDocument();
    advanceToPayment();
    expect(screen.getByRole("button", { name: /complete simulated payment/i })).toBeInTheDocument();
  });

  it("shows a controlled message when simulated order creation fails", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(JSON.stringify({ commerce: { checkoutAvailable: true } }), {
        headers: { "Content-Type": "application/json" },
      }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response(null, { status: 201 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ internal: "C:\\private\\orders.db" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }));

    render(<CheckoutPage />);
    await waitFor(() => expect(screen.getByText(/no real payment, order, delivery/i)).toBeInTheDocument());
    advanceToPayment();
    const submit = screen.getByRole("button", { name: /complete simulated payment/i });
    fireEvent.submit(submit.closest("form")!);

    await waitFor(() => expect(screen.getByRole("alert")).toBeInTheDocument());
    expect(screen.getByRole("alert")).toHaveTextContent("The simulated order could not be created. Please try again.");
    expect(screen.getByRole("alert")).not.toHaveTextContent("orders.db");
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("does not collect checkout details when no payment method is enabled", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(new Response(JSON.stringify({
      commerce: { checkoutAvailable: false },
    }), { headers: { "Content-Type": "application/json" } }));

    render(<CheckoutPage />);

    expect(await screen.findByRole("heading", { name: "Checkout Unavailable" })).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("No verified payment method is enabled here. No order has been created.");
    expect(screen.queryByPlaceholderText("Full Name")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /complete simulated payment/i })).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("links to the test channels when the storefront reports them available", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(Response.json({
      commerce: { checkoutAvailable: false, testChannelsAvailable: true },
    }));
    render(<CheckoutPage />);
    expect(await screen.findByRole("link", { name: "Open test checkout" }))
      .toHaveAttribute("href", "/checkout/channels");
  });
});
