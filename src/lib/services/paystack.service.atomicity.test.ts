import Database from "better-sqlite3";
import { existsSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { initSchema } from "../db/schema";
import type { MockPaystackProvider, PaymentInitializationParams, PaymentSimulationOptions } from "./paystack.service";
import type { PaymentRepository } from "../db/repositories/payment.repository";
import type { OrderRepository } from "../db/repositories/order.repository";
import type { CartRepository } from "../db/repositories/cart.repository";

type Row = Record<string, string | number | null>;
type Snapshot = Record<string, Row[]>;
type Operation = "initialize" | PaymentSimulationOptions["scenario"];
const operations: Operation[] = ["initialize", "success", "failed_insufficient_funds", "failed_declined", "timeout"];
const messages = { success: "Successful", failed_insufficient_funds: "Insufficient funds", failed_declined: "Declined by issuing bank", timeout: "Transaction timed out" };
const seedImport = vi.fn(() => { throw new Error("Real seed import forbidden"); });
let database: Database.Database;
let provider: MockPaystackProvider;
let PaymentRepo: typeof PaymentRepository;
let OrderRepo: typeof OrderRepository;
let CartRepo: typeof CartRepository;
let dataExisted: boolean;
let referenceSequence: number;

function snapshot(): Snapshot {
  const tables = database.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all() as { name: string }[];
  return Object.fromEntries(tables.map(({ name }) => [name, (database.prepare(`SELECT * FROM "${name}"`).all() as Row[])
    .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)))]));
}

function seed(): void {
  database.exec(`
    INSERT INTO categories VALUES ('category', 'fixture', 'Fixture', NULL);
    INSERT INTO collections VALUES ('collection', 'fixture', 'Fixture', NULL, NULL);
    INSERT INTO products (id, slug, public_name, public_description, category_id, retail_price)
      VALUES ('product', 'fixture', 'Synthetic item', 'Synthetic description', 'category', 1000);
    INSERT INTO product_variants (id, product_id, name, sku, price) VALUES ('variant', 'product', 'Synthetic', 'FIXTURE', 1000);
    INSERT INTO product_images (id, product_id, url, alt_text) VALUES ('image', 'product', '/synthetic.png', 'Synthetic');
    INSERT INTO product_collections VALUES ('product', 'collection');
    INSERT INTO carts (id) VALUES ('cart'), ('unrelated-cart');
    INSERT INTO cart_items (id, cart_id, product_id, variant_id, quantity, created_at, updated_at) VALUES
      ('cart-item', 'cart', 'product', 'variant', 2, '2000-01-01', '2000-01-02'),
      ('unrelated-cart-item', 'unrelated-cart', 'product', 'variant', 1, '2000-01-01', '2000-01-02');
    INSERT INTO customers (id, email, first_name, created_at, updated_at) VALUES
      ('buyer', 'buyer@example.test', 'Buyer', '2000-01-01', '2000-01-02'),
      ('unrelated-customer', 'sentinel@example.test', 'Sentinel', '2000-01-01', '2000-01-02');
    INSERT INTO customer_addresses (id, customer_id, address_line1, city, state, is_default)
      VALUES ('unrelated-address', 'unrelated-customer', 'Synthetic', 'Synthetic', 'Lagos', 1);
    INSERT INTO orders (id, order_number, cart_id, customer_id, customer_email, shipping_address_json, subtotal, total, order_access_token_hash, created_at, updated_at) VALUES
      ('order', 'SYNTHETIC-ORDER', 'cart', 'buyer', 'buyer@example.test', '{}', 2000, 4500, 'synthetic-hash', '2000-01-01', '2000-01-02'),
      ('unrelated-order', 'SYNTHETIC-SENTINEL', 'unrelated-cart', 'unrelated-customer', 'sentinel@example.test', '{}', 1000, 3500, 'sentinel-hash', '2000-01-01', '2000-01-02');
    INSERT INTO order_items (id, order_id, product_id, variant_id, product_name, variant_sku, quantity, unit_price, total_price) VALUES
      ('order-item', 'order', 'product', 'variant', 'Synthetic', 'FIXTURE', 2, 1000, 2000),
      ('unrelated-order-item', 'unrelated-order', 'product', 'variant', 'Sentinel', 'FIXTURE', 1, 1000, 1000);
    INSERT INTO payment_records (id, order_id, reference, amount_in_kobo, status, created_at, updated_at)
      VALUES ('unrelated-payment', 'unrelated-order', 'SENTINEL-REFERENCE', 350000, 'paid', '2000-01-01', '2000-01-02');
    INSERT INTO inventory_reservations (id, variant_id, quantity, cart_id, order_id, expires_at)
      VALUES ('reservation', 'variant', 1, 'unrelated-cart', 'unrelated-order', '2099-01-01');
    INSERT INTO restock_subscriptions (id, product_id, email) VALUES ('subscription', 'product', 'sentinel@example.test');
    INSERT INTO preorders (id, product_id, variant_id, customer_email) VALUES ('preorder', 'product', 'variant', 'sentinel@example.test');
  `);
}

