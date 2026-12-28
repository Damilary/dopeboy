import Database from "better-sqlite3";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { initSchema } from "../db/schema";
import type { CreateOrderParams, OrderService } from "./order.service";
import type { CustomerRepository } from "../db/repositories/customer.repository";
import type { OrderRepository } from "../db/repositories/order.repository";

type Row = Record<string, string | number | null>;
type Snapshot = Record<string, Row[]>;
type CustomerCase = "new" | "existing replacement" | "existing absent optionals";
type Stage = "customer SQL" | "after upsert" | "defaults cleared" | "after address" |
  "order SQL" | "first item SQL" | "last item SQL" | "hydration" | "commit";

const stages: Stage[] = ["customer SQL", "after upsert", "defaults cleared", "after address",
  "order SQL", "first item SQL", "last item SQL", "hydration", "commit"];
const customerCases: CustomerCase[] = ["new", "existing replacement", "existing absent optionals"];
const seedImport = vi.fn(() => { throw new Error("Real seed module must never be evaluated"); });
let database: Database.Database;
let service: OrderService;
let CustomerRepo: typeof CustomerRepository;
let OrderRepo: typeof OrderRepository;
let dataDirectoryExisted: boolean;

function snapshot(): Snapshot {
  const tables = database.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all() as { name: string }[];
  return Object.fromEntries(tables.map(({ name }) => {
    const rows = database.prepare(`SELECT * FROM "${name}"`).all() as Row[];
    return [name, rows.sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)))];
  }));
}

// Trigger observers cannot execute reentrant JS queries on this connection.
// SQLite reads every column before invoking the pure observer callback.
function snapshotSql(): string {
  return `json_object(${Object.keys(snapshot()).map(table => {
    const columns = database.prepare(`PRAGMA table_info("${table}")`).all() as { name: string }[];
    const pairs = columns.map(({ name }) => `'${name}', "${name}"`).join(", ");
    return `'${table}', json((SELECT json_group_array(json_object(${pairs})) FROM "${table}"))`;
  }).join(", ")})`;
}

function seed(): void {
  database.exec(`
    INSERT INTO categories VALUES ('category', 'fixture', 'Fixture', NULL);
    INSERT INTO collections VALUES ('collection', 'fixture', 'Fixture', NULL, NULL);
    INSERT INTO products (id, slug, public_name, public_description, category_id, retail_price)
      VALUES ('product', 'fixture', 'Synthetic item', 'Synthetic description', 'category', 1000);
    INSERT INTO product_variants (id, product_id, name, sku, price)
      VALUES ('variant-1', 'product', 'First', 'FIXTURE-1', 1200), ('variant-2', 'product', 'Second', 'FIXTURE-2', 2000);
    INSERT INTO product_images (id, product_id, url, alt_text) VALUES ('image', 'product', '/synthetic.png', 'Synthetic');
    INSERT INTO product_collections VALUES ('product', 'collection');
    INSERT INTO carts (id) VALUES ('cart'), ('unrelated-cart');
    INSERT INTO cart_items (id, cart_id, product_id, variant_id, quantity, created_at) VALUES
      ('cart-item-1', 'cart', 'product', 'variant-1', 2, '2000-01-01'),
      ('cart-item-2', 'cart', 'product', 'variant-2', 1, '2000-01-02'),
      ('unrelated-cart-item', 'unrelated-cart', 'product', 'variant-1', 1, '2000-01-01');
    INSERT INTO customers (id, email, first_name, created_at, updated_at)
      VALUES ('unrelated-customer', 'sentinel@example.test', 'Sentinel', '2000-01-01', '2000-01-02');
    INSERT INTO customer_addresses (id, customer_id, address_line1, city, state, is_default)
      VALUES ('unrelated-address', 'unrelated-customer', 'Synthetic sentinel', 'Synthetic city', 'Lagos', 1);
    INSERT INTO orders (id, order_number, customer_id, customer_email, shipping_address_json, subtotal, total)
      VALUES ('unrelated-order', 'SYNTHETIC-SENTINEL', 'unrelated-customer', 'sentinel@example.test', '{}', 1000, 3500);
    INSERT INTO order_items (id, order_id, product_id, variant_id, product_name, variant_sku, quantity, unit_price, total_price)
      VALUES ('unrelated-order-item', 'unrelated-order', 'product', 'variant-1', 'Sentinel', 'FIXTURE-1', 1, 1000, 1000);
    INSERT INTO payment_records (id, order_id, reference, amount_in_kobo)
      VALUES ('unrelated-payment', 'unrelated-order', 'SYNTHETIC-REFERENCE', 350000);
    INSERT INTO inventory_reservations (id, variant_id, quantity, cart_id, order_id, expires_at)
      VALUES ('unrelated-reservation', 'variant-1', 1, 'unrelated-cart', 'unrelated-order', '2099-01-01');
    INSERT INTO restock_subscriptions (id, product_id, email) VALUES ('subscription', 'product', 'sentinel@example.test');
    INSERT INTO preorders (id, product_id, variant_id, customer_email) VALUES ('preorder', 'product', 'variant-1', 'sentinel@example.test');
  `);
}

