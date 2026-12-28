import Database from "better-sqlite3";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { initSchema } from "@/lib/db/schema";
import { GET, POST } from "./route";

const fixture = vi.hoisted(() => ({ db: undefined as Database.Database | undefined }));
vi.mock("@/lib/db/client", () => ({ get db() { return fixture.db; } }));

const owner = "b1d07652-64bd-460e-8ada-aa178b56c6f6";
const intent = "55f2d392-f553-4439-970e-10e8d503dce9";
const lines = [{ productId: "item", variantId: "variant", quantity: 1 }];
const url = "http://localhost/api/checkout/channels";
const request = (channel: "whatsapp" | "paystack", items = lines) => new Request(url, {
  method: "POST",
  headers: { "x-checkout-recovery": owner },
  body: JSON.stringify({ channel, intent, lines: items, amount: 1 }),
});
const recover = (key = owner, verify = false) => new Request(url + "?intent=" + intent + (verify ? "&verify=1" : ""), {
  headers: { "x-checkout-recovery": key },
});

beforeEach(() => {
  vi.stubEnv("CHECKOUT_TEST_STORE", "altri");
  vi.stubEnv("ALTRI_PAYSTACK_TEST_RETURN_ORIGIN", "https://altri.example");
  vi.stubEnv("DOPEBOY_PAYSTACK_TEST_RETURN_ORIGIN", "https://dopeboy.example");
  vi.stubEnv("ALTRI_WHATSAPP_NUMBER", "");
  vi.stubEnv("DOPEBOY_WHATSAPP_NUMBER", "");
  vi.stubEnv("DCC_TEST_WHATSAPP_NUMBER", undefined);
  vi.stubEnv("ALTRI_WHATSAPP_PRODUCT_ORIGIN", undefined);
  vi.stubEnv("DOPEBOY_WHATSAPP_PRODUCT_ORIGIN", undefined);
  vi.stubEnv("CHECKOUT_TEST_OPERATOR_KEY", "test-operator-fixture-32-characters");
  vi.stubEnv("PAYSTACK_CRESTORA_VENTURES_TEST_SECRET_KEY", "sk_test_fixture");
  fixture.db = new Database(":memory:");
  initSchema(fixture.db);
  fixture.db.exec(
    "INSERT INTO categories (id, slug, name) VALUES ('cat', 'cat', 'Fixture');" +
    "INSERT INTO products (id, slug, public_name, public_description, category_id, retail_price) VALUES ('item', 'item', 'Fixture', 'Fixture', 'cat', 1000);" +
    "INSERT INTO product_variants (id, product_id, name, sku, price) VALUES ('variant', 'item', 'Fixture', 'SKU', 1000);"
  );
});