function params(): PaymentInitializationParams {
  return { orderId: "order", email: " BUYER@EXAMPLE.TEST ", amountInKobo: 450000 };
}

function prepare(operation: Operation): void {
  if (operation !== "initialize") {
    database.exec(`INSERT INTO payment_records (id, order_id, reference, amount_in_kobo, created_at, updated_at)
      VALUES ('payment', 'order', 'TARGET-REFERENCE', 450000, '2000-01-01', '2000-01-02');
      UPDATE orders SET payment_status = 'payment_pending', payment_reference = 'TARGET-REFERENCE' WHERE id = 'order';`);
  }
}

function execute(operation: Operation) {
  return operation === "initialize" ? provider.initializeTransaction(params()) :
    provider.simulateCallback({ reference: "TARGET-REFERENCE", scenario: operation });
}

function assertUnrelated(before: Snapshot, after: Snapshot): void {
  for (const [table, rows] of Object.entries(before)) {
    const scoped = ["orders", "payment_records", "cart_items"].includes(table);
    expect(scoped ? after[table].filter(row => String(row.id).startsWith("unrelated-")) : after[table], table)
      .toEqual(scoped ? rows.filter(row => String(row.id).startsWith("unrelated-")) : rows);
  }
}

async function assertSuccess(operation: Operation, before: Snapshot): Promise<void> {
  const promise = execute(operation);
  expect(promise).toBeInstanceOf(Promise);
  const result = await promise;
  const after = snapshot();
  const orderBefore = before.orders.find(row => row.id === "order")!;
  const rawOrder = after.orders.find(row => row.id === "order")!;
  const reference = result.reference;
  if (operation === "initialize") {
    expect(result).toEqual({ authorizationUrl: `/checkout/paystack-mock?reference=${reference}`, accessCode: `ac_mock_${reference}`, reference, status: "payment_pending" });
    expect(after.payment_records).toHaveLength(before.payment_records.length + 1);
    expect(after.payment_records.find(row => row.reference === reference)).toMatchObject({ order_id: "order", amount_in_kobo: 450000, currency: "NGN", status: "pending", gateway_response: null, paid_at: null });
    expect(rawOrder).toEqual({ ...orderBefore, payment_status: "payment_pending", payment_reference: reference, updated_at: expect.any(String) });
    expect(after.cart_items).toEqual(before.cart_items);
  } else {
    const paid = operation === "success";
    expect(result).toEqual({ reference: "TARGET-REFERENCE", orderId: "order", status: paid ? "paid" : "failed", gatewayResponse: messages[operation], amountInKobo: 450000, ...(paid ? { paidAt: "2026-10-25T12:00:00.000Z" } : {}) });
    expect(after.payment_records).toHaveLength(before.payment_records.length);
    const paymentBefore = before.payment_records.find(row => row.id === "payment")!;
    expect(after.payment_records.find(row => row.id === "payment")).toEqual({ ...paymentBefore, status: paid ? "paid" : "failed", gateway_response: messages[operation], paid_at: paid ? "2026-10-25T12:00:00.000Z" : paymentBefore.paid_at, updated_at: expect.any(String) });
    expect(rawOrder).toEqual({ ...orderBefore, status: paid ? "processing" : "pending", payment_status: paid ? "paid" : "failed", payment_reference: "TARGET-REFERENCE", updated_at: expect.any(String) });
    expect(after.cart_items).toEqual(paid ? before.cart_items.filter(row => row.cart_id !== "cart") : before.cart_items);
  }
  assertUnrelated(before, after);
  expect(database.pragma("foreign_key_check")).toEqual([]);
  expect(database.inTransaction).toBe(false);
}