function params(kind: CustomerCase): CreateOrderParams {
  return {
    cartId: "cart",
    customer: kind === "existing absent optionals" ? { email: " BUYER@EXAMPLE.TEST " } : {
      email: " BUYER@EXAMPLE.TEST ", firstName: " Replacement ", lastName: " Synthetic ",
    },
    shippingAddress: { address: " Synthetic address ", city: " Synthetic city ", state: " Lagos ", postalCode: " TEST ", country: " " },
  };
}

function seedCustomer(kind: CustomerCase, flags: number[] = [1, 0, 2, -1]): void {
  if (kind === "new") return;
  database.exec(`INSERT INTO customers (id, email, first_name, last_name, phone, created_at, updated_at)
    VALUES ('buyer', 'buyer@example.test', 'Original', 'Profile', 'synthetic-contact-not-dialable', '2000-01-01', '2000-01-02')`);
  flags.forEach((flag, index) => {
    database.prepare(`INSERT INTO customer_addresses (id, customer_id, address_line1, city, state, is_default, created_at, updated_at)
      VALUES (?, 'buyer', 'Synthetic old address', 'Synthetic city', 'Lagos', ?, '2000-01-01', '2000-01-02')`).run(`old-${index}`, flag);
  });
}

function targetRows(state: Snapshot, table: string): Row[] {
  if (table === "customers") return state.customers.filter(row => row.email === "buyer@example.test");
  return state[table].filter(row => row.customer_id !== "unrelated-customer");
}

function assertIntermediate(stage: Stage, state: Snapshot, before: Snapshot, kind: CustomerCase): void {
  const customers = targetRows(state, "customers");
  if (stage === "customer SQL") {
    expect(customers).toEqual(targetRows(before, "customers"));
    return;
  }
  expect(customers).toHaveLength(1);
  expect(customers[0]).toMatchObject({ email: "buyer@example.test", first_name: kind === "existing absent optionals" ? "Original" : "Replacement" });
  if (kind !== "new") expect(customers[0].updated_at).not.toBe("2000-01-02");
  const oldAddresses = state.customer_addresses.filter(row => String(row.id).startsWith("old-"));
  if (stage === "defaults cleared") expect(oldAddresses.every(row => row.is_default === 0)).toBe(true);
  const afterAddress = ["after address", "order SQL", "first item SQL", "last item SQL", "hydration", "commit"].includes(stage);
  expect(state.customer_addresses.length).toBe(before.customer_addresses.length + Number(afterAddress));
  const orderInserted = ["first item SQL", "last item SQL", "hydration", "commit"].includes(stage);
  expect(state.orders.length).toBe(before.orders.length + Number(orderInserted));
  const itemsInserted = stage === "last item SQL" ? 1 : ["hydration", "commit"].includes(stage) ? 2 : 0;
  expect(state.order_items.length).toBe(before.order_items.length + itemsInserted);
}

