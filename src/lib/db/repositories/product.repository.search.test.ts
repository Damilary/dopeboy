import Database from "better-sqlite3";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { initSchema } from "../schema";
import type { ProductRepository } from "./product.repository";
import type { ProductService } from "../../services/product.service";

let database: Database.Database;
let repository: ProductRepository;
let service: ProductService;
const seedTrap = vi.fn(() => { throw new Error("Real seed import forbidden"); });

beforeEach(async () => {
  vi.resetModules();
  vi.stubEnv("DATABASE_PATH", ":memory:");
  database = new Database(":memory:");
  database.pragma("foreign_keys = ON");
  initSchema(database);
  database.exec(`
    INSERT INTO categories(id, slug, name) VALUES ('cat-signal', 'signal-shirts', 'Fixture category'), ('cat-other', 'other', 'Other category');
    INSERT INTO collections(id, slug, name) VALUES ('col-one', 'signal-one', 'First collection'), ('col-two', 'signal-two', 'Second collection');
  `);
  const insert = database.prepare(`INSERT INTO products
    (id, slug, public_name, public_description, category_id, retail_price, tags_json, availability, vendor_id, vendor_cost, source_reference, margin, ingestion_status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'vault-private-vendor', 42, 'vault-private-source', 13, 'vault-private-status')`);
  database.transaction(() => {
    insert.run("cat", "cat", "Plain category item", "Ordinary", "cat-signal", 100, "[]", "in_stock");
    insert.run("coll", "coll", "Plain collection item", "Ordinary", "cat-other", 200, "[]", "in_stock");
    insert.run("multi", "multi", "Plain multiple item", "Ordinary", "cat-signal", 300, "[]", "out_of_stock");
    insert.run("name", "name", "Signal nameonly", "Ordinary", "cat-other", 400, "[]", "in_stock");
    insert.run("desc", "desc", "Plain description item", "Signal descriptiononly", "cat-other", 500, "[]", "in_stock");
    insert.run("tag", "tag", "Plain tag item", "Ordinary", "cat-other", 600, '["signal-tagonly"]', "in_stock");
    insert.run("private", "private", "Plain private item", "Ordinary", "cat-other", 700, "[]", "in_stock");
    database.exec(`INSERT INTO product_collections(product_id, collection_id) VALUES
      ('coll', 'col-one'), ('multi', 'col-one'), ('multi', 'col-two')`);
  })();
  vi.doMock("../client", () => ({ db: database }));
  vi.doMock("../seed", seedTrap);
  const { ProductRepository: Repo } = await import("./product.repository");
  const { ProductService: Service } = await import("../../services/product.service");
  repository = new Repo();
  service = new Service();
  expect((await import("../client")).db).toBe(database);
  expect(database.name).toBe(":memory:");
});

