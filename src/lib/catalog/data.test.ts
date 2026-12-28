import { describe, expect, it } from "vitest";
import { PRODUCTS } from "./data";

describe("public catalogue fixture", () => {
  it("contains no seed-only vendor or margin metadata", () => {
    const serialized = JSON.stringify(PRODUCTS);

    expect(PRODUCTS.every((product) => product.internal === undefined)).toBe(true);
    expect(serialized).not.toContain('"vendorCost"');
    expect(serialized).not.toContain('"vendorId"');
    expect(serialized).not.toContain('"margin"');
  });
});
