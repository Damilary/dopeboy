import Database from "better-sqlite3";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { initSchema } from "../db/schema";

let database: Database.Database;
let searchProducts: typeof import("./index").searchProducts;
let getProducts: typeof import("./index").getProducts;
let getProductsByCategory: typeof import("./index").getProductsByCategory;
let getProductsByCollection: typeof import("./index").getProductsByCollection;
const seedTrap = vi.fn(() => { throw new Error("Real seed import forbidden"); });

beforeEach(async () => {
  vi.resetModules();
  vi.stubEnv("DATABASE_PATH", ":memory:");
  database = new Database(":memory:");
  database.pragma("foreign_keys = ON");
  initSchema(database);
  database.exec(`
    INSERT INTO categories(id, slug, name) VALUES ('cat-orbit', 'orbit-tees', 'Orbit Tees'), ('cat-other', 'other', 'Other');
    INSERT INTO collections(id, slug, name) VALUES ('col-orbit', 'orbit-archive', 'Orbit Archive'), ('col-other', 'other', 'Other'), ('col-bulk', 'bulk', 'Bulk');
  `);
  const insert = database.prepare(`INSERT INTO products
    (id, slug, public_name, public_description, category_id, retail_price, vendor_id, vendor_cost, source_reference, margin, ingestion_status)
    VALUES (?, ?, ?, ?, ?, 1000, 'fixture-vendor', 300, 'fixture-private-source', 700, 'fixture-internal')`);
  database.transaction(() => {
    for (let i = 0; i < 105; i++) {
      insert.run(`orbit-${i}`, `orbit-${i}`, `Orbit item ${i}`, "Synthetic catalogue item", "cat-orbit");
      database.prepare("INSERT INTO product_collections(product_id, collection_id) VALUES (?, ?)").run(`orbit-${i}`, "col-bulk");
    }
    insert.run("rare-1", "rare-1", "Rare item one", "Synthetic catalogue item", "cat-other");
    insert.run("rare-2", "rare-2", "Rare item two", "Synthetic catalogue item", "cat-other");
    database.exec("INSERT INTO product_collections(product_id, collection_id) VALUES ('orbit-0', 'col-orbit')");
  })();
  vi.doMock("../db/client", () => ({ db: database }));
  vi.doMock("../db/seed", seedTrap);
  ({ searchProducts, getProducts, getProductsByCategory, getProductsByCollection } = await import("./index"));
  expect((await import("../db/client")).db).toBe(database);
  expect(database.name).toBe(":memory:");
});

