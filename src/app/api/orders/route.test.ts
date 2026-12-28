import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const orderService = vi.hoisted(() => ({ createOrder: vi.fn() }));
const routeState = vi.hoisted(() => ({ mockPaymentEnabled: false }));
const resolveCartSessionId = vi.hoisted(() => vi.fn(() => "cart_test_session"));

vi.mock("@/lib/services/order.service", () => ({
  OrderService: class {
    createOrder = orderService.createOrder;
  },
}));

vi.mock("@/lib/payments/payment-mode", () => ({
  isMockPaymentModeEnabled: () => routeState.mockPaymentEnabled,
}));

vi.mock("@/lib/api/cart-session", () => ({
  CartSessionError: class CartSessionError extends Error {
    public readonly status: 400 | 403;

    constructor(message: string, status: 400 | 403) {
      super(message);
      this.name = "CartSessionError";
      this.status = status;
    }
  },
  resolveCartSessionId,
}));

import { POST } from "./route";
import { CartSessionError } from "@/lib/api/cart-session";

describe("order creation payment gate", () => {
  beforeEach(() => {
    orderService.createOrder.mockReset();
    resolveCartSessionId.mockReset().mockReturnValue("cart_test_session");
    routeState.mockPaymentEnabled = false;
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("DOPEBOY_PAYMENT_MODE", "mock");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
  });

  afterEach(() => {
    routeState.mockPaymentEnabled = false;
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it("does not persist an order when mock payment is disabled in production", async () => {
    const request = new Request("http://localhost/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });

    const response = await POST(request);

    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toMatchObject({
      success: false,
      error: { code: "PAYMENT_UNAVAILABLE" },
    });
    expect(orderService.createOrder).not.toHaveBeenCalled();
  });

  it.each([
    { label: "production without a public URL", nodeEnv: "production", siteUrl: "", secure: true },
    { label: "production with an HTTP URL", nodeEnv: "production", siteUrl: "http://localhost", secure: true },
    { label: "development with a local HTTP URL", nodeEnv: "development", siteUrl: "http://localhost", secure: false },
    { label: "development with an HTTPS URL", nodeEnv: "development", siteUrl: "https://shop.example", secure: true },
  ])("serializes the order-access cookie Secure attribute for $label", async ({ nodeEnv, siteUrl, secure }) => {
    routeState.mockPaymentEnabled = true;
    vi.stubEnv("NODE_ENV", nodeEnv);
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", siteUrl);
    orderService.createOrder.mockReturnValue({
      id: "order_test",
      accessToken: "opaque_test_token",
      status: "pending",
    });

    const request = new Request("http://localhost/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cartId: "cart_test_session",
        customer: { email: "buyer@example.test" },
        shippingAddress: { address: "1 Example Street", city: "Lagos" },
      }),
    });

    const response = await POST(request);
    const setCookie = response.headers.get("set-cookie") ?? "";

    expect(response.status).toBe(201);
    expect(setCookie).toContain("order_access_order_test=opaque_test_token");
    expect(setCookie).toMatch(/HttpOnly/i);
    expect(setCookie).toMatch(/SameSite=Lax/i);
    expect(setCookie.includes("; Secure")).toBe(secure);
  });
});

