import { createHash } from "node:crypto";
import type Database from "better-sqlite3";
import { createCommerceOperationRepository, OperationConflict } from "@/lib/db/repositories/commerce-operation.repository";
import { protectedOrderStorage } from "@/lib/db/repositories/commerce-protected-order.repository";
import {
  assertCurrentSession, CommerceAuthorityDenied, createOperatorAuthenticator, validAuthorityId,
  validRevision, type HumanOperatorSession,
} from "@/lib/security/commerce-authority";

export type ConfirmOrder = {
  principalId: string;
  requestId: string;
  requestRevision: number;
  quoteId: string;
  quoteRevision: number;
  acceptanceId: string;
  approvalId: string;
  termsRevisionId: string;
  snapshotId: string;
  snapshotRevision: number;
};

type Grant = {
  id: string;
  revision: number;
  epoch: number;
  validFromMs: number;
  validUntilMs: number;
};

type Evidence = {
  command: ConfirmOrder;
  storeId: string;
  validUntilMs: number;
  approvalSubject: string;
  approvalGrantId: string;
  approvalGrantRevision: number;
  approvalEpoch: number;
  currency: "NGN";
  subtotalMinor: number;
  deliveryMinor: number;
  totalMinor: number;
  lines: ReadonlyArray<Readonly<{
    productId: string; variantId: string; productName: string; variantSku: string; quantity: number; unitMinor: number;
  }>>;
};

type Binding = { orderId: string; storeId: string; principalId: string; requestId: string; requestRevision: number };

export type ConfirmedOrderAdapters = {
  // Implementations use only this connection and are synchronous. Authority
  // adapters deny revoked sessions and grants for the exact action/resource.
  currentGrant(tx: Database.Database, actor: Readonly<HumanOperatorSession>, command: Readonly<ConfirmOrder>, action: "materialize" | "readback"): Grant | null;
  // Resolves current source/quote/customer acceptance/terms/protected snapshot
  // and human approval together. Missing or stale evidence returns null.
  readAcceptedEvidence(tx: Database.Database, storeId: string, command: Readonly<ConfirmOrder>): Evidence | null;
  findBinding(tx: Database.Database, storeId: string, principalId: string, requestId: string): Binding | null;
  // Writes the protected order, immutable lines, confirmation, binding and
  // audit. The adapter must enforce uniqueness across all request revisions.
  persistConfirmed(tx: Database.Database, evidence: Evidence, grant: Readonly<Grant>, operationId: string): Binding;
};

export function createProtectedCommercialOrderConfirmation(
  database: Database.Database,
  operatorConfig: Parameters<typeof createOperatorAuthenticator>[0],
  authorities: Pick<ConfirmedOrderAdapters, "currentGrant" | "readAcceptedEvidence">,
) {
  return createCommercialOrderConfirmation(database, operatorConfig, { ...authorities, ...protectedOrderStorage });
}

function commandIdentity(input: ConfirmOrder): ConfirmOrder {
  const { principalId, requestId, requestRevision, quoteId, quoteRevision, acceptanceId, approvalId,
    termsRevisionId, snapshotId, snapshotRevision } = input;
  if (![principalId, requestId, quoteId, acceptanceId, approvalId, termsRevisionId, snapshotId].every(validAuthorityId) ||
      ![requestRevision, quoteRevision, snapshotRevision].every(validRevision)) throw new OperationConflict();
  return { principalId, requestId, requestRevision, quoteId, quoteRevision, acceptanceId, approvalId,
    termsRevisionId, snapshotId, snapshotRevision };
}

function validMoney(evidence: Evidence) {
  // The proposed compatibility target uses whole-naira legacy columns.
  // Reject amounts that would be rounded when crossing that boundary.
  const money = (amount: number) => Number.isSafeInteger(amount) && amount >= 0 && amount % 100 === 0;
  const { subtotalMinor, deliveryMinor, totalMinor, lines, currency } = evidence;
  if (currency !== "NGN" || ![subtotalMinor, deliveryMinor, totalMinor].every(money) ||
      subtotalMinor + deliveryMinor !== totalMinor || lines.length === 0) return false;
  const variants = new Set<string>();
  let subtotal = 0;
  for (const line of lines) {
    if (!validAuthorityId(line.productId) || !validAuthorityId(line.variantId) ||
        typeof line.productName !== "string" || !line.productName.trim() || line.productName.length > 300 ||
        typeof line.variantSku !== "string" || !line.variantSku.trim() || line.variantSku.length > 160 ||
        variants.has(line.variantId) || !validRevision(line.quantity) || !money(line.unitMinor)) return false;
    variants.add(line.variantId);
    subtotal += line.quantity * line.unitMinor;
    if (!money(subtotal)) return false;
  }
  return subtotal === subtotalMinor;
}