function installFault(stage: Stage, kind: CustomerCase): { observed: () => Snapshot | undefined; active: () => boolean; remove: () => void } {
  let intermediate: Snapshot | undefined;
  let active = false;
  const observe = () => { intermediate = snapshot(); active = database.inTransaction; };
  const fail = () => { observe(); throw new Error(`b09:${stage}`); };
  let remove = () => { database.exec("DROP TRIGGER IF EXISTS b09_fault"); };
  if (stage === "after upsert") {
    const original = CustomerRepo.prototype.createOrUpdateCustomer;
    const spy = vi.spyOn(CustomerRepo.prototype, "createOrUpdateCustomer").mockImplementation(function(this: CustomerRepository, input) {
      original.call(this, input);
      return fail();
    });
    remove = () => spy.mockRestore();
  } else if (stage === "after address") {
    const original = CustomerRepo.prototype.addAddress;
    const spy = vi.spyOn(CustomerRepo.prototype, "addAddress").mockImplementation(function(this: CustomerRepository, id, address) {
      original.call(this, id, address);
      return fail();
    });
    remove = () => spy.mockRestore();
  } else if (stage === "hydration" || stage === "commit") {
    const original = OrderRepo.prototype.findOrderById;
    const spy = vi.spyOn(OrderRepo.prototype, "findOrderById").mockImplementation(function(this: OrderRepository, id) {
      const result = original.call(this, id);
      observe();
      if (stage === "hydration") throw new Error(`b09:${stage}`);
      return result;
    });
    remove = () => { spy.mockRestore(); database.exec("DROP TRIGGER IF EXISTS b09_fault"); };
    if (stage === "commit") {
      database.exec(`CREATE TABLE b09_parent (id INTEGER PRIMARY KEY);
        CREATE TABLE b09_deferred (parent_id INTEGER REFERENCES b09_parent(id) DEFERRABLE INITIALLY DEFERRED);
        CREATE TRIGGER b09_fault AFTER INSERT ON orders BEGIN INSERT INTO b09_deferred VALUES (999); END;`);
    }
  } else {
    const sqlSnapshot = snapshotSql();
    database.function("b09_observe", (json: string) => {
      intermediate = JSON.parse(json) as Snapshot;
      for (const rows of Object.values(intermediate)) rows.sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
      active = database.inTransaction;
    });
    const target = stage === "customer SQL" ? `${kind === "new" ? "INSERT" : "UPDATE"} ON customers` :
      stage === "defaults cleared" ? "INSERT ON customer_addresses" : stage === "order SQL" ? "INSERT ON orders" : "INSERT ON order_items";
    const condition = stage === "last item SQL" ? "WHEN NEW.variant_id = 'variant-2'" : "";
    database.exec(`CREATE TRIGGER b09_fault BEFORE ${target} ${condition} BEGIN
      SELECT b09_observe(${sqlSnapshot}); SELECT RAISE(ABORT, 'b09:${stage}'); END;`);
  }
  return { observed: () => intermediate, active: () => active, remove };
}

function assertUnrelated(before: Snapshot, after: Snapshot): void {
  for (const [table, rows] of Object.entries(before)) {
    if (["customers", "customer_addresses", "orders", "order_items"].includes(table)) {
      expect(after[table].filter(row => String(row.id).startsWith("unrelated-")), table).toEqual(rows.filter(row => String(row.id).startsWith("unrelated-")));
    } else expect(after[table], table).toEqual(rows);
  }
}

