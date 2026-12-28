import { randomUUID } from "node:crypto";
import type Database from "better-sqlite3";
import type { ConfirmedOrderAdapters } from "@/lib/services/commerce-request.service";

type OrderStorage = Pick<ConfirmedOrderAdapters, "findBinding" | "persistConfirmed">;
type Binding = NonNullable<ReturnType<OrderStorage["findBinding"]>>;

function toNaira(amountMinor: number) {
  if (!Number.isSafeInteger(amountMinor) || amountMinor < 0 || amountMinor % 100 !== 0) {
    throw new Error("Protected order amount cannot be represented");
  }
  return amountMinor / 100;
}

// This writer is only composed with the admitted protected schema and evidence
// adapters. It neither creates that schema nor decrypts customer information.
export const protectedOrderStorage: OrderStorage = {
  findBinding(tx, storeId, principalId, requestId) {
    const binding = tx.prepare(`
      SELECT b.order_id AS orderId, b.store_id AS storeId, b.principal_id AS principalId,
             b.request_id AS requestId, b.request_revision AS requestRevision
      FROM commerce_order_bindings b JOIN orders o ON o.id = b.order_id
      WHERE b.store_id = ? AND b.principal_id = ? AND b.request_id = ?
        AND o.projection_kind = 'commerce_protected'
    `).get(storeId, principalId, requestId) as Binding | undefined;
    return binding ?? null;
  },

  persistConfirmed(tx, evidence, grant, operationId) {
    assertWriteBoundary(tx);
    const { command, storeId } = evidence;
    const orderId = `ord-${randomUUID()}`;
    // A disjoint number format avoids collisions with the legacy counter.
    const orderNumber = `CP-${orderId.slice(4)}`;
    tx.prepare(`
      INSERT INTO orders (
        id, order_number, customer_id, subtotal, total, currency, projection_kind,
        commerce_store_id, commerce_snapshot_id, commerce_snapshot_revision, commerce_snapshot_kind
      ) VALUES (?, ?, ?, ?, ?, ?, 'commerce_protected', ?, ?, ?, 'commitment')
    `).run(orderId, orderNumber, command.principalId, toNaira(evidence.subtotalMinor),
      toNaira(evidence.totalMinor), evidence.currency, storeId, command.snapshotId, command.snapshotRevision);
    const insertLine = tx.prepare(`
      INSERT INTO order_items (id, order_id, product_id, variant_id, product_name, variant_sku, quantity, unit_price, total_price)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const line of evidence.lines) {
      insertLine.run(randomUUID(), orderId, line.productId, line.variantId, line.productName, line.variantSku,
        line.quantity, toNaira(line.unitMinor), toNaira(line.unitMinor * line.quantity));
    }

    // The immutable binding carries the redacted confirmation evidence. No
    // plaintext contact, delivery address, or legacy access token is accepted.
    tx.prepare(`
      INSERT INTO commerce_order_bindings (
        store_id, principal_id, request_id, request_revision, order_id, operation_id,
        quote_id, quote_revision, acceptance_id, approval_id, terms_revision_id,
        operator_subject, grant_id, grant_revision, grant_epoch
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(storeId, command.principalId, command.requestId, command.requestRevision, orderId, operationId,
      command.quoteId, command.quoteRevision, command.acceptanceId, command.approvalId,
      command.termsRevisionId, evidence.approvalSubject, grant.id, grant.revision, grant.epoch);
    return { orderId, storeId, principalId: command.principalId, requestId: command.requestId,
      requestRevision: command.requestRevision };
  },
};

function assertWriteBoundary(tx: Database.Database) {
  if (!tx.inTransaction || tx.pragma("foreign_keys", { simple: true }) !== 1) {
    throw new Error("Protected order requires an active transaction with foreign keys enabled");
  }
}
