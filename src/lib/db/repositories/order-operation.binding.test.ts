import Database from "better-sqlite3";
import { existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { initSchema } from "../schema";
import type { ClaimInput } from "./commerce-operation.repository";
import type { OrderService } from "../../services/order.service";

type Operations = ReturnType<
  typeof import("./commerce-operation.repository").createCommerceOperationRepository
>;
type ConflictClass = typeof import("./commerce-operation.repository").OperationConflict;
type Row = Record<string, unknown>;
type Snapshot = Record<string, Row[]>;
type Stage = "claim" | "customer" | "address" | "order" | "first-item" | "last-item" | "completion" | "commit";
const stages: Stage[] = ["claim", "customer", "address", "order", "first-item", "last-item", "completion", "commit"];

const input: ClaimInput = {
  storeId: "synthetic-store",
  actorId: "synthetic-actor",
  intentKey: "synthetic-intent",
  payloadVersion: 1,
  payloadDigest: "a".repeat(64),
};
const params = {
  cartId: "cart",
  customer: { email: "buyer@example.test", firstName: "Synthetic" },
  shippingAddress: { address: "Synthetic address", city: "Synthetic city", state: "Lagos" },
};
const seedImport = vi.fn(() => { throw new Error("Real seed module must never be evaluated"); });
let database: Database.Database;
let service: OrderService;
let operations: Operations;
let OperationConflict: ConflictClass;
let clientFactoryCalls: number;

function seed(): void {
  database.exec(
    "INSERT INTO categories (id, slug, name) VALUES ('category', 'fixture', 'Fixture');" +
    "INSERT INTO products (id, slug, public_name, public_description, category_id, retail_price) " +
    "VALUES ('product', 'fixture', 'Synthetic item', 'Synthetic description', 'category', 1000);" +
    "INSERT INTO product_variants (id, product_id, name, sku, price) VALUES " +
    "('variant-1', 'product', 'First', 'FIXTURE-1', 1200), " +
    "('variant-2', 'product', 'Second', 'FIXTURE-2', 2000);" +
    "INSERT INTO carts (id) VALUES ('cart');" +
    "INSERT INTO cart_items (id, cart_id, product_id, variant_id, quantity, created_at) VALUES " +
    "('item-1', 'cart', 'product', 'variant-1', 2, '2000-01-01'), " +
    "('item-2', 'cart', 'product', 'variant-2', 1, '2000-01-02');"
  );
}

function snapshot(): Snapshot {
  const tables = database.prepare(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
  ).all() as { name: string }[];
  return Object.fromEntries(tables.map(({ name }) => {
    const rows = database.prepare('SELECT * FROM "' + name + '"').all() as Row[];
    return [name, rows.sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)))];
  }));
}

// Test-only caller: real claim, real B09 service and real completion share one
// outer connection/transaction. A completed replay reads the bound order; no
// fake order/repository implementation or customer authorization is implied.
function submit(claim: ClaimInput): { orderId: string; token?: string } {
  return database.transaction(() => {
    const result = operations.claim(claim);
    expect(database.inTransaction).toBe(true);
    if (!result.created) {
      if (result.operation.state !== "completed" || !result.operation.result_id) {
        throw new Error("Synthetic operation needs reconciliation");
      }
      const order = service.getOrderById(result.operation.result_id);
      if (!order) throw new Error("Synthetic bound order missing");
      return { orderId: order.id };
    }
    const order = service.createOrder(params);
    expect(database.inTransaction).toBe(true);
    operations.complete(claim, result.operation.id, result.operation.revision, order.id);
    return { orderId: order.id, token: order.accessToken };
  }).immediate();
}

async function rebind(handle: Database.Database): Promise<void> {
  vi.resetModules();
  database = handle;
  vi.doMock("../client", () => ({ db: handle }));
  vi.doMock("../seed", seedImport);
  const serviceModule = await import("../../services/order.service");
  const operationModule = await import("./commerce-operation.repository");
  expect((await import("../client")).db).toBe(handle);
  service = new serviceModule.OrderService();
  operations = operationModule.createCommerceOperationRepository(handle);
  OperationConflict = operationModule.OperationConflict;
}