function assertSuccess(kind: CustomerCase, before: Snapshot, input = params(kind)): ReturnType<OrderService["createOrder"]> {
  const order = service.createOrder(input);
  expect(order).not.toBeInstanceOf(Promise);
  expect(order).toEqual({
    id: expect.any(String), orderNumber: expect.any(String), cartId: "cart", customerId: expect.any(String),
    customerEmail: "buyer@example.test",
    customerFirstName: kind === "existing absent optionals" ? undefined : "Replacement",
    customerLastName: kind === "existing absent optionals" ? undefined : "Synthetic",
    customerPhone: undefined, shippingAddress: input.shippingAddress, items: expect.any(Array),
    subtotal: 4400, total: 6900, status: "pending", paymentStatus: "pending", paymentReference: undefined,
    createdAt: expect.any(String), updatedAt: expect.any(String), accessToken: expect.any(String),
  });
  expect(order.id).toMatch(/^ord-[\da-f-]{36}$/);
  expect(order.orderNumber).toMatch(/^DB-\d{4}-\d{4}$/);
  expect(order.accessToken).toMatch(/^[\da-f]{64}$/);
  expect(order.items.map(item => [item.variantId, item.quantity])).toEqual([["variant-1", 2], ["variant-2", 1]]);
  const after = snapshot();
  expect(after.orders).toHaveLength(before.orders.length + 1);
  expect(after.order_items).toHaveLength(before.order_items.length + 2);
  expect(after.customer_addresses).toHaveLength(before.customer_addresses.length + 1);
  expect(after.customers).toHaveLength(before.customers.length + Number(kind === "new"));
  const customer = targetRows(after, "customers")[0];
  expect(customer).toMatchObject({ first_name: kind === "existing absent optionals" ? "Original" : "Replacement",
    last_name: kind === "existing absent optionals" ? "Profile" : "Synthetic",
    phone: kind === "new" ? null : "synthetic-contact-not-dialable" });
  if (kind !== "new") expect(customer).toMatchObject({ id: "buyer", created_at: "2000-01-01" });
  const addresses = after.customer_addresses.filter(row => row.customer_id === customer.id);
  expect(addresses.filter(row => row.is_default !== 0)).toHaveLength(1);
  expect(addresses.find(row => !String(row.id).startsWith("old-"))).toMatchObject({ address_line1: "Synthetic address", city: "Synthetic city", state: "Lagos", postal_code: "TEST", country: "Nigeria", is_default: 1 });
  const raw = after.orders.find(row => row.id === order.id)!;
  expect(raw).toMatchObject({ currency: "NGN", customer_id: customer.id, order_access_token_hash: createHash("sha256").update(order.accessToken!).digest("hex") });
  expect(raw.order_access_token_hash).not.toBe(order.accessToken);
  expect(after.order_items.filter(row => row.order_id === order.id).map(row =>
    [row.variant_id, row.quantity, row.unit_price, row.total_price]).sort()).toEqual([
    ["variant-1", 2, 1200, 2400], ["variant-2", 1, 2000, 2000],
  ]);
  expect(service.verifyOrderAccessToken(order.id, order.accessToken!)).toBe(true);
  expect(service.verifyOrderAccessToken(order.id, "")).toBe(false);
  expect(service.verifyOrderAccessToken(order.id, "wrong-token")).toBe(false);
  expect(service.verifyOrderAccessToken("unrelated-order", order.accessToken!)).toBe(false);
  expect(service.verifyOrderAccessToken("missing-order", order.accessToken!)).toBe(false);
  expect(service.getOrderById(order.id)).toEqual({ ...order, accessToken: undefined });
  assertUnrelated(before, after);
  expect(database.inTransaction).toBe(false);
  return order;
}

beforeEach(async () => {
  vi.resetModules();
  seedImport.mockClear();
  dataDirectoryExisted = existsSync("data");
  database = new Database(":memory:");
  database.pragma("foreign_keys = ON");
  initSchema(database);
  seed();
  vi.doMock("../db/client", () => ({ db: database }));
  vi.doMock("../db/seed", seedImport);
  const { OrderService: Service } = await import("./order.service");
  ({ CustomerRepository: CustomerRepo } = await import("../db/repositories/customer.repository"));
  ({ OrderRepository: OrderRepo } = await import("../db/repositories/order.repository"));
  expect((await import("../db/client")).db).toBe(database);
  expect(database.name).toBe(":memory:");
  expect(database.pragma("foreign_keys", { simple: true })).toBe(1);
  service = new Service();
});

afterEach(() => {
  vi.restoreAllMocks();
  expect(seedImport).not.toHaveBeenCalled();
  expect(existsSync("data")).toBe(dataDirectoryExisted);
  database.close();
  vi.doUnmock("../db/client");
  vi.doUnmock("../db/seed");
  vi.resetModules();
});

describe.each(customerCases)("whole order write rollback: %s", kind => {
  it.each(stages)("restores every durable column at %s and permits a clean retry", stage => {
    seedCustomer(kind);
    const fault = installFault(stage, kind);
    const before = snapshot();
    expect(() => service.createOrder(params(kind))).toThrow(stage === "commit" ? "FOREIGN KEY constraint failed" : `b09:${stage}`);
    const observed = fault.observed();
    expect(observed, "fault must be reached after real SQL at the selected stage").toBeDefined();
    assertIntermediate(stage, observed!, before, kind);
    if (stage === "commit") {
      expect(observed!.b09_deferred).toEqual([{ parent_id: 999 }]);
      expect(observed!.b09_parent).toEqual([]);
    }
    expect(snapshot()).toEqual(before);
    expect(database.pragma("foreign_key_check")).toEqual([]);
    expect(database.inTransaction).toBe(false);
    expect(fault.active(), "write-stage evidence must use the owned transaction connection").toBe(true);
    fault.remove();
    assertSuccess(kind, before);
  });

  it("commits the unchanged synchronous DTO, defaults, totals and token semantics", () => {
    seedCustomer(kind);
    assertSuccess(kind, snapshot());
  });
});

