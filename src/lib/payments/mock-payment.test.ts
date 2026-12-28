import { describe, expect, it } from "vitest";
import { isMockPaymentResponse, parseMockPaymentRequest } from "./mock-payment";

describe("mock payment contracts", () => {
  it("accepts a bounded success scenario", () => {
    expect(parseMockPaymentRequest({
      orderId: "order-1",
      email: "test@example.com",
      amount: 250000,
      scenario: "success",
    })).toEqual({
      success: true,
      data: {
        orderId: "order-1",
        email: "test@example.com",
        amount: 250000,
        scenario: "success",
      },
    });
  });

  it.each([
    [{}, "A valid orderId is required."],
    [{ orderId: "order-1", email: "not-an-email", amount: 100 }, "A valid email is required."],
    [{ orderId: "order-1", email: "test@example.com", amount: -1 }, "amount must be a positive integer in simulated kobo."],
    [{ orderId: "order-1", email: "test@example.com", amount: 100, scenario: "random" }, "scenario must be either success or failed."],
  ])("rejects malformed input %#", (input, message) => {
    expect(parseMockPaymentRequest(input)).toEqual({ success: false, error: message });
  });

  it("narrows only complete response shapes", () => {
    expect(isMockPaymentResponse({ status: "success", reference: "ref", orderId: "order", message: "ok" })).toBe(true);
    expect(isMockPaymentResponse({ status: "failed", reference: "ref" })).toBe(false);
    expect(isMockPaymentResponse({ status: "error", error: "controlled" })).toBe(true);
  });
});
