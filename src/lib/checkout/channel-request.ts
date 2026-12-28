import "server-only";
import { createHash, randomUUID, timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db/client";
import { ProductRepository } from "@/lib/db/repositories/product.repository";
import { checkoutChannelConfig } from "./channel-config";
import { createPaystackTransport } from "@/lib/payments/paystack-transport";

type Config = NonNullable<ReturnType<typeof checkoutChannelConfig>>;
type Line = { productId: string; variantId: string; quantity: number };
type SavedRequest = {
  id: string; channel: "whatsapp" | "paystack"; lines: string; amount: number;
  checkout_url: string | null; payment_callback_url: string | null; whatsapp_message: string | null;
};
export class CheckoutInputError extends Error {
  constructor(public readonly status: number, message: string) { super(message); }
}

export const validRequestKey = (value: unknown): value is string =>
  typeof value === "string" && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value);

function digest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function parseLines(value: unknown): Line[] {
  if (!Array.isArray(value) || value.length === 0 || value.length > 30) {
    throw new CheckoutInputError(400, "Select between 1 and 30 bag items.");
  }
  const lines = value.map((line) => {
    if (!line || typeof line.productId !== "string" || typeof line.variantId !== "string"
      || !line.productId || line.productId.length > 128 || !line.variantId || line.variantId.length > 128
      || !Number.isSafeInteger(line.quantity) || line.quantity < 1 || line.quantity > 99) {
      throw new CheckoutInputError(400, "Invalid bag item.");
    }
    return { productId: line.productId, variantId: line.variantId, quantity: line.quantity };
  });
  lines.sort((a, b) => a.variantId.localeCompare(b.variantId));
  if (new Set(lines.map(line => line.variantId)).size !== lines.length) {
    throw new CheckoutInputError(400, "Duplicate bag variant.");
  }
  return lines;
}

function find(config: Config, owner: string, intent: string): SavedRequest | undefined {
  return db.prepare("SELECT id, channel, lines, amount, checkout_url, payment_callback_url, whatsapp_message FROM checkout_channel_requests WHERE store = ? AND owner_hash = ? AND intent = ?")
    .get(config.store, digest(owner), intent) as SavedRequest | undefined;
}