it.each([{ flags: [] }, { flags: [1, 0] }, { flags: [1, 1, 2, -1] }])("restores existing address flags $flags exactly after a real insertion", ({ flags }) => {
  seedCustomer("existing replacement", flags);
  const before = snapshot();
  const fault = installFault("after address", "existing replacement");
  expect(() => service.createOrder(params("existing replacement"))).toThrow("b09:after address");
  assertIntermediate("after address", fault.observed()!, before, "existing replacement");
  expect(snapshot()).toEqual(before);
  expect(database.inTransaction).toBe(false);
  fault.remove();
  assertSuccess("existing replacement", before);
});

it.each([
  { state: "Lagos", tier: "standard" as const, fee: 2500 },
  { state: "Lagos", tier: "express" as const, fee: 5000 },
  { state: "FCT", tier: "standard" as const, fee: 4500 },
  { state: "FCT", tier: "express" as const, fee: 8500 },
])("retains integer naira totals for $state $tier", ({ state, tier, fee }) => {
  const input = params("new");
  input.shippingAddress.state = state;
  input.shippingTier = tier;
  const order = service.createOrder(input);
  expect(order.subtotal).toBe(4400);
  expect(order.total).toBe(4400 + fee);
  expect(Number.isSafeInteger(order.total * 100)).toBe(true);
  expect(database.inTransaction).toBe(false);
});

it("preserves successful repeat submissions and rejects tokens belonging to another order", () => {
  const first = assertSuccess("new", snapshot());
  database.prepare("UPDATE customers SET updated_at = '2000-01-01' WHERE id = ?").run(first.customerId);
  const before = snapshot();
  const second = service.createOrder(params("existing replacement"));
  expect(second.customerId).toBe(first.customerId);
  expect(snapshot().orders).toHaveLength(before.orders.length + 1);
  expect(snapshot().customer_addresses).toHaveLength(before.customer_addresses.length + 1);
  expect(snapshot().customers).toHaveLength(before.customers.length);
  const firstProfile = before.customers.find(row => row.id === first.customerId)!;
  const secondProfile = snapshot().customers.find(row => row.id === first.customerId)!;
  expect(secondProfile).toEqual({ ...firstProfile, updated_at: expect.any(String) });
  expect(secondProfile.updated_at).not.toBe(firstProfile.updated_at);
  assertUnrelated(before, snapshot());
  expect(first.id).not.toBe(second.id);
  expect(service.verifyOrderAccessToken(first.id, second.accessToken!)).toBe(false);
  expect(service.verifyOrderAccessToken(second.id, first.accessToken!)).toBe(false);
});

it("lets the caller roll back successful nested service and repository savepoints", () => {
  const before = snapshot();
  expect(() => database.transaction(() => {
    database.prepare("UPDATE products SET public_name = 'Caller-owned change'").run();
    const result = service.createOrder(params("new"));
    expect(database.inTransaction).toBe(true);
    expect(database.prepare("SELECT id FROM orders WHERE id = ?").get(result.id)).toBeDefined();
    throw new Error("caller rollback");
  })()).toThrow("caller rollback");
  expect(snapshot()).toEqual(before);
  expect(database.inTransaction).toBe(false);
  assertSuccess("new", before);
});

it("propagates an inner SQL failure through caller-owned work without committing it", () => {
  const fault = installFault("last item SQL", "new");
  const before = snapshot();
  expect(() => database.transaction(() => {
    database.prepare("UPDATE products SET public_name = 'Caller-owned change'").run();
    service.createOrder(params("new"));
  })()).toThrow("b09:last item SQL");
  expect(fault.observed()!.order_items).toHaveLength(before.order_items.length + 1);
  expect(snapshot()).toEqual(before);
  expect(database.inTransaction).toBe(false);
  fault.remove();
  assertSuccess("new", before);
});

it("rejects promise callbacks in the installed transaction helper and rolls back synchronous writes", () => {
  const before = snapshot();
  expect(() => database.transaction(() => {
    database.prepare("UPDATE products SET public_name = 'Must roll back'").run();
    return Promise.resolve("not business async");
  })()).toThrow("Transaction function cannot return a promise");
  expect(snapshot()).toEqual(before);
  expect(database.inTransaction).toBe(false);
});
