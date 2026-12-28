import { db } from "../client";
import { ProductRepository } from "./product.repository";
import type { CartItem, ProductVariant, Order } from "@/types/commerce";
import crypto from "crypto";

export interface ShippingAddress {
  address: string;
  city: string;
  state: string;
  postalCode?: string;
  country?: string;
}

export interface CustomerInfo {
  email: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
}

export interface CreateOrderInput {
  cartId?: string;
  customerId?: string;
  customer: CustomerInfo;
  shippingAddress: ShippingAddress;
  items: CartItem[];
  subtotal: number;
  total: number;
  currency?: string;
}

export interface OrderRecord extends Order {
  cartId?: string;
  customerEmail: string;
  customerFirstName?: string;
  customerLastName?: string;
  customerPhone?: string;
  shippingAddress: ShippingAddress;
  subtotal: number;
  paymentStatus: "pending" | "payment_pending" | "paid" | "failed";
  paymentReference?: string;
  accessToken?: string;
  updatedAt: string;
}

interface RawOrderRow {
  id: string;
  order_number: string;
  cart_id: string | null;
  customer_id: string;
  customer_email: string;
  customer_first_name: string | null;
  customer_last_name: string | null;
  customer_phone: string | null;
  shipping_address_json: string;
  subtotal: number;
  total: number;
  currency: string;
  status: string;
  payment_status: string;
  payment_reference: string | null;
  order_access_token_hash: string | null;
  created_at: string;
  updated_at: string;
}

interface RawOrderItemRow {
  id: string;
  order_id: string;
  product_id: string;
  variant_id: string;
  product_name: string;
  variant_sku: string;
  quantity: number;
  unit_price: number;
  total_price: number;
}

// Both columns are mandatory for historical rows and intentionally NULL on
// protected orders. This predicate also works before the schema upgrade.
const legacyOrderOnly = "customer_email IS NOT NULL AND shipping_address_json IS NOT NULL";

export class OrderRepository {
  private productRepo = new ProductRepository();

  private hashAccessToken(token: string): string {
    return crypto.createHash("sha256").update(token, "utf8").digest("hex");
  }

  private generateOrderNumber(): string {
    const year = new Date().getFullYear();
    const countRow = db.prepare("SELECT COUNT(*) as count FROM orders").get() as { count: number };
    const nextSeq = (countRow ? countRow.count : 0) + 1;
    const seqPadded = String(nextSeq).padStart(4, "0");
    return `DB-${year}-${seqPadded}`;
  }