describe("order creation response compatibility", () => {
  const customer = { email: "buyer@example.test", firstName: " Synthetic " };
  const shippingAddress = { address: "Synthetic address", city: "Synthetic city", state: "Lagos" };
  const body = { cartId: " requested_cart ", customer, shippingAddress };
  const publicOrder = {
    id: "order_synthetic", orderNumber: "DB-2026-0001", cartId: "cart_test_session", customerId: "customer_synthetic",
    customerEmail: "buyer@example.test", customerFirstName: "Synthetic", shippingAddress,
    items: [], subtotal: 4400, total: 6900, status: "pending", paymentStatus: "pending",
    createdAt: "2026-01-01", updatedAt: "2026-01-01",
  };

  function request(value: unknown = body): Request {
    return new Request("http://localhost/api/orders", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(value),
    });
  }

  beforeEach(() => {
    orderService.createOrder.mockReset();
    resolveCartSessionId.mockReset().mockReturnValue("cart_test_session");
    routeState.mockPaymentEnabled = true;
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    orderService.createOrder.mockReturnValue({ ...publicOrder, accessToken: "synthetic_opaque_token" });
  });

  afterEach(() => {
    routeState.mockPaymentEnabled = false;
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it.each([undefined, "express"])("returns the complete public 201 envelope with cookie and tier %s", async tier => {
    const response = await POST(request({ ...body, shippingTier: tier }));
    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toEqual({ success: true, data: publicOrder });
    expect(orderService.createOrder).toHaveBeenCalledExactlyOnceWith({
      cartId: "cart_test_session", customer, shippingAddress, shippingTier: tier || "standard",
    });
    expect(resolveCartSessionId).toHaveBeenCalledWith(expect.any(Request), body.cartId);
    const cookie = response.headers.get("set-cookie")!;
    expect(cookie).toContain("order_access_order_synthetic=synthetic_opaque_token");
    expect(cookie).toMatch(/(?:^|; )Path=\/(?:;|$)/);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).toMatch(/Max-Age=2592000(?:;|$)/);
    expect(cookie).toContain("; Secure");
  });

  it("omits the access cookie when a synchronous result has no token", async () => {
    orderService.createOrder.mockReturnValue(publicOrder);
    const response = await POST(request());
    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toEqual({ success: true, data: publicOrder });
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("returns a generic 400 with no cookie or payload leakage when the service throws", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    orderService.createOrder.mockImplementation(() => { throw new Error("SQL INSERT buyer@example.test synthetic_opaque_token"); });
    const response = await POST(request());
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({ success: false, error: { code: "ORDER_CREATION_FAILED", message: "Failed to create order" } });
    expect(response.headers.get("set-cookie")).toBeNull();
    expect(log).toHaveBeenCalledExactlyOnceWith("Error in POST /api/orders:", "internal-error");
  });

  it.each([400, 403] as const)("retains CartSessionError %s without calling the service", async status => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    resolveCartSessionId.mockImplementation(() => { throw new CartSessionError("Synthetic session mismatch", status); });
    const response = await POST(request());
    expect(response.status).toBe(status);
    await expect(response.json()).resolves.toEqual({ success: false, error: { code: "ORDER_CREATION_FAILED", message: "Failed to create order" } });
    expect(response.headers.get("set-cookie")).toBeNull();
    expect(orderService.createOrder).not.toHaveBeenCalled();
    expect(log).toHaveBeenCalledExactlyOnceWith("Error in POST /api/orders:", "internal-error");
  });

  it.each([
    { value: {}, message: "Missing required field: cartId" },
    { value: { ...body, customer: {} }, message: "Missing required customer field: email" },
    { value: { ...body, shippingAddress: {} }, message: "Missing required shipping address fields: address and city" },
  ])("keeps validation 400: $message", async ({ value, message }) => {
    const response = await POST(request(value));
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({ success: false, error: { code: "BAD_REQUEST", message } });
    expect(response.headers.get("set-cookie")).toBeNull();
    expect(orderService.createOrder).not.toHaveBeenCalled();
  });

  it("keeps the 1 MiB body limit before resolving a cart or calling the service", async () => {
    const response = await POST(request({ padding: "x".repeat(1024 * 1024) }));
    expect(response.status).toBe(413);
    await expect(response.json()).resolves.toEqual({ success: false, error: { code: "PAYLOAD_TOO_LARGE", message: "Request payload exceeds 1MB limit." } });
    expect(response.headers.get("set-cookie")).toBeNull();
    expect(resolveCartSessionId).not.toHaveBeenCalled();
    expect(orderService.createOrder).not.toHaveBeenCalled();
  });
});
