import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { PRODUCTS } from "@/lib/catalog/data";
import { GET } from "./route";

describe("public product detail API", () => {
  it("returns a public projection without internal commerce data", async () => {
    const product = PRODUCTS[0];
    const response = await GET(
      new NextRequest(`http://localhost/api/products/${product.slug}`),
      { params: Promise.resolve({ slug: product.slug }) },
    );
    const payload = await response.json();
    const serialized = JSON.stringify(payload);

    expect(response.status).toBe(200);
    expect(payload.slug).toBe(product.slug);
    expect(serialized).not.toContain('"internal"');
    expect(serialized).not.toContain('"vendorCost"');
    expect(serialized).not.toContain('"vendorId"');
    expect(serialized).not.toContain('"margin"');
  });

  it("returns a controlled not-found response", async () => {
    const response = await GET(
      new NextRequest("http://localhost/api/products/not-a-product"),
      { params: Promise.resolve({ slug: "not-a-product" }) },
    );

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({ error: "Product not found" });
  });
});
