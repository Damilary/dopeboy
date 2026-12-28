import { describe, expect, it } from "vitest";
import { isMockPaymentModeEnabled } from "@/lib/payments/payment-mode";

describe("mock payment mode", () => {
  it("allows explicit mock mode outside production", () => {
    expect(isMockPaymentModeEnabled({ NODE_ENV: "test", DOPEBOY_PAYMENT_MODE: "mock" })).toBe(true);
    expect(isMockPaymentModeEnabled({ NODE_ENV: "development", DOPEBOY_PAYMENT_MODE: "mock" })).toBe(true);
  });

  it("never enables mock settlement in production, even when misconfigured", () => {
    expect(isMockPaymentModeEnabled({ NODE_ENV: "production", DOPEBOY_PAYMENT_MODE: "mock" })).toBe(false);
  });

  it("fails closed when NODE_ENV is missing or nonstandard", () => {
    expect(isMockPaymentModeEnabled({ DOPEBOY_PAYMENT_MODE: "mock" })).toBe(false);
    expect(isMockPaymentModeEnabled({ NODE_ENV: "staging", DOPEBOY_PAYMENT_MODE: "mock" })).toBe(false);
  });

  it("requires explicit mock mode in development and test", () => {
    expect(isMockPaymentModeEnabled({ NODE_ENV: "development", DOPEBOY_PAYMENT_MODE: undefined })).toBe(false);
    expect(isMockPaymentModeEnabled({ NODE_ENV: "development", DOPEBOY_PAYMENT_MODE: "live" })).toBe(false);
  });
});
