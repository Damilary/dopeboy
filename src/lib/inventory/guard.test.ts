import { describe, expect, it } from "vitest";
import {
  validateInventoryGuard,
  determineAvailability,
  LOW_STOCK_THRESHOLD,
  OUT_OF_STOCK_THRESHOLD,
} from "./guard";

describe("Inventory guard & threshold invariants (Scope Items 031, 121, 122)", () => {
  it("transitions immediately to out_of_stock when stock is 0 and blocks ordering", () => {
    const result = validateInventoryGuard(0, 1);
    expect(result.isAvailable).toBe(false);
    expect(result.effectiveAvailability).toBe("out_of_stock");
    expect(result.reason).toContain("sold out");
  });

  it("permits preorder if explicitly enabled on zero-stock item", () => {
    const result = validateInventoryGuard(0, 1, true);
    expect(result.isAvailable).toBe(true);
    expect(result.effectiveAvailability).toBe("preorder");
  });

  it("transitions to low_stock when stock is at or below threshold (3)", () => {
    expect(LOW_STOCK_THRESHOLD).toBe(3);
    expect(OUT_OF_STOCK_THRESHOLD).toBe(0);

    const result = validateInventoryGuard(3, 1);
    expect(result.isAvailable).toBe(true);
    expect(result.effectiveAvailability).toBe("low_stock");
    expect(result.remainingStock).toBe(2);

    expect(determineAvailability(3)).toBe("low_stock");
    expect(determineAvailability(1)).toBe("low_stock");
    expect(determineAvailability(4)).toBe("in_stock");
    expect(determineAvailability(0)).toBe("out_of_stock");
  });

  it("rejects order if requested quantity exceeds available stock", () => {
    const result = validateInventoryGuard(2, 5);
    expect(result.isAvailable).toBe(false);
    expect(result.reason).toContain("Only 2 unit(s) available");
  });

  it("approves order and calculates remaining stock when inventory is sufficient", () => {
    const result = validateInventoryGuard(10, 2);
    expect(result.isAvailable).toBe(true);
    expect(result.effectiveAvailability).toBe("in_stock");
    expect(result.remainingStock).toBe(8);
  });
});
