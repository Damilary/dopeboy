import { describe, expect, it } from "vitest";
import { formatCurrency, koboToNaira, nairaToKobo } from "./currency";

describe("formatCurrency utility (Scope Item 030)", () => {
  it("formats integer amounts in NGN with Nigerian currency symbol and locale", () => {
    expect(formatCurrency(32000)).toBe("₦32,000");
    expect(formatCurrency(150000)).toBe("₦150,000");
    expect(formatCurrency(0)).toBe("₦0");
  });

  it("formats secondary USD amounts when currency option is USD", () => {
    expect(formatCurrency(35, { currency: "USD" })).toBe("$35");
    expect(formatCurrency(120, { currency: "USD" })).toBe("$120");
  });

  it("supports explicit fraction digits when requested", () => {
    expect(formatCurrency(32000.5, { minimumFractionDigits: 2, maximumFractionDigits: 2 })).toBe("₦32,000.50");
  });

  it("converts kobo to naira and naira to kobo with zero floating-point drift", () => {
    expect(koboToNaira(3200000)).toBe(32000);
    expect(nairaToKobo(32000)).toBe(3200000);
    expect(koboToNaira(150)).toBe(1.5);
    expect(nairaToKobo(1.5)).toBe(150);
  });
});
