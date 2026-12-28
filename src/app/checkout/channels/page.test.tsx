import Database from "better-sqlite3";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/checkout/channels/route";
import { CartProvider, useCart } from "@/lib/cart/cartStore";
import { initSchema } from "@/lib/db/schema";
import type { Product, ProductVariant } from "@/types/commerce";
import CheckoutChannels from "./page";

const fixture = vi.hoisted(() => ({ db: undefined as Database.Database | undefined }));
vi.mock("@/lib/db/client", () => ({ get db() { return fixture.db; } }));

const variant: ProductVariant = { id: "variant", name: "Small", sku: "SKU-1", availability: "in_stock", options: {} };
const product: Product = { id: "item", slug: "item", publicName: "Fixture Shirt", publicDescription: "Synthetic",
  category: "apparel", collections: [], images: [], variants: [variant], retailPrice: 1000, currency: "NGN",
  availability: "in_stock", tags: [] };

const secondVariant: ProductVariant = { ...variant, id: "second-variant", name: "Large", sku: "SKU-2" };
const secondProduct: Product = { ...product, id: "second-item", slug: "fixture-trousers", publicName: "Fixture Trousers",
  variants: [secondVariant], retailPrice: 2000 };
function SelectFixture() {
  const cart = useCart();
  return <>
    <button onClick={() => cart.addItem(product, variant)}>Add Fixture Shirt</button>
    <button onClick={() => cart.addItem(secondProduct, secondVariant, 2)}>Add two Fixture Trousers</button>
  </>;
}

afterEach(() => {
  cleanup();
  fixture.db?.close();
  localStorage.clear();
  sessionStorage.clear();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("hands off the selected item through the WhatsApp checkout without a payment or duplicate request", async () => {
  vi.stubEnv("CHECKOUT_TEST_STORE", "altri");
  vi.stubEnv("DCC_TEST_WHATSAPP_NUMBER", "15550101010");
  vi.stubEnv("ALTRI_WHATSAPP_PRODUCT_ORIGIN", "https://altri.example");
  vi.stubEnv("PAYSTACK_CRESTORA_VENTURES_TEST_SECRET_KEY", undefined);
  const db = fixture.db = new Database(":memory:");
  initSchema(db);
  db.exec(`
    INSERT INTO categories (id, slug, name) VALUES ('cat', 'cat', 'Fixture');
    INSERT INTO products (id, slug, public_name, public_description, category_id, retail_price)
    VALUES ('item', 'item', 'Fixture Shirt', 'Synthetic', 'cat', 1000);
    INSERT INTO product_variants (id, product_id, name, sku, price) VALUES ('variant', 'item', 'Small', 'SKU-1', 1000);
    INSERT INTO products (id, slug, public_name, public_description, category_id, retail_price)
    VALUES ('second-item', 'fixture-trousers', 'Fixture Trousers', 'Synthetic', 'cat', 2000);
    INSERT INTO product_variants (id, product_id, name, sku, price)
    VALUES ('second-variant', 'second-item', 'Large', 'SKU-2', 2000);
  `);
  vi.stubGlobal("fetch", async (input: string, init?: RequestInit) => {
    const url = new URL(input, "http://localhost");
    if (url.origin !== "http://localhost" || url.pathname !== "/api/checkout/channels") throw new Error("Unexpected network request");
    const request = new Request(url, init);
    return request.method === "POST" ? POST(request) : GET(request);
  });
  render(<CartProvider><SelectFixture /><CheckoutChannels /></CartProvider>);
  fireEvent.click(screen.getByRole("button", { name: "Add Fixture Shirt" }));
  fireEvent.click(screen.getByRole("button", { name: "Add two Fixture Trousers" }));
  fireEvent.click(await screen.findByRole("button", { name: "Order via WhatsApp" }));
  const handoff = await screen.findByRole("link", { name: "Open WhatsApp" });
  const link = new URL(handoff.getAttribute("href")!);
  const row = db.prepare("SELECT id, channel, lines, amount FROM checkout_channel_requests").get() as
    { id: string; channel: string; lines: string; amount: number };
  expect(row).toMatchObject({ channel: "whatsapp", amount: 500000 });
  expect(JSON.parse(row.lines)).toEqual([{ productId: "second-item", variantId: "second-variant", quantity: 2 },
    { productId: "item", variantId: "variant", quantity: 1 }]);
  expect(link.origin + link.pathname).toBe("https://wa.me/15550101010");
  expect(link.searchParams.get("text")).toContain(row.id);
  expect(link.searchParams.get("text")).toContain("1 × Fixture Shirt (Small)");
  expect(link.searchParams.get("text")).toContain("2 × Fixture Trousers (Large)");
  expect(link.searchParams.get("text")).toContain("https://altri.example/product/item");
  expect(link.searchParams.get("text")).toContain("https://altri.example/product/fixture-trousers");
  expect(screen.getByText("Review the prefilled message in WhatsApp, then tap Send.")).toBeVisible();

  db.exec("UPDATE products SET public_name = 'Changed after save'");
  vi.stubEnv("ALTRI_WHATSAPP_PRODUCT_ORIGIN", undefined);
  fireEvent.click(screen.getByRole("button", { name: "Recover request" }));
  expect(await screen.findByRole("link", { name: "Open WhatsApp" })).toHaveAttribute("href", link.href);
  expect(db.prepare("SELECT count(*) AS count FROM checkout_channel_requests").get()).toEqual({ count: 1 });
  expect(db.prepare("SELECT count(*) AS count FROM payment_records").get()).toEqual({ count: 0 });
  expect(db.prepare("SELECT count(*) AS count FROM checkout_test_orders").get()).toEqual({ count: 0 });
});