async function ownedFileFixture(): Promise<string> {
  database.close();
  const directory = mkdtempSync(join(tmpdir(), "dopeboy-binding-synthetic-"));
  const path = join(directory, "binding.db");
  console.info(`Retained owned synthetic binding fixture: ${path}`);
  const handle = new Database(path, { timeout: 25 });
  handle.pragma("foreign_keys = ON");
  initSchema(handle);
  await rebind(handle);
  seed();
  return path;
}

beforeEach(async () => {
  vi.resetModules();
  seedImport.mockClear();
  clientFactoryCalls = 0;
  // Fail closed if an execution checkout already contains a data directory.
  expect(existsSync("data")).toBe(false);
  database = new Database(":memory:");
  database.pragma("foreign_keys = ON");
  initSchema(database);
  seed();
  vi.doMock("../client", () => {
    clientFactoryCalls += 1;
    return { db: database };
  });
  vi.doMock("../seed", seedImport);
  const serviceModule = await import("../../services/order.service");
  const operationModule = await import("./commerce-operation.repository");
  expect((await import("../client")).db).toBe(database);
  expect(database.name).toBe(":memory:");
  expect(database.pragma("foreign_keys", { simple: true })).toBe(1);
  expect(clientFactoryCalls).toBe(1);
  service = new serviceModule.OrderService();
  operations = operationModule.createCommerceOperationRepository(database);
  OperationConflict = operationModule.OperationConflict;
});

afterEach(() => {
  try {
    expect(seedImport).not.toHaveBeenCalled();
    expect(existsSync("data")).toBe(false);
  } finally {
    vi.restoreAllMocks();
    if (database?.open) database.close();
    vi.doUnmock("../client");
    vi.doUnmock("../seed");
    vi.resetModules();
  }
});

