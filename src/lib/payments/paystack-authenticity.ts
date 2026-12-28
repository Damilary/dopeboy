import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export function verifyPaystackSignature(raw: Uint8Array, signature: unknown, secret: string): boolean {
  if (!secret || typeof signature !== "string" || !/^[a-fA-F0-9]{128}$/.test(signature)) return false;
  const actual = Buffer.from(signature, "hex");
  const expected = createHmac("sha512", secret).update(raw).digest();
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

// Call only after signature verification. Identity is not durable deduplication.
export function paystackEventIdentity(raw: Uint8Array): { identity: string; payloadDigest: string } {
  const payloadDigest = createHash("sha256").update(raw).digest("hex");
  const event: unknown = JSON.parse(Buffer.from(raw).toString("utf8"));
  if (!event || typeof event !== "object" || Array.isArray(event)) throw new Error("Invalid event");
  const e = event as Record<string, unknown>;
  if (typeof e.event !== "string" || !/^[a-z][a-z0-9_.]{0,99}$/.test(e.event)) throw new Error("Invalid event type");
  const data = e.data && typeof e.data === "object" ? e.data as Record<string, unknown> : {};
  const key = typeof data.reference === "string" && data.reference.length > 0 && data.reference.length <= 200
    ? ["reference", data.reference] : typeof data.id === "number" && Number.isSafeInteger(data.id) && data.id > 0
      ? ["id", String(data.id)] : ["digest", payloadDigest];
  return { identity: JSON.stringify([e.event, ...key]), payloadDigest };
}
