import Database from "better-sqlite3";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { initSchema } from "../schema";
import type { OrderRepository, OrderRecord } from "./order.repository";
import type { ProductRepository } from "./product.repository";

let db: Database.Database;
let repository: OrderRepository;
let products: ProductRepository;
let ProductRepo: typeof ProductRepository;
let dataExisted: boolean;
const seedImport = vi.fn(() => { throw new Error("Persistent seed import forbidden"); });
const token = "synthetic-order-capability";

function snapshot() {
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all() as { name: string }[];
  return Object.fromEntries(tables.map(({ name }) => [name,
    db.prepare(`SELECT * FROM "${name}"`).all().sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))),
  ]));
}

function read(): OrderRecord { return repository.findOrderById("order")!; }

function expectHistorical(order = read()) {
  expect(order.items.map(item => [item.id, item.productId, item.variantId, item.quantity,
    item.product.publicName, item.variant.sku, item.variant.price, item.product.retailPrice])).toEqual([
    ["line-1", "product", "variant-1", 2, "Historical garment", "OLD-1", 1200, 1200],
    ["line-2", "product", "variant-2", 1, "Historical garment", "OLD-2", 2000, 2000],
  ]);
  expect(order).toMatchObject({ subtotal: 4400, total: 6900 });
}

beforeEach(async () => {
  vi.resetModules();
  seedImport.mockClear();
  dataExisted = existsSync("data");
  db = new Database(":memory:");
  db.pragma("foreign_keys = ON");
  initSchema(db);
  db.exec(`
    INSERT INTO categories VALUES ('category','fixture','Fixture',NULL);
    INSERT INTO products (id,slug,public_name,public_description,category_id,retail_price)
      VALUES ('product','fixture','Historical garment','Current enrichment','category',1000);
    INSERT INTO product_variants (id,product_id,name,sku,price,options_json) VALUES
      ('variant-1','product','Current first','OLD-1',1200,'{"size":"M"}'),
      ('variant-2','product','Current second','OLD-2',2000,'{"size":"L"}');
    INSERT INTO product_images (id,product_id,url,alt_text)
      VALUES ('image','product','/synthetic.png','Synthetic enrichment');
    INSERT INTO orders (id,order_number,customer_id,customer_email,shipping_address_json,subtotal,total,payment_reference,created_at,updated_at)
      VALUES ('order','SYNTHETIC-1','customer','buyer@example.test','{"city":"Synthetic"}',4400,6900,'REF-1','2000-01-01','2000-01-02'),
      ('other-order','SYNTHETIC-2','customer','buyer@example.test','{}',1900,4400,'REF-2','2000-01-01','2000-01-02');
    INSERT INTO order_items (id,order_id,product_id,variant_id,product_name,variant_sku,quantity,unit_price,total_price)
      VALUES ('line-1','order','product','variant-1','Historical garment','OLD-1',2,1200,2400),
      ('line-2','order','product','variant-2','Historical garment','OLD-2',1,2000,2000),
      ('other-line','other-order','product','variant-1','Earlier garment','EARLIER-1',1,1900,1900);
  `);
  db.prepare("UPDATE orders SET order_access_token_hash=? WHERE id='order'").run(createHash("sha256").update(token).digest("hex"));
  vi.doMock("../client", () => ({ db }));
  vi.doMock("../seed", seedImport);
  const repositoryModule = await import("./order.repository");
  const productModule = await import("./product.repository");
  repository = new repositoryModule.OrderRepository();
  ProductRepo = productModule.ProductRepository;
  products = new ProductRepo();
});

afterEach(() => {
  expect(seedImport).not.toHaveBeenCalled();
  expect(existsSync("data")).toBe(dataExisted);
  vi.restoreAllMocks();
  vi.doUnmock("../client");
  vi.doUnmock("../seed");
  db.close();
  vi.resetModules();
});

