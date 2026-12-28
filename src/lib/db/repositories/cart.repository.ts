import { db } from "../client";
import { ProductRepository } from "./product.repository";
import type { Cart, CartItem, ProductVariant } from "@/types/commerce";

interface RawCartItemRow {
  id: string;
  cart_id: string;
  product_id: string;
  variant_id: string;
  quantity: number;
}

export class CartRepository {
  private productRepo = new ProductRepository();

  public findCartById(cartId: string): Cart | null {
    const cartRow = db.prepare("SELECT id FROM carts WHERE id = ?").get(cartId) as { id: string } | undefined;
    if (!cartRow) return null;

    const itemRows = db
      .prepare(`
        SELECT id, cart_id, product_id, variant_id, quantity
        FROM cart_items
        WHERE cart_id = ?
        ORDER BY created_at ASC
      `)
      .all(cartId) as RawCartItemRow[];

    const items: CartItem[] = [];
    let subtotal = 0;

    for (const itemRow of itemRows) {
      const product = this.productRepo.findById(itemRow.product_id);
      if (!product) continue;

      const variant = product.variants.find((v) => v.id === itemRow.variant_id) || {
        id: itemRow.variant_id,
        name: "Standard",
        sku: "UNKNOWN",
        availability: "in_stock",
        options: {},
      };

      const unitPrice = variant.price !== undefined ? variant.price : product.retailPrice;
      subtotal += unitPrice * itemRow.quantity;

      items.push({
        id: itemRow.id,
        productId: itemRow.product_id,
        variantId: itemRow.variant_id,
        quantity: itemRow.quantity,
        product,
        variant: variant as ProductVariant,
      });
    }

    return {
      id: cartId,
      items,
      subtotal,
      total: subtotal,
      currency: "NGN",
    };
  }

  public createCart(cartId: string): Cart {
    db.prepare(`
      INSERT OR IGNORE INTO carts (id, created_at, updated_at)
      VALUES (?, datetime('now'), datetime('now'))
    `).run(cartId);

    return (
      this.findCartById(cartId) || {
        id: cartId,
        items: [],
        subtotal: 0,
        total: 0,
        currency: "NGN",
      }
    );
  }

  public findOrCreateCart(cartId: string): Cart {
    const existing = this.findCartById(cartId);
    if (existing) return existing;
    return this.createCart(cartId);
  }

  public addItem(
    cartId: string,
    productId: string,
    variantId: string,
    quantity: number = 1
  ): Cart {
    this.findOrCreateCart(cartId);

    // Check if (cartId, variantId) unique row already exists
    const existingItem = db
      .prepare("SELECT id, quantity FROM cart_items WHERE cart_id = ? AND variant_id = ?")
      .get(cartId, variantId) as { id: string; quantity: number } | undefined;

    if (existingItem) {
      const newQty = existingItem.quantity + quantity;
      db.prepare(`
        UPDATE cart_items
        SET quantity = ?, updated_at = datetime('now')
        WHERE id = ?
      `).run(newQty, existingItem.id);
    } else {
      const itemId = `ci-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      db.prepare(`
        INSERT INTO cart_items (id, cart_id, product_id, variant_id, quantity, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, datetime('now'), datetime('now'))
      `).run(itemId, cartId, productId, variantId, quantity);
    }

    return this.findCartById(cartId)!;
  }

  public updateItemQuantity(cartId: string, itemId: string, quantity: number): Cart | null {
    if (quantity <= 0) {
      this.removeItem(cartId, itemId);
    } else {
      db.prepare(`
        UPDATE cart_items
        SET quantity = ?, updated_at = datetime('now')
        WHERE id = ? AND cart_id = ?
      `).run(quantity, itemId, cartId);
    }
    return this.findCartById(cartId);
  }

  public removeItem(cartId: string, itemId: string): Cart | null {
    db.prepare("DELETE FROM cart_items WHERE id = ? AND cart_id = ?").run(itemId, cartId);
    return this.findCartById(cartId);
  }

  public clearCart(cartId: string): void {
    db.prepare("DELETE FROM cart_items WHERE cart_id = ?").run(cartId);
  }
}
