import Database from "better-sqlite3";
import { afterEach, expect, it, vi } from "vitest";
import { initSchema, INIT_SCHEMA_SQL } from "@/lib/db/schema";
import { OrderRepository } from "@/lib/db/repositories/order.repository";
import { CommerceAuthorityDenied, type HumanOperatorSession } from "@/lib/security/commerce-authority";
import { createCommercialOrderConfirmation, createProtectedCommercialOrderConfirmation, type ConfirmOrder, type ConfirmedOrderAdapters } from "./commerce-request.service";

const fixture = vi.hoisted(() => ({ db: undefined as Database.Database | undefined }));
vi.mock("@/lib/db/client", () => ({ get db() { return fixture.db; } }));

const request = new Request("https://example.test/internal", { headers: { "x-role": "operator" } });
const command: ConfirmOrder = {
  principalId: "customer-1", requestId: "request-1", requestRevision: 1, quoteId: "quote-1", quoteRevision: 1,
  acceptanceId: "acceptance-1", approvalId: "approval-1", termsRevisionId: "terms-1", snapshotId: "snapshot-1", snapshotRevision: 1,
};
let db: Database.Database;
afterEach(() => db?.close());

function setup(protectedStorage = false) {
  db = fixture.db = new Database(":memory:");
  db.pragma("foreign_keys = ON");
  if (protectedStorage) initProtectedFixture();
  initSchema(db);
  db.exec(`CREATE TABLE fixture_bindings (
    orderId TEXT PRIMARY KEY, storeId TEXT NOT NULL, principalId TEXT NOT NULL,
    requestId TEXT NOT NULL, requestRevision INTEGER NOT NULL, UNIQUE (storeId, principalId, requestId)
  )`);
  const actor: HumanOperatorSession = {
    type: "human", storeId: "altri", issuer: "https://issuer.example.test", audience: "commerce", subjectId: "operator-1",
    sessionId: "session-1", membershipRevision: 1, authenticationRevision: 1, authenticatedAtMs: 10, expiresAtMs: 1000,
  };
  const state = { actor: actor as HumanOperatorSession | null, clock: 100, epoch: 1, allowed: true, expireEvidence: 200 };
  const adapters: ConfirmedOrderAdapters = {
    currentGrant: (tx) => {
      expect(tx).toBe(db);
      expect(tx.inTransaction).toBe(true);
      return state.allowed ? { id: "grant-1", revision: 1, epoch: state.epoch, validFromMs: 10, validUntilMs: 900 } : null;
    },
    readAcceptedEvidence: (_tx, storeId, selected) => ({
      command: selected, storeId, validUntilMs: state.expireEvidence, approvalSubject: "operator-1", approvalGrantId: "grant-1",
      approvalGrantRevision: 1, approvalEpoch: 1, currency: "NGN", subtotalMinor: 100000, deliveryMinor: 20000, totalMinor: 120000,
      lines: [{ productId: "product-1", variantId: "variant-1", productName: "Fixture product",
        variantSku: "SKU-1", quantity: 2, unitMinor: 50000 }],
    }),
    findBinding: (tx, store, principal, id) => tx.prepare("SELECT * FROM fixture_bindings WHERE storeId = ? AND principalId = ? AND requestId = ?")
      .get(store, principal, id) as ReturnType<ConfirmedOrderAdapters["findBinding"]> ?? null,
    persistConfirmed: (tx, evidence) => {
      const { requestId, requestRevision, principalId } = evidence.command;
      const order = { orderId: "order-1", storeId: evidence.storeId, principalId, requestId, requestRevision };
      tx.prepare("INSERT INTO fixture_bindings VALUES (@orderId, @storeId, @principalId, @requestId, @requestRevision)").run(order);
      return order;
    },
  };
  const createConfirmation = protectedStorage ? createProtectedCommercialOrderConfirmation : createCommercialOrderConfirmation;
  const run = createConfirmation(db, {
    issuer: actor.issuer, audience: actor.audience, storeId: actor.storeId, now: () => state.clock,
    verifySession: async () => state.actor,
  }, adapters);
  const rows = () => [db.prepare("SELECT * FROM commerce_operations").all(), db.prepare("SELECT * FROM fixture_bindings").all()];
  return { state, run, rows, adapters, actor };
}