type Fault = "payment SQL" | "after payment" | "order SQL" | "after order" | "cart SQL" | "after cart" | "payment hydration" | "result construction" | "commit";
function installFault(operation: Operation, stage: Fault) {
  let observed: Snapshot | undefined;
  let active = false;
  const observe = () => { observed = snapshot(); active = database.inTransaction; };
  const fail = () => { observe(); throw new Error(`g03:${stage}`); };
  const removers: (() => void)[] = [];
  if (["payment SQL", "order SQL", "cart SQL"].includes(stage)) {
    // SQL evaluates the complete snapshot before the non-reentrant JS observer.
    const sqlSnapshot = `json_object(${Object.keys(snapshot()).map(table => {
      const columns = database.prepare(`PRAGMA table_info("${table}")`).all() as { name: string }[];
      return `'${table}', json((SELECT json_group_array(json_object(${columns.map(({ name }) => `'${name}', "${name}"`).join(", ")})) FROM "${table}"))`;
    }).join(", ")})`;
    database.function("g03_observe", (json: string) => {
      observed = JSON.parse(json) as Snapshot;
      for (const rows of Object.values(observed)) rows.sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
      active = database.inTransaction;
    });
    const target = stage === "payment SQL" ? `${operation === "initialize" ? "INSERT" : "UPDATE"} ON payment_records` : stage === "order SQL" ? "UPDATE ON orders" : "DELETE ON cart_items";
    database.exec(`CREATE TRIGGER g03_fault BEFORE ${target} BEGIN SELECT g03_observe(${sqlSnapshot}); SELECT RAISE(ABORT, 'g03:${stage}'); END;`);
  } else if (stage === "result construction") {
    const original = PaymentRepo.prototype.findByReference;
    const spy = vi.spyOn(PaymentRepo.prototype, "findByReference").mockImplementation(function(this: PaymentRepository, reference) {
      const result = original.call(this, reference);
      if (result?.status === "pending") Object.defineProperty(result, "amountInKobo", { get: fail });
      return result;
    });
    removers.push(() => spy.mockRestore());
  } else if (stage === "payment hydration") {
    const original = PaymentRepo.prototype.findByReference;
    const spy = vi.spyOn(PaymentRepo.prototype, "findByReference").mockImplementation(function(this: PaymentRepository, reference) {
      const result = original.call(this, reference);
      if (operation === "initialize" || result?.status !== "pending") return fail();
      return result;
    });
    removers.push(() => spy.mockRestore());
  } else {
    const last = operation === "success" ? "after cart" : "after order";
    const targetStage = stage === "commit" ? last : stage;
    if (stage === "commit") {
      database.exec(`CREATE TABLE g03_parent (id INTEGER PRIMARY KEY);
        CREATE TABLE g03_deferred (parent_id INTEGER REFERENCES g03_parent(id) DEFERRABLE INITIALLY DEFERRED);
        CREATE TRIGGER g03_fault AFTER ${operation === "initialize" ? "INSERT" : "UPDATE"} ON payment_records
        BEGIN INSERT INTO g03_deferred VALUES (999); END;`);
    }
    const finish = () => { observe(); if (stage !== "commit") throw new Error(`g03:${stage}`); };
    if (targetStage === "after payment") {
      if (operation === "initialize") {
        const original = PaymentRepo.prototype.createPaymentRecord;
        const spy = vi.spyOn(PaymentRepo.prototype, "createPaymentRecord").mockImplementation(function(this: PaymentRepository, input) { const result = original.call(this, input); finish(); return result; });
        removers.push(() => spy.mockRestore());
      } else {
        const original = PaymentRepo.prototype.updatePaymentStatus;
        const spy = vi.spyOn(PaymentRepo.prototype, "updatePaymentStatus").mockImplementation(function(this: PaymentRepository, ...args) { const result = original.apply(this, args); finish(); return result; });
        removers.push(() => spy.mockRestore());
      }
    } else if (targetStage === "after order") {
      const original = OrderRepo.prototype.updateOrderStatus;
      const spy = vi.spyOn(OrderRepo.prototype, "updateOrderStatus").mockImplementation(function(this: OrderRepository, ...args) { const result = original.apply(this, args); finish(); return result; });
      removers.push(() => spy.mockRestore());
    } else if (targetStage === "after cart") {
      const original = CartRepo.prototype.clearCart;
      const spy = vi.spyOn(CartRepo.prototype, "clearCart").mockImplementation(function(this: CartRepository, id) { original.call(this, id); finish(); });
      removers.push(() => spy.mockRestore());
    }
  }
  return { observed: () => observed, active: () => active, remove: () => { removers.forEach(remove => remove()); database.exec("DROP TRIGGER IF EXISTS g03_fault"); } };
}