function checkBinding(binding: Binding | null, storeId: string, command: ConfirmOrder, orderId?: string) {
  if (!binding || !validAuthorityId(binding.orderId) || binding.storeId !== storeId ||
      binding.principalId !== command.principalId || binding.requestId !== command.requestId ||
      binding.requestRevision !== command.requestRevision || (orderId && binding.orderId !== orderId)) {
    throw new OperationConflict();
  }
  return { orderId: binding.orderId };
}

export function createCommercialOrderConfirmation(
  database: Database.Database,
  operatorConfig: Parameters<typeof createOperatorAuthenticator>[0],
  adapters: ConfirmedOrderAdapters,
) {
  const authenticate = createOperatorAuthenticator(operatorConfig);
  const operations = createCommerceOperationRepository(database);
  const now = operatorConfig.now ?? Date.now;

  return async (request: Request, input: ConfirmOrder) => {
    const actor = await authenticate(request);
    const command = Object.freeze(commandIdentity(input));
    const storeId = actor.storeId;
    const scope = { storeId, actorId: `principal:${command.principalId}`, intentKey: `order:${command.requestId}:${command.requestRevision}` };
    const digest = createHash("sha256").update(JSON.stringify({ storeId, ...command })).digest("hex");
    return database.transaction(() => {
      const grantFor = (action: "materialize" | "readback") => {
        const grant = adapters.currentGrant(database, actor, command, action);
        const time = now();
        assertCurrentSession(actor, time);
        if (!grant || !validAuthorityId(grant.id) || !validRevision(grant.revision) ||
            !Number.isSafeInteger(grant.epoch) || grant.epoch < 0 ||
            !Number.isSafeInteger(grant.validFromMs) || !Number.isSafeInteger(grant.validUntilMs) ||
            grant.validFromMs > time || grant.validUntilMs <= time) throw new CommerceAuthorityDenied();
        return Object.freeze({ ...grant });
      };

      // Authorize before looking up any protected request/operation. Grant
      // freshness is checked again at the end of the same write transaction.
      grantFor("readback");
      const prior = operations.find(scope);
      if (prior) {
        if (prior.state !== "completed" || prior.payload_version !== 1 ||
            prior.payload_digest !== digest || !prior.result_id) throw new OperationConflict();
        return checkBinding(adapters.findBinding(database, storeId, command.principalId, command.requestId),
          storeId, command, prior.result_id);
      }

      const grant = grantFor("materialize");
      if (adapters.findBinding(database, storeId, command.principalId, command.requestId)) throw new OperationConflict();
      const evidence = adapters.readAcceptedEvidence(database, storeId, command);
      if (!evidence || evidence.storeId !== storeId ||
          JSON.stringify(commandIdentity(evidence.command)) !== JSON.stringify(command) ||
          !Number.isSafeInteger(evidence.validUntilMs) || evidence.validUntilMs <= now() ||
          evidence.approvalSubject !== actor.subjectId || evidence.approvalGrantId !== grant.id ||
          evidence.approvalGrantRevision !== grant.revision || evidence.approvalEpoch !== grant.epoch ||
          !validMoney(evidence)) throw new OperationConflict();

      const { operation, created } = operations.claim({ ...scope, payloadDigest: digest, payloadVersion: 1 });
      if (!created) throw new OperationConflict();
      const written = checkBinding(adapters.persistConfirmed(database, evidence, grant, operation.id), storeId, command);
      const result = checkBinding(adapters.findBinding(database, storeId, command.principalId, command.requestId),
        storeId, command, written.orderId);
      const current = grantFor("materialize");
      grantFor("readback");
      if (current.id !== grant.id || current.revision !== grant.revision ||
          current.epoch !== grant.epoch || evidence.validUntilMs <= now()) throw new CommerceAuthorityDenied();
      operations.complete(scope, operation.id, operation.revision, result.orderId);
      return result;
    }).immediate();
  };
}
