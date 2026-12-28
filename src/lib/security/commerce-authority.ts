export type HumanOperatorSession = {
  type: "human";
  issuer: string;
  audience: string;
  storeId: string;
  subjectId: string;
  sessionId: string;
  membershipRevision: number;
  authenticationRevision: number;
  authenticatedAtMs: number;
  expiresAtMs: number;
};

export class CommerceAuthorityDenied extends Error {
  constructor() { super("Commerce authority denied"); }
}

// The verifier must authenticate the request using the admitted issuer's server
// session adapter. No browser-provided role, store, or subject is trusted here.
export function createOperatorAuthenticator(options: {
  issuer: string;
  audience: string;
  storeId: string;
  verifySession(request: Request): Promise<HumanOperatorSession | null>;
  now?: () => number;
}) {
  const { issuer, audience, storeId, verifySession, now = Date.now } = options;
  const endpoint = new URL(issuer);
  if (endpoint.protocol !== "https:" || endpoint.username || endpoint.password ||
      endpoint.search || endpoint.hash || !validAuthorityId(audience) || !validAuthorityId(storeId)) {
    throw new Error("Invalid commerce issuer configuration");
  }
  return async (request: Request): Promise<Readonly<HumanOperatorSession>> => {
    const value = await verifySession(request);
    if (!value) throw new CommerceAuthorityDenied();
    const actor = { ...value };
    assertCurrentSession(actor, now());
    if (actor.type !== "human" || actor.issuer !== issuer || actor.audience !== audience ||
        actor.storeId !== storeId || !validAuthorityId(actor.subjectId) ||
        !validAuthorityId(actor.sessionId) || !validRevision(actor.membershipRevision) ||
        !validRevision(actor.authenticationRevision)) throw new CommerceAuthorityDenied();
    return Object.freeze(actor);
  };
}

export const validAuthorityId = (value: unknown): value is string =>
  typeof value === "string" && /^[A-Za-z0-9][A-Za-z0-9._:@/-]{0,159}$/.test(value);

export const validRevision = (value: number) => Number.isSafeInteger(value) && value > 0;

export function assertCurrentSession(actor: HumanOperatorSession, now: number) {
  if (!Number.isSafeInteger(now) || !Number.isSafeInteger(actor.authenticatedAtMs) ||
      !Number.isSafeInteger(actor.expiresAtMs) || actor.authenticatedAtMs < 0 ||
      actor.authenticatedAtMs > now || actor.expiresAtMs <= now) throw new CommerceAuthorityDenied();
}