function assertIntermediate(operation: Operation, stage: Fault, observed: Snapshot, before: Snapshot): void {
  const wrotePayment = stage !== "payment SQL";
  const wroteOrder = ["after order", "cart SQL", "after cart", "result construction", "commit"].includes(stage);
  if (!wrotePayment) expect(observed.payment_records).toEqual(before.payment_records);
  else if (operation === "initialize") expect(observed.payment_records).toHaveLength(before.payment_records.length + 1);
  else expect(observed.payment_records.find(row => row.id === "payment")).toMatchObject({ status: operation === "success" ? "paid" : "failed", gateway_response: messages[operation] });
  if (!wroteOrder) expect(observed.orders).toEqual(before.orders);
  else expect(observed.orders.find(row => row.id === "order")).toMatchObject({ payment_status: operation === "initialize" ? "payment_pending" : operation === "success" ? "paid" : "failed" });
  const cleared = operation === "success" && ["after cart", "result construction", "commit"].includes(stage);
  expect(observed.cart_items).toEqual(cleared ? before.cart_items.filter(row => row.cart_id !== "cart") : before.cart_items);
  assertUnrelated(Object.fromEntries(Object.entries(before).filter(([table]) => !table.startsWith("g03_"))), observed);
}

beforeEach(async () => {
  vi.resetModules();
  seedImport.mockClear();
  dataExisted = existsSync("data");
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-10-25T12:00:00.000Z"));
  vi.stubGlobal("fetch", vi.fn(() => { throw new Error("Provider access forbidden"); }));
  database = new Database(":memory:");
  database.pragma("foreign_keys = ON");
  initSchema(database);
  seed();
  vi.doMock("../db/client", () => ({ db: database }));
  vi.doMock("../db/seed", seedImport);
  const { MockPaystackProvider: Provider } = await import("./paystack.service");
  ({ PaymentRepository: PaymentRepo } = await import("../db/repositories/payment.repository"));
  ({ OrderRepository: OrderRepo } = await import("../db/repositories/order.repository"));
  ({ CartRepository: CartRepo } = await import("../db/repositories/cart.repository"));
  expect((await import("../db/client")).db).toBe(database);
  expect(database.name).toBe(":memory:");
  provider = new Provider();
  referenceSequence = 0;
  vi.spyOn(provider, "generateReference").mockImplementation(() => `PAY-DB-1792929600-${String(++referenceSequence).padStart(8, "0")}`);
});