function save(config: Config, owner: string, intent: string, channel: SavedRequest["channel"], input: unknown) {
  const lines = parseLines(input);
  const json = JSON.stringify(lines);
  return db.transaction(() => {
    const prior = find(config, owner, intent);
    if (prior) {
      if (prior.channel !== channel || prior.lines !== json) throw new CheckoutInputError(409, "This request already contains different items.");
      return { row: prior, created: false };
    }
    const products = new ProductRepository();
    let amount = 0;
    const itemLabels: string[] = [];
    const productLinks = new Set<string>();
    for (const line of lines) {
      const product = products.findById(line.productId);
      const variant = product?.variants.find(v => v.id === line.variantId);
      if (!product || !variant || product.availability === "out_of_stock" || variant.availability === "out_of_stock") {
        throw new CheckoutInputError(409, "A selected variant is unavailable.");
      }
      const unit = (variant.price ?? product.retailPrice) * 100;
      if (!Number.isSafeInteger(unit) || unit < 0) throw new CheckoutInputError(409, "A selected price is unavailable.");
      amount += unit * line.quantity;
      if (channel === "whatsapp") {
        const clean = (value: string, limit: number) =>
          Array.from(value.replace(/[\p{C}\p{Z}]+/gu, " ").trim()).slice(0, limit).join("");
        const title = clean(product.publicName, 35) || "Product";
        const option = clean(variant.name, 14);
        itemLabels.push(`${line.quantity} × ${title}${option && option !== title ? ` (${option})` : ""}`);
        if (config.whatsappProductOrigin && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(product.slug) && product.slug.length <= 96) {
          productLinks.add(`${config.whatsappProductOrigin}/product/${product.slug}`);
        }
      }
    }
    if (!Number.isSafeInteger(amount) || (channel === "paystack" && amount < 10000)) {
      throw new CheckoutInputError(409, "Test payment requires a supported total of at least ₦100.");
    }
    const id = randomUUID();
    const brand = config.store === "altri" ? "ALTRI" : "Dopeboy";
    const heading = `${brand} test checkout — WhatsApp request\nReference: ${id}`;
    const closing = "Please confirm availability and the total. No payment was made.";
    const visible: string[] = [];
    for (const label of itemLabels) {
      if (encodeURIComponent([heading, ...visible, label, closing].join("\n")).length > 2100) break;
      visible.push(label);
    }
    const remainder = itemLabels.length - visible.length;
    let message = [heading, ...visible, ...(remainder ? [`+${remainder} more lines in the saved request.`] : []), closing].join("\n");
    for (const link of productLinks) {
      if (encodeURIComponent(message + "\n" + link).length > 2400) break;
      message += "\n" + link;
    }
    const row: SavedRequest = { id, channel, lines: json, amount, checkout_url: null,
      payment_callback_url: channel === "paystack" ? config.paystack?.callbackUrl ?? null : null,
      whatsapp_message: channel === "whatsapp" ? message : null };
    db.prepare("INSERT INTO checkout_channel_requests (id, store, owner_hash, intent, channel, lines, amount, payment_callback_url, whatsapp_message) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .run(row.id, config.store, digest(owner), intent, channel, json, amount, row.payment_callback_url, row.whatsapp_message);
    return { row, created: true };
  }).immediate();
}

function payment(config: Config) {
  if (!config.paystack) throw new CheckoutInputError(503, "Configure this storefront's Paystack test return origin.");
  return createPaystackTransport({
    secret: config.paystack.secret, account: "Crestora Ventures", environment: "test",
    callbackOrigins: [new URL(config.paystack.callbackUrl).origin], reconcileTestFees: true,
  }, fetch);
}

function expected(row: SavedRequest) {
  return { reference: "matrix-test-" + row.id, amount: row.amount, currency: "NGN", attemptId: row.id, orderId: row.id };
}

function project(config: Config, row: SavedRequest) {
  const whatsapp = row.channel === "whatsapp" && config.whatsappNumber
    ? "https://wa.me/" + config.whatsappNumber + "?text=" + encodeURIComponent(row.whatsapp_message ?? "I would like to discuss request " + row.id)
    : null;
  const checkout = row.payment_callback_url === config.paystack?.callbackUrl ? row.checkout_url : null;
  return { reference: row.id, channel: row.channel, amount: row.amount, whatsapp, checkout,
    ...(row.channel === "whatsapp" ? { quote: readQuote(row.id) ?? null, order: readTestOrder(row.id) ?? null } : {}) };
}

type Quote = { id: string; delivery: string; terms: string; deliveryMinor: number; issuedAt: string; acceptedAt: string | null };
type TestOrder = { id: string; totalMinor: number; bookedAt: string; paidAt: string | null };

function readTestOrder(requestId: string): TestOrder | undefined {
  return db.prepare(`SELECT o.id, o.total_minor AS totalMinor, o.booked_at AS bookedAt, o.paid_at AS paidAt
    FROM checkout_test_orders o JOIN checkout_test_quotes q ON q.id = o.quote_id WHERE q.request_id = ?`)
    .get(requestId) as TestOrder | undefined;
}

function readQuote(requestId: string): Quote | undefined {
  return db.prepare(`SELECT id, delivery, terms, delivery_minor AS deliveryMinor,
    issued_at AS issuedAt, accepted_at AS acceptedAt FROM checkout_test_quotes WHERE request_id = ?`)
    .get(requestId) as Quote | undefined;
}

export function testOperatorRequest(config: Config, key: string | null, reference: string, offer?: unknown) {
  if (!config.operatorKey || !key
    || !timingSafeEqual(Buffer.from(digest(key), "hex"), Buffer.from(digest(config.operatorKey), "hex"))) {
    throw new CheckoutInputError(403, "Test operator access required.");
  }
  return db.transaction(() => {
    const row = db.prepare(`SELECT id, channel, lines, amount, checkout_url, payment_callback_url, whatsapp_message
      FROM checkout_channel_requests WHERE store = ? AND id = ? AND channel = 'whatsapp'`)
      .get(config.store, reference) as SavedRequest | undefined;
    if (!row) throw new CheckoutInputError(404, "Request not found.");
    if (offer !== undefined) {
      if (readQuote(row.id)) throw new CheckoutInputError(409, "A quote has already been issued for this request.");
      if (!offer || typeof offer !== "object") throw new CheckoutInputError(400, "Enter delivery and terms.");
      const { delivery, terms, deliveryMinor } = offer as Record<string, unknown>;
      if (typeof delivery !== "string" || !delivery.trim() || delivery.length > 500
        || typeof terms !== "string" || !terms.trim() || terms.length > 2000
        || typeof deliveryMinor !== "number" || !Number.isSafeInteger(deliveryMinor) || deliveryMinor < 0
        || !Number.isSafeInteger(row.amount + deliveryMinor)) {
        throw new CheckoutInputError(400, "Enter valid delivery details, terms, and delivery cost.");
      }
      db.prepare("INSERT INTO checkout_test_quotes (request_id, id, delivery, terms, delivery_minor) VALUES (?, ?, ?, ?, ?)")
        .run(row.id, randomUUID(), delivery.trim(), terms.trim(), deliveryMinor);
    }
    return { ...project(config, row), lines: JSON.parse(row.lines) as Line[] };
  }).immediate();
}

export function acceptTestQuote(config: Config, owner: string, intent: string, quoteId: string) {
  return db.transaction(() => {
    const row = find(config, owner, intent);
    if (!row || row.channel !== "whatsapp") throw new CheckoutInputError(404, "Request not found.");
    const quote = readQuote(row.id);
    if (!quote || quote.id !== quoteId) throw new CheckoutInputError(409, "Recover the request and review the issued quote.");
    db.prepare("UPDATE checkout_test_quotes SET accepted_at = datetime('now') WHERE request_id = ? AND id = ? AND accepted_at IS NULL")
      .run(row.id, quoteId);
    db.prepare("INSERT INTO checkout_test_orders (id, quote_id, total_minor) VALUES (?, ?, ?) ON CONFLICT(quote_id) DO NOTHING")
      .run(randomUUID(), quoteId, row.amount + quote.deliveryMinor);
    return project(config, row);
  }).immediate();
}

export async function submitChannelRequest(config: Config, owner: string, intent: string, channel: SavedRequest["channel"], lines: unknown) {
  const transport = channel === "paystack" ? payment(config) : null;
  const { row, created } = save(config, owner, intent, channel, lines);
  if (transport && created && row.payment_callback_url) {
    const result = await transport.initialize({
      ...expected(row), email: "matrix-payment-fixture@example.com", callbackUrl: row.payment_callback_url,
    });
    if (result.outcome === "initialized" && result.authorizationUrl) {
      db.prepare("UPDATE checkout_channel_requests SET checkout_url = ? WHERE id = ?").run(result.authorizationUrl, row.id);
      row.checkout_url = result.authorizationUrl;
    }
  }
  return project(config, row);
}

export async function recoverChannelRequest(config: Config, owner: string, intent: string, verify: boolean) {
  const row = find(config, owner, intent);
  if (!row) throw new CheckoutInputError(404, "Request not found.");
  const order = verify && row.channel === "whatsapp" ? readTestOrder(row.id) : undefined;
  if (order && !order.paidAt) {
    const result = await payment(config).verify({
      reference: "matrix-test-" + order.id, amount: order.totalMinor, currency: "NGN", attemptId: order.id, orderId: order.id,
    });
    if (result.outcome === "verified_success") {
      db.prepare("UPDATE checkout_test_orders SET paid_at = datetime('now') WHERE id = ? AND paid_at IS NULL").run(order.id);
    }
    return { ...project(config, row), paymentStatus: result.outcome };
  }
  const result = verify && row.channel === "paystack" ? await payment(config).verify(expected(row)) : null;
  return { ...project(config, row), paymentStatus: result?.outcome };
}