function initProtectedFixture() {
  // This represents the proposed schema on a fresh disposable database only.
  // It does not exercise a migration of existing orders.
  db.exec(`
    CREATE TABLE protected_snapshots (
      store_id TEXT NOT NULL, principal_id TEXT NOT NULL, id TEXT NOT NULL,
      revision INTEGER NOT NULL, kind TEXT NOT NULL,
      PRIMARY KEY (store_id, principal_id, id, revision, kind)
    );
    INSERT INTO protected_snapshots VALUES ('altri', 'customer-1', 'snapshot-1', 1, 'commitment');
  `);
  db.exec(INIT_SCHEMA_SQL
    .replace("customer_email TEXT NOT NULL", "customer_email TEXT")
    .replace("shipping_address_json TEXT NOT NULL", "shipping_address_json TEXT")
    .replace(/(CREATE TABLE IF NOT EXISTS orders \([\s\S]*?)(\n\);)/, `$1,
      projection_kind TEXT NOT NULL DEFAULT 'legacy_plaintext',
      commerce_store_id TEXT, commerce_snapshot_id TEXT, commerce_snapshot_revision INTEGER, commerce_snapshot_kind TEXT,
      CHECK (
        (projection_kind = 'legacy_plaintext' AND customer_email IS NOT NULL AND shipping_address_json IS NOT NULL
         AND commerce_store_id IS NULL AND commerce_snapshot_id IS NULL AND commerce_snapshot_revision IS NULL AND commerce_snapshot_kind IS NULL)
        OR
        (projection_kind = 'commerce_protected' AND customer_email IS NULL AND shipping_address_json IS NULL
         AND customer_first_name IS NULL AND customer_last_name IS NULL AND customer_phone IS NULL
         AND order_access_token_hash IS NULL AND payment_reference IS NULL AND cart_id IS NULL
         AND commerce_store_id IS NOT NULL AND commerce_snapshot_id IS NOT NULL AND commerce_snapshot_revision IS NOT NULL
         AND commerce_snapshot_kind IS 'commitment')
      ),
      FOREIGN KEY (commerce_store_id, customer_id, commerce_snapshot_id, commerce_snapshot_revision, commerce_snapshot_kind)
        REFERENCES protected_snapshots (store_id, principal_id, id, revision, kind)$2`));
  db.exec(`
    CREATE TABLE commerce_order_bindings (
      store_id TEXT NOT NULL, principal_id TEXT NOT NULL, request_id TEXT NOT NULL, request_revision INTEGER NOT NULL,
      order_id TEXT NOT NULL UNIQUE REFERENCES orders(id), operation_id TEXT NOT NULL UNIQUE REFERENCES commerce_operations(id),
      quote_id TEXT NOT NULL, quote_revision INTEGER NOT NULL, acceptance_id TEXT NOT NULL, approval_id TEXT NOT NULL,
      terms_revision_id TEXT NOT NULL, operator_subject TEXT NOT NULL, grant_id TEXT NOT NULL,
      grant_revision INTEGER NOT NULL, grant_epoch INTEGER NOT NULL, PRIMARY KEY (store_id, principal_id, request_id)
    );
  `);
}

it("writes protected orders and lines without personal fields and keeps them out of the legacy repository", async () => {
  const { run } = setup(true);
  db.exec(`INSERT INTO orders (id, order_number, customer_id, customer_email, shipping_address_json, subtotal, total)
    VALUES ('legacy-1', 'legacy-1', 'legacy-customer', 'fixture@example.test', '{}', 10, 10)`);
  const { orderId } = await run(request, command);
  const row = db.prepare("SELECT * FROM orders WHERE id = ?").get(orderId) as { order_number: string };
  expect(row).toMatchObject({
    projection_kind: "commerce_protected", customer_id: "customer-1", commerce_snapshot_id: "snapshot-1",
    commerce_snapshot_revision: 1, customer_email: null, shipping_address_json: null, customer_first_name: null,
    customer_last_name: null, customer_phone: null, order_access_token_hash: null, subtotal: 1000, total: 1200,
  });
  expect(db.prepare("SELECT * FROM order_items WHERE order_id = ?").get(orderId)).toMatchObject({
    product_name: "Fixture product", variant_sku: "SKU-1", unit_price: 500, total_price: 1000, quantity: 2,
  });
  expect(db.prepare("SELECT * FROM commerce_order_bindings WHERE order_id = ?").get(orderId)).toMatchObject({
    request_id: "request-1", quote_id: "quote-1", acceptance_id: "acceptance-1", approval_id: "approval-1",
    operator_subject: "operator-1", grant_id: "grant-1",
  });
  const legacy = new OrderRepository();
  expect(legacy.findOrderById(orderId)).toBeNull();
  expect(legacy.findOrderByNumber(row.order_number)).toBeNull();
  expect(legacy.updateOrderStatus(orderId, "cancelled")).toBe(false);
  expect(legacy.findOrderById("legacy-1")?.customerEmail).toBe("fixture@example.test");
  expect(await run(request, command)).toEqual({ orderId });
  expect(db.prepare("SELECT count(*) AS count FROM orders").get()).toEqual({ count: 2 });
});