describe("historical order projection with real isolated SQLite", () => {
  it("projects each stored line rather than the product base price", () => { expectHistorical(); });

  it("preserves the captured name after a catalogue rename", () => {
    db.exec("UPDATE products SET public_name='Renamed current garment'");
    expectHistorical();
  });

  it("preserves line prices after current product price changes", () => {
    db.exec("UPDATE products SET retail_price=9900");
    expectHistorical();
  });

  it("preserves SKU and unit price after current variant changes", () => {
    db.exec("UPDATE product_variants SET sku='NEW-'||id, price=8800, name='New current label'");
    expectHistorical();
    expect(read().items[0].variant.name).toBe("New current label");
  });

  it("preserves a zero stored price without a truthy fallback", () => {
    db.exec("UPDATE order_items SET unit_price=0,total_price=0 WHERE id='line-1'; UPDATE orders SET subtotal=2000,total=4500 WHERE id='order'");
    const line = read().items.find(item => item.id === "line-1")!;
    expect([line.variant.price, line.product.retailPrice, line.quantity]).toEqual([0, 0, 2]);
    expect(read()).toMatchObject({ subtotal: 2000, total: 4500 });
  });

  it("retains historical lines after the product is deleted", () => {
    db.exec("DELETE FROM products WHERE id='product'");
    expectHistorical();
    expect(read().items[0].product.images).toEqual([]);
    expect(db.prepare("SELECT COUNT(*) AS n FROM order_items").get()).toEqual({ n: 3 });
  });

  it("uses historical fallback when the selected variant is deleted", () => {
    db.exec("DELETE FROM product_variants WHERE id='variant-1'");
    expectHistorical();
    expect(read().items[0].variant).toMatchObject({ id: "variant-1", options: {} });
  });

  it("never substitutes an unrelated variant for dangling catalogue IDs", () => {
    db.exec("UPDATE order_items SET product_id='missing-product',variant_id='missing-variant' WHERE id='line-1'");
    const line = read().items[0];
    expect(line).toMatchObject({ productId: "missing-product", variantId: "missing-variant", quantity: 2,
      product: { publicName: "Historical garment", retailPrice: 1200 },
      variant: { id: "missing-variant", sku: "OLD-1", price: 1200 } });
  });

  it.each(["id", "number", "reference"] as const)("returns equivalent recorded facts by %s", (lookup) => {
    db.exec("UPDATE products SET public_name='Current'; UPDATE product_variants SET price=9999");
    const order = lookup === "id" ? repository.findOrderById("order") : lookup === "number"
      ? repository.findOrderByNumber("SYNTHETIC-1") : repository.findOrderByPaymentReference("REF-1");
    expectHistorical(order!);
    expect(order).toEqual(read());
  });

  it("preserves the exact public order and line keys", () => {
    expect(Object.keys(read()).sort()).toEqual([
      "id", "orderNumber", "cartId", "customerId", "customerEmail", "customerFirstName", "customerLastName",
      "customerPhone", "shippingAddress", "items", "subtotal", "total", "status", "paymentStatus", "paymentReference", "createdAt", "updatedAt",
    ].sort());
    expect(Object.keys(read().items[0]).sort()).toEqual(["id", "productId", "variantId", "quantity", "product", "variant"].sort());
    expect(read()).not.toHaveProperty("currency");
    expect(read().items[0]).not.toHaveProperty("lineTotal");
  });

  it("retains live media and options only as compatible enrichment", () => {
    const line = read().items[0];
    expect(line.product.images[0]).toMatchObject({ url: "/synthetic.png", altText: "Synthetic enrichment" });
    expect(line.variant.options).toEqual({ size: "M" });
    expect(line.product.publicDescription).toBe("Current enrichment");
  });

  it("keeps the selected nested variant consistent without repricing other variants", () => {
    const line = read().items[0];
    expect(line.product.variants.find(v => v.id === line.variantId)).toEqual(line.variant);
    expect(line.product.variants.find(v => v.id === "variant-2")!.price).toBe(2000);
  });

  it("does not mutate shared cached catalogue objects or another order's facts", () => {
    const shared = products.findById("product")!;
    const original = structuredClone(shared);
    vi.spyOn(ProductRepo.prototype, "findById").mockReturnValue(shared);
    const first = read();
    const second = repository.findOrderById("other-order")!;
    expect(first.items[0].variant.price).toBe(1200);
    expect(second.items[0].variant.price).toBe(1900);
    expect(second.items[0].product.publicName).toBe("Earlier garment");
    expect(second.items[0].variant.sku).toBe("EARLIER-1");
    expect(shared).toEqual(original);
    expect(read()).toEqual(first);
  });

  it("does not change catalogue endpoint data while projecting an order", () => {
    const before = products.findById("product");
    read();
    expect(products.findById("product")).toEqual(before);
    expect(before!.retailPrice).toBe(1000);
  });

  it("preserves all stored data including line totals and currency on reads", () => {
    db.exec("UPDATE orders SET currency='USD' WHERE id='order'; UPDATE order_items SET total_price=2345 WHERE id='line-1'");
    const before = snapshot();
    read(); repository.findOrderByNumber("SYNTHETIC-1"); repository.findOrderByPaymentReference("REF-1");
    expect(snapshot()).toEqual(before);
    expect(db.prepare("SELECT currency FROM orders WHERE id='order'").get()).toEqual({ currency: "USD" });
    expect(db.prepare("SELECT total_price FROM order_items WHERE id='line-1'").get()).toEqual({ total_price: 2345 });
  });

  it("preserves customer, status, dates, totals and access checks", () => {
    expect(read()).toMatchObject({ customerId: "customer", customerEmail: "buyer@example.test", shippingAddress: { city: "Synthetic" },
      status: "pending", paymentStatus: "pending", createdAt: "2000-01-01", updatedAt: "2000-01-02", subtotal: 4400, total: 6900 });
    expect(repository.verifyOrderAccessToken("order", token)).toBe(true);
    expect(repository.verifyOrderAccessToken("order", "wrong")).toBe(false);
    expect(repository.verifyOrderAccessToken("order", "")).toBe(false);
    expect(repository.verifyOrderAccessToken("other-order", token)).toBe(false);
    expect(read()).not.toHaveProperty("accessToken");
  });

  it("keeps creation snapshots, token result and returned shape compatible", () => {
    const product = products.findById("product")!;
    const variant = product.variants.find(v => v.id === "variant-1")!;
    const order = repository.createOrder({ customer: { email: "new@example.test" }, shippingAddress: { address: "Synthetic", city: "Synthetic", state: "Lagos" },
      items: [{ id: "input", productId: product.id, variantId: variant.id, quantity: 3, product, variant }], subtotal: 3600, total: 6100 });
    expect(order).toMatchObject({ subtotal: 3600, total: 6100, accessToken: expect.any(String) });
    expect(repository.verifyOrderAccessToken(order.id, order.accessToken!)).toBe(true);
    expect(db.prepare("SELECT quantity,unit_price,total_price FROM order_items WHERE order_id=?").get(order.id)).toEqual({ quantity: 3, unit_price: 1200, total_price: 3600 });
    db.exec("UPDATE products SET public_name='Changed'; UPDATE product_variants SET price=9000");
    expect(repository.findOrderById(order.id)!.items[0]).toMatchObject({ quantity: 3, product: { publicName: "Historical garment", retailPrice: 1200 }, variant: { sku: "OLD-1", price: 1200 } });
    expect(repository.findOrderById(order.id)).not.toHaveProperty("accessToken");
  });
});
