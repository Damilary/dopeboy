import Database from "better-sqlite3";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { initSchema } from "@/lib/db/schema";

let database: Database.Database;
let get: typeof import("./route").GET;
let getProducts: ReturnType<typeof vi.spyOn>;
const seedTrap = vi.fn(() => { throw new Error("Real seed import forbidden"); });

beforeEach(async () => {
  vi.resetModules();
  vi.stubEnv("DATABASE_PATH", ":memory:");
  database = new Database(":memory:");
  database.pragma("foreign_keys = ON");
  initSchema(database);
  database.exec("INSERT INTO categories(id, slug, name) VALUES ('cat', 'synthetic', 'Synthetic'); INSERT INTO collections(id, slug, name) VALUES ('col', 'fixture', 'Fixture'), ('col-second', 'fixture-second', 'Second Fixture')");
  const insert = database.prepare(`INSERT INTO products
    (id, slug, public_name, public_description, category_id, retail_price, featured, new_arrival, bestseller, vendor_id, source_reference)
    VALUES (?, ?, ?, 'ordinary description', 'cat', ?, ?, ?, ?, 'private-vendor', 'private-source')`);
  database.transaction(() => {
    for (let i = 0; i < 105; i++) {
      insert.run(`p${i}`, `p${i}`, `Item ${i}`, i + 1, i === 3 ? 1 : 0, i === 3 ? 1 : 0, i === 3 ? 1 : 0);
    }
    database.exec("INSERT INTO product_collections(product_id, collection_id) VALUES ('p3', 'col'), ('p3', 'col-second'), ('p4', 'col-second')");
  })();
  vi.doMock("@/lib/db/client", () => ({ db: database }));
  vi.doMock("@/lib/db/seed", seedTrap);
  const service = await import("@/lib/services/product.service");
  getProducts = vi.spyOn(service.ProductService.prototype, "getProducts");
  ({ GET: get } = await import("./route"));
  expect((await import("@/lib/db/client")).db).toBe(database);
  expect(database.name).toBe(":memory:");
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

const request = (query = "") => new NextRequest(`http://localhost/api/products${query}`);

describe("product API pagination", () => {
  it.each([
    "page=", "limit=", "page=0", "limit=-1", "page=1junk", "limit=2.5",
    "page=1e2", "limit=Infinity", "page=NaN", "page=%201", "page=%2B1",
    "page=9007199254740992", "limit=9007199254740992", "page=1&page=2",
    "limit=10&limit=10", "page=9007199254740991&limit=100",
  ])("rejects %s without querying the service", async (query) => {
    const response = await get(request(`?${query}`));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Invalid pagination parameters" });
    expect(getProducts).not.toHaveBeenCalled();
  });

  it("returns actual default, page and capped results from synthetic SQLite", async () => {
    const first = await (await get(request("?sort=price_asc"))).json();
    expect(first).toMatchObject({ total: 105, page: 1, limit: 50, totalPages: 3 });
    expect(first.products).toHaveLength(50);
    expect(first.products[0]).toMatchObject({ id: "p0", retailPrice: 1, category: "synthetic" });
    expect(JSON.stringify(first.products)).not.toContain("private-source");
    expect(JSON.stringify(first.products)).not.toContain("private-vendor");
    for (const key of ["internal", "vendorCost", "vendorId", "margin", "vendor_id", "vendor_cost", "source_reference", "ingestion_status"]) {
      expect(JSON.stringify(first)).not.toContain(`"${key}"`);
    }
    for (const key of ["internal", "vendorCost", "vendorId", "margin", "vendor_id", "vendor_cost", "source_reference", "ingestion_status"]) {
      expect(first.products[0]).not.toHaveProperty(key);
    }
    const second = await (await get(request("?page=2&limit=50&sort=price_asc"))).json();
    expect(second).toMatchObject({ total: 105, page: 2, limit: 50, totalPages: 3 });
    expect(second.products).toHaveLength(50);
    expect(second.products[0].id).toBe("p50");
    const capped = await (await get(request("?page=2&limit=101&sort=price_asc"))).json();
    expect(capped).toMatchObject({ total: 105, page: 2, limit: 100, totalPages: 2 });
    expect(capped.products.map((product: { id: string }) => product.id)).toEqual(["p100", "p101", "p102", "p103", "p104"]);
  });

  it("retains filters, flags and sorting", async () => {
    const response = await get(request("?category=synthetic&collection=fixture&q=Item&featured=true&newArrival=true&bestseller=true&availability=in_stock&sort=price_desc"));
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.total).toBe(1);
    expect(body.products.map((product: { id: string }) => product.id)).toEqual(["p3"]);
  });

  it("searches category slugs through the API with authoritative paging and public projection", async () => {
    const response = await get(request("?q=synthetic&sort=price_asc&page=2&limit=50"));
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toMatchObject({ total: 105, page: 2, limit: 50, totalPages: 3 });
    expect(body.products).toHaveLength(50);
    expect(body.products[0]).toMatchObject({ id: "p50", category: "synthetic", retailPrice: 51 });
    expect(JSON.stringify(body)).not.toContain("private-vendor");
    expect(JSON.stringify(body)).not.toContain("private-source");
    for (const key of ["internal", "vendorId", "vendorCost", "margin", "vendor_id", "vendor_cost", "source_reference", "ingestion_status"]) {
      expect(body.products[0]).not.toHaveProperty(key);
    }
  });

  it("searches collection slugs without duplicate products and retains filters", async () => {
    const firstResponse = await get(request("?q=fixture&sort=price_asc&page=1&limit=1"));
    const secondResponse = await get(request("?q=fixture&sort=price_asc&page=2&limit=1"));
    expect(firstResponse.status).toBe(200);
    expect(secondResponse.status).toBe(200);
    const first = await firstResponse.json();
    const second = await secondResponse.json();
    expect(first).toMatchObject({ total: 2, page: 1, limit: 1, totalPages: 2 });
    expect(second).toMatchObject({ total: 2, page: 2, limit: 1, totalPages: 2 });
    expect([...first.products, ...second.products].map((product: { id: string }) => product.id)).toEqual(["p3", "p4"]);
    const filtered = await (await get(request("?q=fixture&collection=fixture-second&featured=true&availability=in_stock"))).json();
    expect(filtered.total).toBe(1);
    expect(filtered.products.map((product: { id: string }) => product.id)).toEqual(["p3"]);
    expect(JSON.stringify([first, second, filtered])).not.toContain("private-source");
    expect(JSON.stringify([first, second, filtered])).not.toContain("private-vendor");
  });

  it("retains the safe 500 response on service failure", async () => {
    getProducts.mockImplementation(() => { throw new Error("private detail"); });
    vi.spyOn(console, "error").mockImplementation(() => {});
    const response = await get(request());
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Failed to fetch products" });
  });
});


describe("literal search contract", () => {
  it("does not treat a literal percent as a wildcard", async () => {
    const response = await get(request("?q=%25&searchMode=literal"));
    expect(response.status).toBe(200);
    expect((await response.json()).total).toBe(0);
  });
});


describe("literal search API and compatibility", () => {
  it("returns only literal special-character matches and keeps public projection", async () => {
    const slash = String.fromCharCode(92);
    const update = database.prepare("UPDATE products SET public_name = ? WHERE id = ?");
    update.run("percent%item", "p0"); update.run("under_score", "p1"); update.run(`back${slash}slash`, "p2");
    for (const [query, id] of [["%", "p0"], ["_", "p1"], [slash, "p2"]]) {
      const body = await (await get(request(`?q=${encodeURIComponent(query)}&searchMode=literal`))).json();
      expect(body.total).toBe(1);
      expect(body.products.map((product: { id: string }) => product.id)).toEqual([id]);
      expect(JSON.stringify(body)).not.toContain("private-source");
      expect(JSON.stringify(body)).not.toContain("private-vendor");
      expect(body.products[0]).not.toHaveProperty("internal");
    }
    for (const mode of ["", "&searchMode=pattern"]) {
      const body = await (await get(request(`?q=%25${mode}`))).json();
      expect(body.total).toBe(105);
      const slashBody = await (await get(request(`?q=${encodeURIComponent(slash)}${mode}`))).json();
      expect(slashBody.products.map((product: { id: string }) => product.id)).toEqual(["p2"]);
    }
  });

  it("matches category and collection slug union only once", async () => {
    database.prepare("UPDATE categories SET slug = ? WHERE id = 'cat'").run("synthetic%cat");
    database.prepare("UPDATE collections SET slug = ? WHERE id = 'col'").run("synthetic%collection");
    const body = await (await get(request("?q=synthetic%25&searchMode=literal&limit=100"))).json();
    expect(body.total).toBe(105);
    expect(new Set(body.products.map((product: { id: string }) => product.id)).size).toBe(100);
  });

  it.each(["searchMode=", "searchMode=unknown", "searchMode=literal&searchMode=literal"])("rejects invalid mode %s before querying", async (query) => {
    const result = await get(request(`?${query}`));
    expect(result.status).toBe(400);
    expect(await result.json()).toEqual({ error: "Invalid search mode" });
    expect(getProducts).not.toHaveBeenCalled();
  });
});