  public createOrder(input: CreateOrderInput): OrderRecord {
    const orderId = `ord-${crypto.randomUUID()}`;
    const orderNumber = this.generateOrderNumber();
    const customerId = input.customerId || `cust-${crypto.randomUUID()}`;
    const accessToken = crypto.randomBytes(32).toString("hex");
    const accessTokenHash = this.hashAccessToken(accessToken);

    const createTx = db.transaction(() => {
      db.prepare(`
        INSERT INTO orders (
          id, order_number, cart_id, customer_id, customer_email,
          customer_first_name, customer_last_name, customer_phone,
          shipping_address_json, subtotal, total, currency,
          status, payment_status, order_access_token_hash, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
      `).run(
        orderId,
        orderNumber,
        input.cartId || null,
        customerId,
        input.customer.email,
        input.customer.firstName || null,
        input.customer.lastName || null,
        input.customer.phone || null,
        JSON.stringify(input.shippingAddress),
        input.subtotal,
        input.total,
        input.currency || "NGN",
        "pending",
        "pending",
        accessTokenHash
      );

      const insertOrderItem = db.prepare(`
        INSERT INTO order_items (
          id, order_id, product_id, variant_id, product_name, variant_sku, quantity, unit_price, total_price
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      for (const item of input.items) {
        const itemId = `oi-${crypto.randomUUID()}`;
        const unitPrice = item.variant?.price !== undefined ? item.variant.price : item.product.retailPrice;
        const totalPrice = unitPrice * item.quantity;

        insertOrderItem.run(
          itemId,
          orderId,
          item.productId,
          item.variantId,
          item.product.publicName,
          item.variant?.sku || "SKU",
          item.quantity,
          unitPrice,
          totalPrice
        );
      }
    });

    createTx();

    return { ...this.findOrderById(orderId)!, accessToken };
  }

  public verifyOrderAccessToken(orderId: string, accessToken: string): boolean {
    if (!accessToken || typeof accessToken !== "string") return false;

    const row = db
      .prepare(`SELECT order_access_token_hash FROM orders WHERE id = ? AND ${legacyOrderOnly}`)
      .get(orderId) as { order_access_token_hash: string | null } | undefined;
    if (!row?.order_access_token_hash) return false;

    const expected = Buffer.from(row.order_access_token_hash, "hex");
    const provided = Buffer.from(this.hashAccessToken(accessToken), "hex");
    return expected.length === provided.length && crypto.timingSafeEqual(expected, provided);
  }

  public findOrderById(orderId: string): OrderRecord | null {
    const row = db.prepare(`SELECT * FROM orders WHERE id = ? AND ${legacyOrderOnly}`).get(orderId) as RawOrderRow | undefined;
    if (!row) return null;
    return this.mapRowToOrderRecord(row);
  }

  public findOrderByNumber(orderNumber: string): OrderRecord | null {
    const row = db.prepare(`SELECT * FROM orders WHERE order_number = ? AND ${legacyOrderOnly}`).get(orderNumber) as RawOrderRow | undefined;
    if (!row) return null;
    return this.mapRowToOrderRecord(row);
  }

  public findOrderByPaymentReference(reference: string): OrderRecord | null {
    const row = db.prepare(`SELECT * FROM orders WHERE payment_reference = ? AND ${legacyOrderOnly}`).get(reference) as RawOrderRow | undefined;
    if (!row) return null;
    return this.mapRowToOrderRecord(row);
  }

  public updateOrderStatus(
    orderId: string,
    status: string,
    paymentStatus?: string,
    paymentReference?: string
  ): boolean {
    let sql = "UPDATE orders SET status = ?, updated_at = datetime('now')";
    const params: (string | null)[] = [status];

    if (paymentStatus !== undefined) {
      sql += ", payment_status = ?";
      params.push(paymentStatus);
    }

    if (paymentReference !== undefined) {
      sql += ", payment_reference = ?";
      params.push(paymentReference);
    }

    sql += ` WHERE id = ? AND ${legacyOrderOnly}`;
    params.push(orderId);

    const result = db.prepare(sql).run(...params);
    return result.changes > 0;
  }

  private mapRowToOrderRecord(row: RawOrderRow): OrderRecord {
    const rawItems = db.prepare("SELECT * FROM order_items WHERE order_id = ?").all(row.id) as RawOrderItemRow[];

    const items: CartItem[] = rawItems.map((itemRow) => {
      const currentProduct = this.productRepo.findById(itemRow.product_id) || {
        id: itemRow.product_id,
        slug: "product",
        publicName: itemRow.product_name,
        publicDescription: "",
        category: "uncategorized",
        collections: [],
        images: [],
        variants: [],
        retailPrice: itemRow.unit_price,
        currency: "NGN",
        availability: "in_stock",
        tags: [],
      };

      const currentVariant = currentProduct.variants.find((v) => v.id === itemRow.variant_id) || {
        id: itemRow.variant_id,
        name: "Default",
        sku: itemRow.variant_sku,
        price: itemRow.unit_price,
        availability: "in_stock",
        options: {},
      };

      // Commercial facts belong to the recorded order line. Catalogue metadata
      // remains current enrichment, and must never reprice or rename history.
      const variant: ProductVariant = {
        ...currentVariant,
        sku: itemRow.variant_sku,
        price: itemRow.unit_price,
      };
      const product = {
        ...currentProduct,
        publicName: itemRow.product_name,
        retailPrice: itemRow.unit_price,
        variants: currentProduct.variants.map((entry) =>
          entry.id === itemRow.variant_id ? variant : entry
        ),
      };

      return {
        id: itemRow.id,
        productId: itemRow.product_id,
        variantId: itemRow.variant_id,
        quantity: itemRow.quantity,
        product,
        variant,
      };
    });

    return {
      id: row.id,
      orderNumber: row.order_number,
      cartId: row.cart_id || undefined,
      customerId: row.customer_id,
      customerEmail: row.customer_email,
      customerFirstName: row.customer_first_name || undefined,
      customerLastName: row.customer_last_name || undefined,
      customerPhone: row.customer_phone || undefined,
      shippingAddress: JSON.parse(row.shipping_address_json || "{}"),
      items,
      subtotal: row.subtotal,
      total: row.total,
      status: row.status as OrderRecord["status"],
      paymentStatus: row.payment_status as OrderRecord["paymentStatus"],
      paymentReference: row.payment_reference || undefined,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}
