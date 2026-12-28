import { db } from "../client";
import crypto from "crypto";

export interface InventoryReservation {
  id: string;
  variantId: string;
  quantity: number;
  cartId?: string;
  orderId?: string;
  status: "active" | "confirmed" | "released" | "expired";
  expiresAt: string;
  createdAt: string;
}

interface RawReservationRow {
  id: string;
  variant_id: string;
  quantity: number;
  cart_id: string | null;
  order_id: string | null;
  status: string;
  expires_at: string;
  created_at: string;
}

export class InventoryRepository {
  private mapRow(row: RawReservationRow): InventoryReservation {
    return {
      id: row.id,
      variantId: row.variant_id,
      quantity: row.quantity,
      cartId: row.cart_id || undefined,
      orderId: row.order_id || undefined,
      status: row.status as InventoryReservation["status"],
      expiresAt: row.expires_at,
      createdAt: row.created_at,
    };
  }

  public reserveInventory(
    variantId: string,
    quantity: number,
    cartId?: string,
    ttlMinutes = 15
  ): InventoryReservation {
    const id = `res-${crypto.randomUUID()}`;
    const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000).toISOString();

    db.prepare(`
      INSERT INTO inventory_reservations (id, variant_id, quantity, cart_id, status, expires_at)
      VALUES (?, ?, ?, ?, 'active', ?)
    `).run(id, variantId, quantity, cartId || null, expiresAt);

    return {
      id,
      variantId,
      quantity,
      cartId,
      status: "active",
      expiresAt,
      createdAt: new Date().toISOString(),
    };
  }

  public findReservationById(id: string): InventoryReservation | null {
    const row = db
      .prepare("SELECT * FROM inventory_reservations WHERE id = ?")
      .get(id) as RawReservationRow | undefined;

    if (!row) return null;
    return this.mapRow(row);
  }

  public confirmReservation(id: string, orderId: string): boolean {
    const result = db
      .prepare("UPDATE inventory_reservations SET status = 'confirmed', order_id = ? WHERE id = ? AND status = 'active'")
      .run(orderId, id);

    return result.changes > 0;
  }

  public releaseReservation(id: string): boolean {
    const result = db
      .prepare("UPDATE inventory_reservations SET status = 'released' WHERE id = ? AND status = 'active'")
      .run(id);

    return result.changes > 0;
  }

  public releaseCartReservations(cartId: string): number {
    const result = db
      .prepare("UPDATE inventory_reservations SET status = 'released' WHERE cart_id = ? AND status = 'active'")
      .run(cartId);

    return result.changes;
  }

  public cleanExpiredReservations(): number {
    const result = db
      .prepare("UPDATE inventory_reservations SET status = 'expired' WHERE status = 'active' AND expires_at <= datetime('now')")
      .run();

    return result.changes;
  }
}
