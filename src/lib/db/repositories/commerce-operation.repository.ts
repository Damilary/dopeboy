import { randomUUID } from "node:crypto";
import type Database from "better-sqlite3";
import { db } from "../client";

export type OperationScope = { storeId: string; actorId: string; intentKey: string };
export type ClaimInput = OperationScope & { payloadVersion: number; payloadDigest: string };
export type CommerceOperation = {
  id: string; store_id: string; actor_id: string; intent_key: string; payload_version: number;
  payload_digest: string; state: "claimed" | "completed"; result_id: string | null;
  revision: number; created_at: string; updated_at: string;
};
export class OperationConflict extends Error {
  constructor() { super("Operation conflict"); this.name = "OperationConflict"; }
}
function scopeValues(s: OperationScope): [string, string, string] {
  const values: [string, string, string] = [s.storeId, s.actorId, s.intentKey];
  if (values.some(v => typeof v !== "string" || !v.trim() || v.length > 200)) throw new Error("Invalid operation scope");
  return values;
}
// The injected connection must be the caller's transaction connection. Trusted
// scope is an upstream authorization requirement; this repository grants no access.
export function createCommerceOperationRepository(database: Database.Database = db) {
  const find = (scope: OperationScope): CommerceOperation | undefined => database.prepare(
    "SELECT * FROM commerce_operations WHERE store_id = ? AND actor_id = ? AND intent_key = ?",
  ).get(...scopeValues(scope)) as CommerceOperation | undefined;
  return {
    find,
    claim(input: ClaimInput): { created: boolean; operation: CommerceOperation } {
      const values = scopeValues(input);
      if (!Number.isSafeInteger(input.payloadVersion) || input.payloadVersion < 1 || !/^[a-f0-9]{64}$/.test(input.payloadDigest)) throw new Error("Invalid operation payload identity");
      return database.transaction(() => {
        const inserted = database.prepare(`INSERT INTO commerce_operations
          (id, store_id, actor_id, intent_key, payload_version, payload_digest)
          VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(store_id, actor_id, intent_key) DO NOTHING`)
          .run(randomUUID(), ...values, input.payloadVersion, input.payloadDigest).changes === 1;
        const operation = find(input);
        if (!operation) throw new Error("Operation not persisted");
        if (operation.payload_digest !== input.payloadDigest || operation.payload_version !== input.payloadVersion) throw new OperationConflict();
        return { created: inserted, operation };
      }).immediate();
    },
    complete(scope: OperationScope, id: string, revision: number, resultId: string): CommerceOperation {
      const values = scopeValues(scope);
      if (!id || !Number.isSafeInteger(revision) || revision < 0 || typeof resultId !== "string" || !resultId.trim() || resultId.length > 200) throw new Error("Invalid completion");
      return database.transaction(() => {
        const prior = find(scope);
        if (!prior || prior.id !== id) throw new OperationConflict();
        if (prior.state === "completed") {
          if (prior.result_id !== resultId) throw new OperationConflict();
          return prior;
        }
        const changed = database.prepare(`UPDATE commerce_operations SET state = 'completed', result_id = ?,
          revision = revision + 1, updated_at = datetime('now') WHERE id = ? AND store_id = ? AND actor_id = ? AND intent_key = ?
          AND state = 'claimed' AND revision = ?`).run(resultId, id, ...values, revision).changes;
        if (changed !== 1) throw new OperationConflict();
        const result = find(scope);
        if (!result) throw new Error("Operation disappeared");
        return result;
      }).immediate();
    },
  };
}