describe("synthetic B09 and Stage A transaction composition", () => {
  it("recovers the same committed binding after closing and reopening an owned file", async () => {
    const path = await ownedFileFixture();
    const first = submit(input);
    const committed = snapshot();
    expect(committed.orders).toHaveLength(1);
    expect(committed.commerce_operations).toHaveLength(1);
    database.close();
    const reopened = new Database(path, { fileMustExist: true, timeout: 25 });
    reopened.pragma("foreign_keys = ON");
    await rebind(reopened);
    expect(operations.find(input)).toMatchObject({ state: "completed", result_id: first.orderId });
    expect(submit(input)).toEqual({ orderId: first.orderId });
    expect(snapshot()).toEqual(committed);
    expect(database.pragma("foreign_key_check")).toEqual([]);
    expect(database.pragma("integrity_check", { simple: true })).toBe("ok");
  });

  it("retries the same intent after a real second-connection writer conflict", async () => {
    const path = await ownedFileFixture();
    const firstHandle = database;
    const secondHandle = new Database(path, { fileMustExist: true, timeout: 25 });
    secondHandle.pragma("foreign_keys = ON");
    try {
      firstHandle.exec("BEGIN IMMEDIATE");
      expect(firstHandle.inTransaction).toBe(true);
      const first = submit(input);
      expect(firstHandle.inTransaction).toBe(true);
      await rebind(secondHandle);
      expect(() => submit(input)).toThrow(expect.objectContaining({ code: "SQLITE_BUSY" }));
      expect(secondHandle.inTransaction).toBe(false);
      expect(operations.find(input)).toBeUndefined();
      await rebind(firstHandle);
      expect(firstHandle.inTransaction).toBe(true);
      firstHandle.exec("COMMIT");
      expect(firstHandle.inTransaction).toBe(false);
      const committed = snapshot();
      expect(committed.orders).toHaveLength(1);
      expect(committed.commerce_operations).toHaveLength(1);
      await rebind(secondHandle);
      expect(submit(input)).toEqual({ orderId: first.orderId });
      expect(snapshot()).toEqual(committed);
      expect(database.pragma("foreign_key_check")).toEqual([]);
      expect(database.pragma("integrity_check", { simple: true })).toBe("ok");
    } finally {
      if (firstHandle.inTransaction) firstHandle.exec("ROLLBACK");
      if (firstHandle.open) firstHandle.close();
      if (secondHandle.open) secondHandle.close();
    }
  });

  it("re-reads one bound order after simulated response loss and permits a distinct intent", () => {
    const first = submit(input);
    expect(first.token).toMatch(/^[a-f0-9]{64}$/);
    const committed = snapshot();
    expect(committed.orders).toHaveLength(1);
    expect(committed.order_items).toHaveLength(2);
    expect(committed.commerce_operations).toHaveLength(1);
    expect(operations.find(input)).toMatchObject({ state: "completed", result_id: first.orderId });
    expect(JSON.stringify(committed.commerce_operations)).not.toContain(first.token!);
    expect(JSON.stringify(committed.commerce_operations)).not.toContain(params.customer.email);

    // Ignore the initial result as if the response was lost; replay uses the
    // persisted operation, not the transient token or a new order write.
    expect(submit(input)).toEqual({ orderId: first.orderId });
    expect(snapshot()).toEqual(committed);
    expect(service.getOrderById(first.orderId)).toMatchObject({ id: first.orderId, subtotal: 4400, total: 6900 });

    const other = submit({ ...input, intentKey: "synthetic-second-intent" });
    expect(other.orderId).not.toBe(first.orderId);
    expect(snapshot().orders).toHaveLength(2);
    expect(snapshot().commerce_operations).toHaveLength(2);
  });

  it("rejects changed digest and version without changing the committed state", () => {
    submit(input);
    const committed = snapshot();
    for (const change of [{ payloadDigest: "b".repeat(64) }, { payloadVersion: 2 }]) {
      expect(() => submit({ ...input, ...change })).toThrow(OperationConflict);
      expect(snapshot()).toEqual(committed);
      expect(database.inTransaction).toBe(false);
    }
  });

  it.each(stages)(
    "rolls back all rows at the real %s fault and permits retry",
    (stage) => {
      let reached = false;
      let insideTransaction = false;
      let observedItems = -1;
      database.function("r2_observe", (count: number) => {
        reached = true;
        insideTransaction = database.inTransaction;
        observedItems = count;
        return 0;
      });
      if (stage === "commit") {
        database.exec(
          "CREATE TABLE r2_parent (id INTEGER PRIMARY KEY);" +
          "CREATE TABLE r2_deferred (parent_id INTEGER REFERENCES r2_parent(id) DEFERRABLE INITIALLY DEFERRED);" +
          "CREATE TRIGGER r2_fault AFTER UPDATE ON commerce_operations WHEN NEW.state = 'completed' " +
          "BEGIN SELECT r2_observe((SELECT COUNT(*) FROM order_items)); INSERT INTO r2_deferred VALUES (999); END;"
        );
      } else {
        const target: Record<Exclude<Stage, "commit">, string> = {
          claim: "INSERT ON commerce_operations",
          customer: "INSERT ON customers",
          address: "INSERT ON customer_addresses",
          order: "INSERT ON orders",
          "first-item": "INSERT ON order_items",
          "last-item": "INSERT ON order_items",
          completion: "UPDATE ON commerce_operations",
        };
        const condition = stage === "last-item" ? " WHEN NEW.variant_id = 'variant-2'" : "";
        database.exec(
          "CREATE TRIGGER r2_fault BEFORE " + target[stage] + condition +
          " BEGIN SELECT r2_observe((SELECT COUNT(*) FROM order_items)); SELECT RAISE(ABORT, 'r2-fault'); END;"
        );
      }
      const before = snapshot();
      expect(() => submit(input)).toThrow(stage === "commit" ? "FOREIGN KEY constraint failed" : "r2-fault");
      expect(reached).toBe(true);
      expect(insideTransaction).toBe(true);
      if (stage === "first-item") expect(observedItems).toBe(0);
      if (stage === "last-item") expect(observedItems).toBe(1);
      if (stage === "completion" || stage === "commit") expect(observedItems).toBe(2);
      expect(snapshot()).toEqual(before);
      expect(database.pragma("foreign_key_check")).toEqual([]);
      expect(database.inTransaction).toBe(false);

      database.exec("DROP TRIGGER r2_fault");
      const retried = submit(input);
      expect(operations.find(input)).toMatchObject({ state: "completed", result_id: retried.orderId });
      expect(snapshot().orders).toHaveLength(1);
      expect(snapshot().order_items).toHaveLength(2);
      expect(snapshot().commerce_operations).toHaveLength(1);
    }
  );
});
