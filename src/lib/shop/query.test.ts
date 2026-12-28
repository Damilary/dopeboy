import { describe, expect, it } from "vitest";
import { CATEGORIES, PRODUCTS } from "@/lib/catalog/data";
import {
  DEFAULT_SHOP_SORT,
  filterProductsByCategory,
  parseCategorySlug,
  parseShopSort,
  sortProducts,
} from "./query";

describe("shop query contract", () => {
  it("accepts only canonical category slugs", () => {
    expect(parseCategorySlug("denim", CATEGORIES)).toBe("denim");
    expect(parseCategorySlug("Denim", CATEGORIES)).toBeNull();
    expect(parseCategorySlug("denim,trousers", CATEGORIES)).toBeNull();
    expect(parseCategorySlug("shoes", CATEGORIES)).toBeNull();
  });

  it("falls back safely for unsupported sort values", () => {
    expect(parseShopSort("price-desc")).toBe("price-desc");
    expect(parseShopSort("bestsellers")).toBe(DEFAULT_SHOP_SORT);
    expect(parseShopSort(undefined)).toBe(DEFAULT_SHOP_SORT);
  });

  it("filters with category slugs rather than labels", () => {
    const denim = filterProductsByCategory(PRODUCTS, "denim");
    expect(denim.length).toBeGreaterThan(0);
    expect(denim.every((product) => product.category === "denim")).toBe(true);
  });

  it("sorts retail prices in both directions", () => {
    const ascending = sortProducts(PRODUCTS, "price-asc").map((product) => product.retailPrice);
    const descending = sortProducts(PRODUCTS, "price-desc").map((product) => product.retailPrice);
    expect(ascending).toEqual([...ascending].sort((a, b) => a - b));
    expect(descending).toEqual([...descending].sort((a, b) => b - a));
  });

  it("keeps source order stable within boolean merchandising groups", () => {
    const featured = sortProducts(PRODUCTS, "featured");
    const expectedFeatured = PRODUCTS.filter((product) => product.featured).map((product) => product.id);
    expect(featured.slice(0, expectedFeatured.length).map((product) => product.id)).toEqual(expectedFeatured);
  });
});