afterEach(() => {
  expect(seedImport).not.toHaveBeenCalled();
  expect(fetch).not.toHaveBeenCalled();
  expect(existsSync("data")).toBe(dataExisted);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  database.close();
  vi.doUnmock("../db/client");
  vi.doUnmock("../db/seed");
  vi.resetModules();
});

describe.each(operations)("local payment operation: %s", operation => {
  const stages: Fault[] = ["payment SQL", "after payment", "payment hydration", "order SQL", "after order", ...(operation === "success" ? ["cart SQL", "after cart"] as Fault[] : []), ...(operation !== "initialize" ? ["result construction"] as Fault[] : []), "commit"];
  it.each(stages)("restores every durable column at %s and allows clean retry", async stage => {
    prepare(operation);
    const fault = installFault(operation, stage);
    const before = snapshot();
    await expect(execute(operation)).rejects.toThrow(stage === "commit" ? "FOREIGN KEY constraint failed" : `g03:${stage}`);
    expect(fault.observed(), "selected fault must execute after real SQL").toBeDefined();
    assertIntermediate(operation, stage, fault.observed()!, before);
    if (stage === "commit") expect(fault.observed()!.g03_deferred).toEqual([{ parent_id: 999 }]);
    expect(snapshot()).toEqual(before);
    expect(database.inTransaction).toBe(false);
    expect(database.pragma("foreign_key_check")).toEqual([]);
    expect(fault.active(), "all operation work must share the owned connection's transaction").toBe(true);
    fault.remove();
    await assertSuccess(operation, snapshot());
  });

  it("commits compatible DTOs and preserves every unrelated row", async () => {
    prepare(operation);
    await assertSuccess(operation, snapshot());
  });

  it("performs repository lookups inside the same exported transaction", async () => {
    prepare(operation);
    const observed: boolean[] = [];
    const findOrder = OrderRepo.prototype.findOrderById;
    vi.spyOn(OrderRepo.prototype, "findOrderById").mockImplementation(function(this: OrderRepository, id) {
      observed.push(database.inTransaction);
      return findOrder.call(this, id);
    });
    const findPayment = PaymentRepo.prototype.findByReference;
    vi.spyOn(PaymentRepo.prototype, "findByReference").mockImplementation(function(this: PaymentRepository, reference) {
      observed.push(database.inTransaction);
      return findPayment.call(this, reference);
    });
    await assertSuccess(operation, snapshot());
    expect(observed).toHaveLength(operation === "initialize" ? 2 : 3);
    expect(observed).toEqual(observed.map(() => true));
  });

  it("rolls back with the caller transaction after successful local work", async () => {
    prepare(operation);
    const before = snapshot();
    let pending: ReturnType<typeof execute> | undefined;
    expect(() => database.transaction(() => {
      pending = execute(operation);
      void pending.catch(() => undefined);
      expect(snapshot()).not.toEqual(before);
      expect(database.inTransaction).toBe(true);
      throw new Error("caller rollback");
    })()).toThrow("caller rollback");
    await expect(pending).resolves.toHaveProperty("reference");
    expect(snapshot()).toEqual(before);
    expect(database.inTransaction).toBe(false);
    await assertSuccess(operation, before);
  });

  it("uses a savepoint to preserve earlier caller work after a local failure", async () => {
    prepare(operation);
    let pending: ReturnType<typeof execute> | undefined;
    const fault = installFault(operation, "after order");
    database.transaction(() => {
      database.exec("UPDATE customers SET first_name = 'Caller write' WHERE id = 'buyer'");
      const beforeOperation = snapshot();
      pending = execute(operation);
      void pending.catch(() => undefined);
      expect(snapshot()).toEqual(beforeOperation);
      expect(database.inTransaction).toBe(true);
    })();
    await expect(pending).rejects.toThrow("g03:after order");
    expect(snapshot().customers.find(row => row.id === "buyer")!.first_name).toBe("Caller write");
    expect(database.inTransaction).toBe(false);
    fault.remove();
    await assertSuccess(operation, snapshot());
  });
});

