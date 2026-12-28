import Database from "better-sqlite3";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { initSchema } from "@/lib/db/schema";

let database: Database.Database;
let sitemap: typeof import("./sitemap").default;
const seedTrap = vi.fn(() => { throw new Error("Real seed import forbidden"); });

beforeEach(async () => {
  vi.resetModules();
  vi.stubEnv("DATABASE_PATH", ":memory:");
  database = new Database(":memory:");
  database.pragma("foreign_keys = ON");
  initSchema(database);
  database.exec("INSERT INTO categories(id,slug,name) VALUES ('cat','fixture','Fixture')");
  vi.doMock("@/lib/db/client", () => ({ db: database }));
  vi.doMock("@/lib/db/seed", seedTrap);
  ({ default: sitemap } = await import("./sitemap"));
  expect((await import("@/lib/db/client")).db).toBe(database);
});

afterEach(() => {
  expect(seedTrap).not.toHaveBeenCalled();
  vi.restoreAllMocks();
  database.close();
  vi.doUnmock("@/lib/db/client");
  vi.doUnmock("@/lib/db/seed");
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("SQLite-backed sitemap", () => {
  it("enumerates all product pages and real collections without fixture routes or private metadata", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://catalogue.example.test");
    const insert = database.prepare("INSERT INTO products(id,slug,public_name,public_description,category_id,retail_price,vendor_id,source_reference) VALUES (?,?,?,'Fixture','cat',1000,'private-vendor','private-source')");
    database.transaction(() => {
      for (let i = 0; i < 205; i += 1) insert.run(`p${i}`, `database-product-${i}`, `Product ${i}`);
      database.exec("INSERT INTO collections(id,slug,name) VALUES ('collection','database-collection','Fixture collection')");
    })();
    const routes = await sitemap();
    const products = routes.filter((route) => route.url.includes("/product/"));
    const collections = routes.filter((route) => route.url.includes("/collection/"));
    expect(products).toHaveLength(205);
    expect(new Set(products.map((route) => route.url)).size).toBe(205);
    expect(new Set(products.map((route) => route.url))).toEqual(new Set(Array.from({ length: 205 }, (_, i) => `https://catalogue.example.test/product/database-product-${i}`)));
    expect(collections.map((route) => route.url)).toEqual(["https://catalogue.example.test/collection/database-collection"]);
    expect(routes.some((route) => route.url === "https://catalogue.example.test/shop")).toBe(true);
    expect(routes.some((route) => route.url.endsWith("/journal/building-a-wardrobe-with-intention"))).toBe(true);
    expect(JSON.stringify(routes)).not.toContain("private-vendor");
    expect(JSON.stringify(routes)).not.toContain("private-source");
  });

  it("keeps static and editorial routes with an empty catalogue and preserves the local origin fallback", async () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    const routes = await sitemap();
    expect(routes.filter((route) => route.url.includes("/product/") || route.url.includes("/collection/"))).toEqual([]);
    expect(routes).toHaveLength(11);
    expect(routes[0].url).toBe("http://127.0.0.1:4351");
  });

  it("fails when the catalogue is unavailable instead of emitting fixture products", async () => {
    const { ProductService } = await import("@/lib/services/product.service");
    vi.spyOn(ProductService.prototype, "getProducts").mockImplementation(() => { throw new Error("Synthetic catalogue unavailable"); });
    await expect(sitemap()).rejects.toThrow("Synthetic catalogue unavailable");
  });
});