afterEach(() => {
  expect(seedTrap).not.toHaveBeenCalled();
  database.close();
  vi.doUnmock("../db/client");
  vi.doUnmock("../db/seed");
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("SQLite catalog search", () => {
  it("returns the authoritative matching total beyond the 100-product cap and keeps public projection", async () => {
    const result = await searchProducts("oRbIt");
    expect(result.products).toHaveLength(100);
    expect(result.total).toBe(105);
    expect(result.products.every(product => product.publicName.startsWith("Orbit item"))).toBe(true);
    expect(result.categories).toEqual([{ id: "cat-orbit", slug: "orbit-tees", name: "Orbit Tees", description: undefined, productCount: 105 }]);
    expect(result.collections).toEqual([{ id: "col-orbit", slug: "orbit-archive", name: "Orbit Archive", description: undefined, featuredImage: undefined, productCount: 1 }]);
    for (const product of result.products) {
      expect(product).toMatchObject({ category: "orbit-tees", retailPrice: 1000, currency: "NGN" });
      for (const key of ["internal", "vendor_id", "vendor_cost", "source_reference", "margin", "ingestion_status", "vendorId", "vendorCost", "sourceReference", "ingestionStatus"]) {
        expect(product).not.toHaveProperty(key);
      }
    }
    expect(JSON.stringify(result.products)).not.toContain("fixture-private-source");
    expect(JSON.stringify(result.products)).not.toContain("fixture-vendor");
  });

  it("preserves below-cap product, category and collection results", async () => {
    const result = await searchProducts("rare");
    expect(result.total).toBe(2);
    expect(result.products.map(product => product.id).sort()).toEqual(["rare-1", "rare-2"]);
    expect(result.categories).toEqual([]);
    expect(result.collections).toEqual([]);
  });

  it("returns matching collections independently of product matches", async () => {
    const result = await searchProducts("Orbit Archive");
    expect(result.total).toBe(0);
    expect(result.products).toEqual([]);
    expect(result.categories).toEqual([]);
    expect(result.collections.map(collection => collection.slug)).toEqual(["orbit-archive"]);
  });

  it("matches products through collection slugs as well as returning matching collections", async () => {
    const result = await searchProducts("archive");
    expect(result.total).toBe(1);
    expect(result.products.map(product => product.id)).toEqual(["orbit-0"]);
    expect(result.categories).toEqual([]);
    expect(result.collections.map(collection => collection.slug)).toEqual(["orbit-archive"]);
  });

  it("returns empty arrays and zero when nothing matches", async () => {
    expect(await searchProducts("no-such-synthetic-match")).toEqual({ products: [], categories: [], collections: [], total: 0 });
  });
});


describe("full public catalogue reads", () => {
  it("enumerates all pages for unfiltered, category and collection reads", async () => {
    const expected = Array.from({ length: 105 }, (_, i) => `orbit-${i}`).sort();
    const [all, category, collection] = await Promise.all([
      getProducts(), getProductsByCategory("orbit-tees"), getProductsByCollection("bulk"),
    ]);
    expect(all).toHaveLength(107);
    expect(all.map(item => item.id).sort()).toEqual([...expected, "rare-1", "rare-2"].sort());
    for (const products of [all, category, collection]) {
      expect(new Set(products.map(item => item.id)).size).toBe(products.length);
      expect(JSON.stringify(products)).not.toContain("fixture-private-source");
      expect(JSON.stringify(products)).not.toContain("fixture-vendor");
      for (const item of products) expect(item).not.toHaveProperty("internal");
    }
    expect(category.map(item => item.id).sort()).toEqual(expected);
    expect(collection.map(item => item.id).sort()).toEqual(expected);
  });

  it("returns empty arrays for absent category and collection", async () => {
    expect(await getProductsByCategory("missing")).toEqual([]);
    expect(await getProductsByCollection("missing")).toEqual([]);
    database.exec("DELETE FROM product_collections; DELETE FROM products");
    expect(await getProducts()).toEqual([]);
  });

  it("propagates database failures rather than returning a partial catalogue", async () => {
    const { ProductService } = await import("../services/product.service");
    const original = ProductService.prototype.getProducts;
    const spy = vi.spyOn(ProductService.prototype, "getProducts").mockImplementation(function (this: import("../services/product.service").ProductService, filters) {
      if (filters?.page === 2) throw new Error("Synthetic page failure");
      return original.call(this, filters);
    });
    await expect(getProducts()).rejects.toThrow("Synthetic page failure");
    await expect(getProductsByCategory("orbit-tees")).rejects.toThrow("Synthetic page failure");
    await expect(getProductsByCollection("bulk")).rejects.toThrow("Synthetic page failure");
    spy.mockRestore();
  });

  it("deduplicates repeated page IDs in first-seen order and uses the initial page bound", async () => {
    const { ProductService } = await import("../services/product.service");
    const original = ProductService.prototype.getProducts;
    const service = new ProductService();
    const expected = [1, 2].flatMap(page => original.call(service, { category: "orbit-tees", page, limit: 100 }).products.map(item => item.id));
    const spy = vi.spyOn(ProductService.prototype, "getProducts").mockImplementation(function (this: import("../services/product.service").ProductService, filters) {
      const result = original.call(this, filters);
      if (filters?.page === 2) {
        const first = original.call(this, { ...filters, page: 1 });
        return { ...result, products: [first.products[0], ...result.products], totalPages: 99 };
      }
      return result;
    });
    const products = await getProductsByCategory("orbit-tees");
    expect(products).toHaveLength(105);
    expect(new Set(products.map(item => item.id)).size).toBe(105);
    expect(spy).toHaveBeenCalledTimes(2);
    expect(products.map(item => item.id)).toEqual(expected);
    spy.mockRestore();
  });
});
