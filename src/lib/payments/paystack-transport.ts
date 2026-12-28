import "server-only";

export type ExpectedPayment = { reference: string; amount: number; currency: string; attemptId: string; orderId: string };
export type Observation = {
  outcome: "initialized" | "verified_success" | "verified_failure" | "pending" | "reversed" | "mismatch" | "unknown";
  reference: string; account: string; environment: "test" | "live";
  accountEvidence: "configured-authenticated-context-only";
  providerStatus?: string; authorizationUrl?: string; accessCode?: string;
};
export type Requester = (url: string, init: RequestInit) => Promise<Response>;
export type TransportConfig = { secret: string; account: string; environment: "test" | "live"; callbackOrigins: readonly string[]; reconcileTestFees?: boolean };
export function isPaystackCallbackUrl(url: URL, environment: "test" | "live"): boolean {
  if (url.username || url.password || url.hash) return false;
  return url.protocol === "https:" || (environment === "test" && url.protocol === "http:"
    && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname));
}
const LIMIT = 65536;
const TIMEOUT = 10000;
function object(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : undefined;
}
function validExpected(p: ExpectedPayment): boolean {
  return typeof p.reference === "string" && typeof p.currency === "string" && /^[A-Za-z0-9.=-]{1,100}$/.test(p.reference) && Number.isSafeInteger(p.amount) && p.amount > 0
    && /^[A-Z]{3}$/.test(p.currency) && typeof p.attemptId === "string" && p.attemptId.length > 0
    && typeof p.orderId === "string" && p.orderId.length > 0;
}
export function createPaystackTransport(config: TransportConfig, request: Requester) {
  if (!config.secret || !config.account.trim() || !["test", "live"].includes(config.environment)) throw new Error("Invalid provider configuration");
  const { secret, account, environment } = config;
  const origins = new Set(config.callbackOrigins.map(origin => {
    const u = new URL(origin);
    if (!isPaystackCallbackUrl(u, environment) || u.origin !== origin) throw new Error("Invalid callback origin");
    return origin;
  }));
  const observation = (p: ExpectedPayment, outcome: Observation["outcome"], extra: Partial<Observation> = {}): Observation => ({
    outcome, reference: p.reference, account, environment, accountEvidence: "configured-authenticated-context-only", ...extra,
  });
  async function exchange(path: string, body?: object): Promise<Record<string, unknown> | undefined> {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let activeReader: ReadableStreamDefaultReader<Uint8Array> | undefined;
    const operation = async () => {
      const response = await request(`https://api.paystack.co/transaction/${path}`, {
        method: body ? "POST" : "GET", redirect: "error", signal: controller.signal,
        headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
      if (!response.ok || response.redirected || (response.url && new URL(response.url).origin !== "https://api.paystack.co")) {
        controller.abort();
        void response.body?.cancel().catch(() => undefined);
        return undefined;
      }
      if (!response.body) return undefined;
      const reader = response.body.getReader();
      activeReader = reader;
      let size = 0;
      const chunks: Uint8Array[] = [];
      try {
        while (true) {
          const part = await reader.read();
          if (part.done) break;
          size += part.value.byteLength;
          if (size > LIMIT) { controller.abort(); return undefined; }
          chunks.push(part.value);
        }
        const envelope = object(JSON.parse(Buffer.concat(chunks).toString("utf8")));
        return envelope?.status === true ? object(envelope.data) : undefined;
      } finally { void reader.cancel().catch(() => undefined); }
    };
    try {
      return await Promise.race([operation(), new Promise<undefined>(resolve => {
        timer = setTimeout(() => { controller.abort(); void activeReader?.cancel().catch(() => undefined); resolve(undefined); }, TIMEOUT);
      })]);
    } catch { return undefined; }
    finally { if (timer) clearTimeout(timer); }
  }
  return {
    async initialize(p: ExpectedPayment & { email: string; callbackUrl?: string }): Promise<Observation> {
      if (!validExpected(p) || typeof p.email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email) || p.email.length > 254) throw new Error("Invalid payment input");
      if (p.callbackUrl) {
        const u = new URL(p.callbackUrl);
        if (!isPaystackCallbackUrl(u, environment) || !origins.has(u.origin)) throw new Error("Invalid callback URL");
      }
      const d = await exchange("initialize", { reference: p.reference, amount: p.amount, currency: p.currency, email: p.email,
        ...(p.callbackUrl ? { callback_url: p.callbackUrl } : {}) });
      if (!d) return observation(p, "unknown");
      if (d.reference !== p.reference) return observation(p, "mismatch");
      try {
        if (typeof d.authorization_url !== "string" || typeof d.access_code !== "string" || !d.access_code) return observation(p, "unknown");
        const u = new URL(d.authorization_url);
        if (u.protocol !== "https:" || u.hostname !== "checkout.paystack.com" || u.port || u.username || u.password) return observation(p, "unknown");
        return observation(p, "initialized", { authorizationUrl: u.href, accessCode: d.access_code });
      } catch { return observation(p, "unknown"); }
    },
    async verify(p: ExpectedPayment): Promise<Observation> {
      if (!validExpected(p)) throw new Error("Invalid payment input");
      const d = await exchange(`verify/${encodeURIComponent(p.reference)}`);
      if (!d) return observation(p, "unknown");
      if (d.reference !== p.reference || d.currency !== p.currency || d.domain !== environment) return observation(p, "mismatch");
      if (d.amount !== p.amount || (d.requested_amount != null && d.requested_amount !== p.amount)) {
        const feeMatches = environment === "test" && config.reconcileTestFees
          && d.requested_amount === p.amount && typeof d.amount === "number"
          && Number.isSafeInteger(d.amount) && d.amount >= p.amount
          && typeof d.fees === "number" && Number.isSafeInteger(d.fees)
          && d.fees === d.amount - p.amount;
        const unpaidFeePending = environment === "test" && config.reconcileTestFees
          && d.requested_amount === p.amount && typeof d.amount === "number"
          && Number.isSafeInteger(d.amount) && d.amount >= p.amount && d.fees === null
          && ["pending", "ongoing", "processing", "queued", "failed", "abandoned"].includes(String(d.status));
        if (!feeMatches && !unpaidFeePending) return observation(p, "mismatch");
      }
      const providerStatus = typeof d.status === "string" ? d.status : undefined;
      const outcome = providerStatus === "success" ? "verified_success" : providerStatus === "reversed" ? "reversed"
        : providerStatus === "failed" || providerStatus === "abandoned" ? "verified_failure"
          : ["pending", "ongoing", "processing", "queued"].includes(providerStatus ?? "") ? "pending" : "unknown";
      return observation(p, outcome, { providerStatus });
    },
  };
}