afterEach(() => {
  fixture.db?.close();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("checkout channels", () => {
  it("uses the shared DCC test destination for both stores", async () => {
    vi.stubEnv("DCC_TEST_WHATSAPP_NUMBER", "15550101010");
    for (const store of ["altri", "dopeboy"]) {
      vi.stubEnv("CHECKOUT_TEST_STORE", store);
      const result = await (await POST(request("whatsapp"))).json();
      expect(result.whatsapp).toContain("https://wa.me/15550101010?");
    }
  });

  it("only includes product links from the selected brand's valid public origin", async () => {
    vi.stubEnv("DCC_TEST_WHATSAPP_NUMBER", "15550101010");
    vi.stubEnv("ALTRI_WHATSAPP_PRODUCT_ORIGIN", "https://preview.shipsmart.ai");
    vi.stubEnv("DOPEBOY_WHATSAPP_PRODUCT_ORIGIN", "https://dopeboy.example");
    const altri = await (await POST(request("whatsapp"))).json();
    expect(new URL(altri.whatsapp).searchParams.get("text")).not.toContain("https://");
    vi.stubEnv("CHECKOUT_TEST_STORE", "dopeboy");
    const dopeboy = await (await POST(request("whatsapp"))).json();
    expect(new URL(dopeboy.whatsapp).searchParams.get("text")).toContain("https://dopeboy.example/product/item");
  });

  it("requires the operator to issue an immutable quote before its owner can accept it", async () => {
    const saved = await (await POST(request("whatsapp"))).json();
    const issue = (key: string, deliveryMinor = 5000) => new Request(url, {
      method: "POST", headers: { "x-checkout-test-operator": key },
      body: JSON.stringify({ action: "issue_quote", reference: saved.reference,
        offer: { delivery: "Local pickup", terms: "Test fixture terms", deliveryMinor } }),
    });
    const accept = (quoteId: string, key = owner) => new Request(url, {
      method: "POST", headers: { "x-checkout-recovery": key },
      body: JSON.stringify({ action: "accept_quote", intent, quoteId }),
    });
    expect(saved.quote).toBeNull();
    expect((await POST(issue("wrong-key"))).status).toBe(403);
    expect((await POST(accept(intent))).status).toBe(409);
    const key = "test-operator-fixture-32-characters";
    vi.stubEnv("CHECKOUT_TEST_STORE", "dopeboy");
    expect((await POST(issue(key))).status).toBe(404);
    vi.stubEnv("CHECKOUT_TEST_STORE", "altri");
    const issued = await (await POST(issue(key))).json();
    expect(issued.quote).toMatchObject({ deliveryMinor: 5000, terms: "Test fixture terms", acceptedAt: null });
    expect((await POST(issue(key, 9000))).status).toBe(409);
    expect((await POST(accept(issued.quote.id, intent))).status).toBe(404);
    expect((await POST(accept(intent))).status).toBe(409);
    const accepted = await (await POST(accept(issued.quote.id))).json();
    expect(accepted.quote).toMatchObject({ id: issued.quote.id, acceptedAt: expect.any(String) });
    expect(accepted.order).toMatchObject({ id: expect.any(String), totalMinor: 105000, paidAt: null });
    expect(await (await POST(accept(issued.quote.id))).json()).toEqual(accepted);
    expect(await (await GET(recover())).json()).toEqual(accepted);
    expect(fixture.db!.prepare("SELECT count(*) AS count FROM orders").get()).toEqual({ count: 0 });
    expect(fixture.db!.prepare("SELECT count(*) AS count FROM checkout_test_orders").get()).toEqual({ count: 1 });
  });
  it("persists ALTRI WhatsApp requests without a number, recovers the same reference and isolates stores", async () => {
    const first = await (await POST(request("whatsapp"))).json();
    expect(first).toMatchObject({ reference: expect.any(String), whatsapp: null, amount: 100000 });
    expect(await (await POST(request("whatsapp"))).json()).toEqual(first);
    expect((await POST(request("whatsapp", [{ ...lines[0], quantity: 2 }]))).status).toBe(409);
    expect((await GET(recover(intent))).status).toBe(404);
    vi.stubEnv("ALTRI_WHATSAPP_NUMBER", "15550101010");
    const restored = await (await GET(recover())).json();
    expect(restored.reference).toBe(first.reference);
    const link = new URL(restored.whatsapp);
    expect(link.origin + link.pathname).toBe("https://wa.me/15550101010");
    expect(link.searchParams.get("text")).toContain(first.reference);
    expect(link.searchParams.get("text")).toContain("1 × Fixture");
    vi.stubEnv("CHECKOUT_TEST_STORE", "dopeboy");
    expect((await GET(recover())).status).toBe(404);
    vi.stubEnv("DOPEBOY_WHATSAPP_NUMBER", "15550101011");
    const dopeboy = await (await POST(request("whatsapp"))).json();
    expect(dopeboy.reference).not.toBe(first.reference);
    expect(dopeboy.whatsapp).toContain("https://wa.me/15550101011?");
  });

  it("initializes Paystack once with server prices and reconciles explicit fees on verification", async () => {
    let providerReference: string;
    const call = vi.fn(async (input: string, init: RequestInit) => {
      if (input.endsWith("/initialize")) {
        const body = JSON.parse(String(init.body));
        providerReference = body.reference;
        expect(body.amount).toBe(100000);
        expect(body.callback_url).toBe("https://altri.example/checkout/channels");
        expect(fixture.db!.prepare("SELECT count(*) AS count FROM checkout_channel_requests").get()).toEqual({ count: 1 });
        return Response.json({ status: true, data: { reference: providerReference, authorization_url: "https://checkout.paystack.com/fixture", access_code: "fixture" } });
      }
      return Response.json({ status: true, data: { reference: providerReference, amount: 101523, requested_amount: 100000, fees: 1523, domain: "test", currency: "NGN", status: "success" } });
    });
    vi.stubGlobal("fetch", call);
    const result = await (await POST(request("paystack"))).json();
    expect(result.checkout).toBe("https://checkout.paystack.com/fixture");
    expect(await (await POST(request("paystack"))).json()).toEqual(result);
    expect(call).toHaveBeenCalledTimes(1);
    expect((await (await GET(recover(owner, true))).json()).paymentStatus).toBe("verified_success");
    expect(call).toHaveBeenCalledTimes(2);
    expect(fixture.db!.prepare("SELECT count(*) AS count FROM orders").get()).toEqual({ count: 0 });
  });

  it("uses the Dopeboy return host for Dopeboy initialization", async () => {
    vi.stubEnv("CHECKOUT_TEST_STORE", "dopeboy");
    const provider = vi.fn(async (_url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body));
      expect(body.callback_url).toBe("https://dopeboy.example/checkout/channels");
      return Response.json({ status: true, data: { reference: body.reference,
        authorization_url: "https://checkout.paystack.com/fixture", access_code: "fixture" } });
    });
    vi.stubGlobal("fetch", provider);
    expect((await (await POST(request("paystack"))).json()).checkout).toBe("https://checkout.paystack.com/fixture");
    expect(provider).toHaveBeenCalledTimes(1);
  });

  it.each(["", "https://shipsmart.ai", "https://app.shipsmart.ai"])("blocks payment initialization with an unbound return origin %s", async origin => {
    vi.stubEnv("ALTRI_PAYSTACK_TEST_RETURN_ORIGIN", origin);
    const provider = vi.fn();
    vi.stubGlobal("fetch", provider);
    expect((await POST(request("paystack"))).status).toBe(503);
    expect(provider).not.toHaveBeenCalled();
    expect((await POST(request("whatsapp"))).status).toBe(200);
  });

  it("recovers old requests without reissuing hosted links that lack a matching callback", async () => {
    const provider = vi.fn(async (_url: string, init: RequestInit) => {
      const { reference } = JSON.parse(String(init.body));
      return Response.json({ status: true, data: { reference,
        authorization_url: "https://checkout.paystack.com/fixture", access_code: "fixture" } });
    });
    vi.stubGlobal("fetch", provider);
    const original = await (await POST(request("paystack"))).json();
    fixture.db!.exec("UPDATE checkout_channel_requests SET payment_callback_url = NULL");
    expect(await (await GET(recover())).json()).toMatchObject({ reference: original.reference, checkout: null });
    expect(await (await POST(request("paystack"))).json()).toMatchObject({ reference: original.reference, checkout: null });
    expect(provider).toHaveBeenCalledTimes(1);
  });

  it("preserves a saved attempt when initialization is uncertain and does not repeat it", async () => {
    const call = vi.fn().mockRejectedValue(new Error("network"));
    vi.stubGlobal("fetch", call);
    const first = await (await POST(request("paystack"))).json();
    expect(first).toMatchObject({ reference: expect.any(String), checkout: null });
    expect(await (await POST(request("paystack"))).json()).toEqual(first);
    expect(call).toHaveBeenCalledTimes(1);
  });

  it("rejects mismatched variants and disables the endpoint in production", async () => {
    expect((await POST(request("whatsapp", [{ ...lines[0], variantId: "different" }]))).status).toBe(409);
    vi.stubEnv("NODE_ENV", "production");
    expect((await POST(request("whatsapp"))).status).toBe(404);
  });
});
