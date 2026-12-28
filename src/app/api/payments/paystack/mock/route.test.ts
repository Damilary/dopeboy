import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const provider = vi.hoisted(() => ({
  initializeTransaction: vi.fn(),
  simulateCallback: vi.fn(),
}));

vi.mock("@/lib/services/paystack.service", () => ({
  MockPaystackProvider: class {
    initializeTransaction = provider.initializeTransaction;
    simulateCallback = provider.simulateCallback;
  },
}));

import { POST } from "./route";

function request(body: unknown) {
  return new NextRequest("http://localhost/api/payments/paystack/mock", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("mock payment route", () => {
  beforeEach(() => {
    vi.stubEnv("DOPEBOY_PAYMENT_MODE", "mock");
    provider.initializeTransaction.mockResolvedValue({ reference: "ref-1" });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it("disables simulated settlement in production even if mock mode is configured", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const response = await POST(request({ orderId: "order-1", email: "test@example.com", amount: 10000, scenario: "success" }));

    expect(response.status).toBe(404);
    expect(provider.initializeTransaction).not.toHaveBeenCalled();
    expect(provider.simulateCallback).not.toHaveBeenCalled();
  });

  it("rejects an oversized body without Content-Length before provider access", async () => {
    const oversizedRequest = request({
      orderId: "order-1",
      email: "test@example.com",
      amount: 10000,
      scenario: "success",
      padding: "x".repeat(1024 * 1024),
    });
    expect(oversizedRequest.headers.has("content-length")).toBe(false);

    const response = await POST(oversizedRequest);

    expect(response.status).toBe(413);
    expect(provider.initializeTransaction).not.toHaveBeenCalled();
    expect(provider.simulateCallback).not.toHaveBeenCalled();
  });

  it("returns a typed success result", async () => {
    provider.simulateCallback.mockResolvedValue({ status: "paid", reference: "ref-1", orderId: "order-1" });
    const response = await POST(request({ orderId: "order-1", email: "test@example.com", amount: 10000, scenario: "success" }));
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ status: "success", reference: "ref-1", orderId: "order-1" });
  });

  it("returns a typed controlled decline result", async () => {
    provider.simulateCallback.mockResolvedValue({ status: "failed", reference: "ref-2", orderId: "order-1" });
    const response = await POST(request({ orderId: "order-1", email: "test@example.com", amount: 10000, scenario: "failed" }));
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ status: "failed", reference: "ref-2", orderId: "order-1" });
  });

  it("rejects malformed requests before provider access", async () => {
    const response = await POST(request({ orderId: "" }));
    expect(response.status).toBe(400);
    expect(provider.initializeTransaction).not.toHaveBeenCalled();
  });

  it("does not expose provider exceptions", async () => {
    provider.initializeTransaction.mockRejectedValue(new Error("C:\\private\\payments.db"));
    const response = await POST(request({ orderId: "order-1", email: "test@example.com", amount: 10000, scenario: "success" }));
    expect(response.status).toBe(500);
    expect(JSON.stringify(await response.json())).not.toContain("payments.db");
  });
});