it.each([
  { field: "orderId", value: "missing", error: "not found" },
  ...[0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1].map(value => ({ field: "amountInKobo", value, error: "positive integer" })),
  { field: "amountInKobo", value: 450001, error: "does not match" },
  { field: "email", value: "other@example.test", error: "does not match" },
])("rejects $field=$value without any durable mutation", async ({ field, value, error }) => {
  const before = snapshot();
  await expect(provider.initializeTransaction({ ...params(), [field]: value })).rejects.toThrow(error);
  expect(snapshot()).toEqual(before);
  expect(database.inTransaction).toBe(false);
});

it("rejects already-paid initialization without mutation", async () => {
  database.exec("UPDATE orders SET payment_status = 'paid' WHERE id = 'order'");
  const before = snapshot();
  await expect(provider.initializeTransaction(params())).rejects.toThrow("already been paid");
  expect(snapshot()).toEqual(before);
});

it.each(["missing payment", "missing order"])("rejects %s without mutation", async missing => {
  prepare("success");
  let missingRead = false;
  if (missing === "missing order") {
    const original = OrderRepo.prototype.findOrderById;
    vi.spyOn(OrderRepo.prototype, "findOrderById").mockImplementation(function(this: OrderRepository, id) {
      if (id === "order") { missingRead = true; expect(database.inTransaction).toBe(true); return null; }
      return original.call(this, id);
    });
  }
  const before = snapshot();
  await expect(provider.simulateCallback({ reference: missing === "missing payment" ? "missing" : "TARGET-REFERENCE", scenario: "success" })).rejects.toThrow("not found");
  if (missing === "missing order") expect(missingRead).toBe(true);
  expect(snapshot()).toEqual(before);
  expect(database.inTransaction).toBe(false);
});

it("rejects an attempted order deletion in the callback transaction", async () => {
  prepare("success");
  const original = OrderRepo.prototype.findOrderById;
  const read = vi.spyOn(OrderRepo.prototype, "findOrderById").mockImplementation(function(this: OrderRepository, id) {
    if (id === "order") {
      expect(database.inTransaction).toBe(true);
      database.prepare("DELETE FROM orders WHERE id = ?").run(id);
    }
    return original.call(this, id);
  });
  const before = snapshot();
  await expect(provider.simulateCallback({ reference: "TARGET-REFERENCE", scenario: "success" })).rejects.toThrow("ORDER_PRESERVATION_REQUIRED");
  expect(read).toHaveBeenCalledWith("order");
  expect(snapshot()).toEqual(before);
  expect(database.inTransaction).toBe(false);
});

it("commits success for an order with no cart", async () => {
  prepare("success");
  database.exec("UPDATE orders SET cart_id = NULL WHERE id = 'order'");
  const before = snapshot();
  const result = await provider.simulateCallback({ reference: "TARGET-REFERENCE", scenario: "success" });
  expect(result).toMatchObject({ status: "paid", orderId: "order", amountInKobo: 450000 });
  expect(snapshot().cart_items).toEqual(before.cart_items);
  expect(snapshot().orders.find(row => row.id === "order")).toMatchObject({ payment_status: "paid", status: "processing", cart_id: null });
  assertUnrelated(before, snapshot());
});

