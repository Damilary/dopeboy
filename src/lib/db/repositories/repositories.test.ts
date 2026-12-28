import { describe, expect, it, beforeAll, afterAll } from "vitest";
import { db } from "../client";
import { initSchema } from "../schema";
import { VariantRepository } from "./variant.repository";
import { InventoryRepository } from "./inventory.repository";
import { CustomerRepository } from "./customer.repository";

describe("Suite A Repository Layer (Scope Items 021, 022, 026)", () => {
  beforeAll(() => {
    initSchema(db);
    // Insert test product and variant
    db.prepare(`
      INSERT INTO categories (id, slug, name) VALUES ('cat-test', 'test-cat', 'Test Category')
      ON CONFLICT(id) DO UPDATE SET slug = excluded.slug, name = excluded.name
    `).run();
    db.prepare(`
      INSERT INTO products (id, slug, public_name, public_description, category_id, retail_price)
      VALUES ('prod-test-repo', 'test-slug', 'Test Product', 'Description', 'cat-test', 30000)
      ON CONFLICT(id) DO UPDATE SET slug = excluded.slug, public_name = excluded.public_name
    `).run();
    db.prepare(`
      INSERT INTO product_variants (id, product_id, name, sku, price, availability, options_json)
      VALUES ('var-test-1', 'prod-test-repo', 'Size M', 'DPB-TEST-M', 30000, 'in_stock', '{"size":"M"}')
      ON CONFLICT(id) DO UPDATE SET sku = excluded.sku, name = excluded.name
    `).run();

  });

  afterAll(() => {
    // Repository fixtures must not become runtime catalogue or customer data
    // when the local SQLite file is reused for a server smoke test.
    db.prepare("DELETE FROM inventory_reservations WHERE variant_id = 'var-test-1'").run();
    db.prepare("DELETE FROM product_variants WHERE id = 'var-test-1'").run();
    db.prepare("DELETE FROM products WHERE id = 'prod-test-repo'").run();
    db.prepare("DELETE FROM categories WHERE id = 'cat-test'").run();

    const customer = db.prepare("SELECT id FROM customers WHERE email = 'customer@example.com'").get() as { id: string } | undefined;
    if (customer) {
      db.prepare("DELETE FROM customer_addresses WHERE customer_id = ?").run(customer.id);
      db.prepare("DELETE FROM customers WHERE id = ?").run(customer.id);
    }
  });

  describe("VariantRepository (Item 021)", () => {
    const variantRepo = new VariantRepository();

    it("retrieves variant by id and sku with parsed options", () => {
      const v = variantRepo.findById("var-test-1");
      expect(v).not.toBeNull();
      expect(v?.name).toBe("Size M");
      expect(v?.sku).toBe("DPB-TEST-M");
      expect(v?.options.size).toBe("M");

      const bySku = variantRepo.findBySku("DPB-TEST-M");
      expect(bySku?.id).toBe("var-test-1");
    });

    it("verifies variant availability pool", () => {
      const avail = variantRepo.checkAvailability("var-test-1", 1);
      expect(avail.isAvailable).toBe(true);
      expect(avail.availability).toBe("in_stock");
    });
  });

  describe("InventoryRepository (Item 022)", () => {
    const inventoryRepo = new InventoryRepository();

    it("creates active inventory reservation with TTL and releases it", () => {
      const reservation = inventoryRepo.reserveInventory("var-test-1", 2, "cart-test-123", 15);
      expect(reservation.id).toContain("res-");
      expect(reservation.status).toBe("active");
      expect(reservation.quantity).toBe(2);

      const found = inventoryRepo.findReservationById(reservation.id);
      expect(found?.status).toBe("active");

      // Release reservation
      const released = inventoryRepo.releaseReservation(reservation.id);
      expect(released).toBe(true);

      const updated = inventoryRepo.findReservationById(reservation.id);
      expect(updated?.status).toBe("released");
    });
  });

  describe("CustomerRepository (Item 026)", () => {
    const customerRepo = new CustomerRepository();

    it("creates customer profile and saves shipping addresses", () => {
      const email = "customer@example.com";
      const customer = customerRepo.createOrUpdateCustomer({
        email,
        firstName: "Dope",
        lastName: "Customer",
        phone: "+2348012345678",
      });

      expect(customer.email).toBe(email);
      expect(customer.firstName).toBe("Dope");

      const address = customerRepo.addAddress(customer.id, {
        addressLine1: "12 Marina Street",
        city: "Lagos Island",
        state: "Lagos",
        country: "Nigeria",
        isDefault: true,
      });

      expect(address.addressLine1).toBe("12 Marina Street");
      expect(address.city).toBe("Lagos Island");
      expect(address.isDefault).toBe(true);

      const addresses = customerRepo.getAddresses(customer.id);
      expect(addresses.length).toBeGreaterThan(0);
      expect(addresses[0].city).toBe("Lagos Island");
    });
  });
});
