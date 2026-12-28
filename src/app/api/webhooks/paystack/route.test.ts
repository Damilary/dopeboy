import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const provider = vi.hoisted(() => ({ simulateCallback: vi.fn() }));

vi.mock("@/lib/services/paystack.service", () => ({
  MockPaystackProvider: class {
    simulateCallback = provider.simulateCallback;
  },
}));

import { POST } from "./route";

describe("mock Paystack webhook route", () => {
  beforeEach(() => {
    vi.stubEnv("DOPEBOY_PAYMENT_MODE", "mock");
    vi.stubEnv("NODE_ENV", "test");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it("rejects all mock webhook processing in production even if mock mode is configured", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const request = new Request("http://localhost/api/webhooks/paystack", {
      method: "POST",
      headers: { "x-paystack-signature": "mock-signature-dopeboy-test" },
      body: JSON.stringify({ event: "charge.success", data: { reference: "payment-ref" } }),
    });

    const response = await POST(request);

    expect(response.status).toBe(404);
    expect(provider.simulateCallback).not.toHaveBeenCalled();
  });
});