afterEach(() => {
  expect(seedTrap).not.toHaveBeenCalled();
  database.close();
  vi.doUnmock("../client");
  vi.doUnmock("../seed");
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("public SQLite product search", () => {
  it("preserves an explicit zero variant price across public list and detail reads", () => {
    database.prepare("INSERT INTO product_variants(id,product_id,name,sku,price) VALUES ('zero','name','Zero fixture','zero-fixture',0)").run();
    expect(service.getProducts({ search: "nameonly" }).products[0].variants[0].price).toBe(0);
    expect(service.getProductBySlug("name")?.variants[0].price).toBe(0);
    expect(service.getProductById("name")?.variants[0].price).toBe(0);
  });

  it("matches a category slug even when name, description and tags do not", () => {
    const result = repository.findAll({ search: "shirts", sort: "price_asc" });
    expect(result.total).toBe(2);
    expect(result.products.map(product => product.id)).toEqual(["cat", "multi"]);
  });

  it("matches a collection slug even when public product text does not", () => {
    const result = repository.findAll({ search: "signal-one", sort: "price_asc" });
    expect(result.total).toBe(2);
    expect(result.products.map(product => product.id)).toEqual(["coll", "multi"]);
  });

  it("counts mixed matches and a product in two matching collections once across pages", () => {
    const first = service.getProducts({ search: "SiGnAl", page: 1, limit: 2, sort: "price_asc" });
    const second = service.getProducts({ search: "SiGnAl", page: 2, limit: 2, sort: "price_asc" });
    const third = service.getProducts({ search: "SiGnAl", page: 3, limit: 2, sort: "price_asc" });
    expect([first.total, second.total, third.total]).toEqual([6, 6, 6]);
    expect([first.totalPages, second.totalPages, third.totalPages]).toEqual([3, 3, 3]);
    expect([first.page, second.page, third.page]).toEqual([1, 2, 3]);
    expect([...first.products, ...second.products, ...third.products].map(product => product.id))
      .toEqual(["cat", "coll", "multi", "name", "desc", "tag"]);
  });

  it.each([["nameonly", "name"], ["descriptiononly", "desc"], ["tagonly", "tag"]])
    ("retains public text matching for %s", (query, id) => {
      const result = service.getProducts({ search: query });
      expect(result.total).toBe(1);
      expect(result.products.map(product => product.id)).toEqual([id]);
    });

  it("combines search with category, collection, availability and price filters using AND", () => {
    const category = service.getProducts({ search: "signal", category: "signal-shirts", availability: "in_stock" });
    expect(category.total).toBe(1);
    expect(category.products.map(product => product.id)).toEqual(["cat"]);
    const collection = service.getProducts({ search: "signal", collection: "signal-one", minPrice: 250 });
    expect(collection.total).toBe(1);
    expect(collection.products.map(product => product.id)).toEqual(["multi"]);
    expect(service.getProducts({ search: "descriptiononly", category: "signal-shirts" }).total).toBe(0);
  });

  it("does not search private vendor data or include it in the public projection", () => {
    expect(service.getProducts({ search: "vault-private" }).total).toBe(0);
    const result = service.getProducts({ search: "signal", limit: 100 });
    expect(result.total).toBe(6);
    for (const product of result.products) {
      for (const key of ["internal", "vendor_id", "vendor_cost", "source_reference", "margin", "ingestion_status", "vendorId", "vendorCost", "sourceReference", "ingestionStatus"]) {
        expect(product).not.toHaveProperty(key);
      }
    }
    expect(JSON.stringify(result.products)).not.toContain("vault-private");
  });
});


describe("literal search mode", () => {
  it("does not let an unrelated malformed legacy tag field break valid literal matches", () => {
    database.prepare("UPDATE products SET tags_json = ? WHERE id = 'private'").run("not-json");
    const result = service.getProducts({ search: "tagonly", searchMode: "literal" });
    expect(result.total).toBe(1);
    expect(result.products.map(product => product.id)).toEqual(["tag"]);
    expect(service.getProducts({ search: "not-json", searchMode: "literal" }).total).toBe(0);
  });

  it("matches literal percent, underscore and backslash across public fields without wildcard false matches", () => {
    const slash = String.fromCharCode(92);
    database.prepare("UPDATE products SET public_name = ? WHERE id = 'name'").run("name%only");
    database.prepare("UPDATE products SET public_description = ? WHERE id = 'desc'").run("desc_only");
    database.prepare("UPDATE products SET public_name = ? WHERE id = 'tag'").run(`tag${slash}only`);
    for (const [query, id] of [["%", "name"], ["_", "desc"], [slash, "tag"]]) {
      const result = service.getProducts({ search: query, searchMode: "literal" });
      expect(result.products.map(product => product.id)).toEqual([id]);
      expect(result.total).toBe(1);
      expect(JSON.stringify(result)).not.toContain("vault-private");
    }
    expect(service.getProducts({ search: "%" }).total).toBe(7);
    expect(service.getProducts({ search: "_" }).total).toBe(7);
    expect(service.getProducts({ search: slash }).products.map(product => product.id)).toEqual(["tag"]);
    expect(service.getProducts({ search: slash, searchMode: "pattern" }).products.map(product => product.id)).toEqual(["tag"]);
  });

  it("searches escaped category and collection slugs as a deduplicated union", () => {
    database.prepare("UPDATE categories SET slug = ? WHERE id = 'cat-signal'").run("sale%set");
    database.prepare("UPDATE collections SET slug = ? WHERE id = 'col-one'").run("sale%archive");
    const result = service.getProducts({ search: "sale%", searchMode: "literal", sort: "price_asc" });
    expect(result.total).toBe(3);
    expect(result.products.map(product => product.id)).toEqual(["cat", "coll", "multi"]);
    expect(service.getProducts({ search: "sale_", searchMode: "literal" }).total).toBe(0);
  });

  it("matches decoded literal special characters only in text tag values", () => {
    const slash = String.fromCharCode(92);
    for (const tag of ["rare%tag", "rare_tag", `rare${slash}tag`]) {
      database.prepare("UPDATE products SET tags_json = ? WHERE id = 'tag'").run(JSON.stringify([tag]));
      expect(service.getProducts({ search: tag, searchMode: "literal" }).products.map(product => product.id)).toEqual(["tag"]);
    }
    expect(service.getProducts({ search: "[", searchMode: "literal" }).total).toBe(0);
    database.prepare("UPDATE products SET tags_json = ? WHERE id = 'tag'").run(JSON.stringify([12345]));
    expect(service.getProducts({ search: "12345", searchMode: "literal" }).total).toBe(0);
    database.prepare("UPDATE products SET tags_json = ? WHERE id = 'tag'").run(JSON.stringify({ hidden: "objectvalue" }));
    expect(service.getProducts({ search: "objectvalue", searchMode: "literal" }).total).toBe(0);
  });
});