it("rolls back the protected order and lines if the binding write fails, and enforces snapshot ownership", async () => {
  const { run } = setup(true);
  db.exec("CREATE TRIGGER fixture_reject_binding BEFORE INSERT ON commerce_order_bindings BEGIN SELECT RAISE(ABORT, 'binding failure'); END");
  await expect(run(request, command)).rejects.toThrow("binding failure");
  db.exec("DROP TRIGGER fixture_reject_binding");
  await expect(run(request, { ...command, principalId: "other-customer" })).rejects.toThrow("FOREIGN KEY");
  for (const table of ["orders", "order_items", "commerce_order_bindings", "commerce_operations"]) {
    expect(db.prepare(`SELECT count(*) AS count FROM ${table}`).get()).toEqual({ count: 0 });
  }
  expect(await run(request, command)).toEqual({ orderId: expect.any(String) });
});

it("binds once and recovers the same order after quote expiry without reading a new quote", async () => {
  const { run, rows, state, adapters } = setup();
  expect(await run(request, command)).toEqual({ orderId: "order-1" });
  expect(rows()[0][0]).toMatchObject({ state: "completed", result_id: "order-1" });
  const before = rows();
  state.clock = 300;
  adapters.readAcceptedEvidence = () => { throw new Error("replay must not reprice"); };
  expect(await run(request, command)).toEqual({ orderId: "order-1" });
  expect(rows()).toEqual(before);
  await expect(run(request, { ...command, quoteRevision: 2 })).rejects.toThrow("Operation conflict");
  await expect(run(request, { ...command, requestRevision: 2 })).rejects.toThrow("Operation conflict");
  expect(rows()).toEqual(before);
});

it("denies an unverified, wrong-issuer, wrong-store, or expired human session", async () => {
  const { run, rows, state, actor } = setup();
  for (const session of [null, { ...actor, issuer: "https://other.example.test" }, { ...actor, storeId: "dopeboy" },
    { ...actor, audience: "other" }, { ...actor, expiresAtMs: state.clock }]) {
    state.actor = session;
    await expect(run(request, command)).rejects.toBeInstanceOf(CommerceAuthorityDenied);
  }
  expect(rows()).toEqual([[], []]);
});

it("rejects expired, wrong-revision or inconsistent accepted evidence without claiming an operation", async () => {
  const { run, rows, state, adapters } = setup();
  state.expireEvidence = state.clock;
  await expect(run(request, command)).rejects.toThrow("Operation conflict");
  state.expireEvidence = 200;
  const read = adapters.readAcceptedEvidence;
  adapters.readAcceptedEvidence = (...args) => ({ ...read(...args)!, command: { ...command, acceptanceId: "other" } });
  await expect(run(request, command)).rejects.toThrow("Operation conflict");
  adapters.readAcceptedEvidence = (...args) => ({ ...read(...args)!, deliveryMinor: 20001, totalMinor: 120001 });
  await expect(run(request, command)).rejects.toThrow("Operation conflict");
  expect(rows()).toEqual([[], []]);
});

it("rolls back both records if grant freshness changes after the write; denies revoked replay", async () => {
  const { run, rows, state, adapters } = setup();
  const persist = adapters.persistConfirmed;
  adapters.persistConfirmed = (...args) => { const result = persist(...args); state.epoch++; return result; };
  await expect(run(request, command)).rejects.toBeInstanceOf(CommerceAuthorityDenied);
  expect(rows()).toEqual([[], []]);
  state.epoch = 1;
  adapters.persistConfirmed = persist;
  await run(request, command);
  const before = rows();
  state.allowed = false;
  await expect(run(request, command)).rejects.toBeInstanceOf(CommerceAuthorityDenied);
  expect(rows()).toEqual(before);
});

it("rolls back the binding when operation completion fails and permits the same authorized retry", async () => {
  const { run, rows } = setup();
  db.exec("CREATE TRIGGER fixture_failure BEFORE UPDATE ON commerce_operations BEGIN SELECT RAISE(ABORT, 'completion failure'); END");
  await expect(run(request, command)).rejects.toThrow("completion failure");
  expect(rows()).toEqual([[], []]);
  db.exec("DROP TRIGGER fixture_failure");
  expect(await run(request, command)).toEqual({ orderId: "order-1" });
});