it("preserves the first decline, new attempt and subsequent success", async () => {
  const first = await provider.initializeTransaction(params());
  await expect(provider.simulateCallback({ reference: first.reference, scenario: "failed_declined" })).resolves.toMatchObject({ status: "failed", gatewayResponse: "Declined by issuing bank" });
  const failed = snapshot();
  expect(failed.cart_items.filter(row => row.cart_id === "cart")).toHaveLength(1);
  const second = await provider.initializeTransaction(params());
  expect(second.reference).not.toBe(first.reference);
  const failedPayment = failed.payment_records.find(row => row.reference === first.reference);
  const beforeSuccess = snapshot();
  await expect(provider.simulateCallback({ reference: second.reference, scenario: "success" })).resolves.toMatchObject({ status: "paid", amountInKobo: 450000 });
  const after = snapshot();
  expect(after.payment_records.find(row => row.reference === first.reference)).toEqual(failedPayment);
  expect(after.payment_records.find(row => row.reference === second.reference)).toMatchObject({ status: "paid", order_id: "order" });
  expect(after.cart_items.filter(row => row.cart_id === "cart")).toEqual([]);
  expect(after.orders.find(row => row.id === "order")).toMatchObject({ payment_reference: second.reference, payment_status: "paid" });
  assertUnrelated(beforeSuccess, after);
});

it.each(operations)("rejects a false order mutation for %s and restores earlier writes", async operation => {
  prepare(operation);
  // SQLite IGNORE makes the real repository return false after actual payment SQL.
  database.exec("CREATE TRIGGER g03_ignore BEFORE UPDATE ON orders WHEN OLD.id = 'order' BEGIN SELECT RAISE(IGNORE); END;");
  const before = snapshot();
  await expect(execute(operation)).rejects.toThrow();
  expect(snapshot()).toEqual(before);
  expect(database.inTransaction).toBe(false);
  database.exec("DROP TRIGGER g03_ignore");
  await assertSuccess(operation, before);
});

it.each(operations)("rejects a null payment mutation result for %s after real writes", async operation => {
  prepare(operation);
  const original = PaymentRepo.prototype.findByReference;
  vi.spyOn(PaymentRepo.prototype, "findByReference").mockImplementation(function(this: PaymentRepository, reference) {
    const result = original.call(this, reference);
    if (operation === "initialize" || result?.status !== "pending") return null;
    return result;
  });
  const before = snapshot();
  await expect(execute(operation)).rejects.toThrow();
  expect(snapshot()).toEqual(before);
  expect(database.inTransaction).toBe(false);
  vi.restoreAllMocks();
  vi.spyOn(provider, "generateReference").mockImplementation(() => `RETRY-${++referenceSequence}`);
  await assertSuccess(operation, before);
});

it.each(operations)("rejects an ignored payment SQL mutation for %s", async operation => {
  prepare(operation);
  database.exec(`CREATE TRIGGER g03_ignore BEFORE ${operation === "initialize" ? "INSERT" : "UPDATE"} ON payment_records
    WHEN NEW.order_id = 'order' BEGIN SELECT RAISE(IGNORE); END;`);
  const before = snapshot();
  await expect(execute(operation)).rejects.toThrow();
  expect(snapshot()).toEqual(before);
  expect(database.inTransaction).toBe(false);
  database.exec("DROP TRIGGER g03_ignore");
  await assertSuccess(operation, before);
});

it("rejects an ignored cart deletion and restores the paid payment and order writes", async () => {
  prepare("success");
  database.exec("CREATE TRIGGER g03_ignore BEFORE DELETE ON cart_items WHEN OLD.cart_id = 'cart' BEGIN SELECT RAISE(IGNORE); END;");
  const before = snapshot();
  await expect(execute("success")).rejects.toThrow("Order cart could not be cleared.");
  expect(snapshot()).toEqual(before);
  expect(database.inTransaction).toBe(false);
  database.exec("DROP TRIGGER g03_ignore");
  await assertSuccess("success", before);
});
