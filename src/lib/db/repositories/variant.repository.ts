import { db } from "../client";
import type { ProductVariant, ProductAvailability } from "@/types/commerce";

interface RawVariantRow {
  id: string;
  product_id: string;
  name: string;
  sku: string;
  price: number | null;
  availability: string;
  options_json: string;
}

export class VariantRepository {
  private mapRowToVariant(row: RawVariantRow): ProductVariant {
    let options: { size?: string; color?: string; style?: string } = {};
    try {
      options = JSON.parse(row.options_json || "{}");
    } catch {
      options = {};
    }

    return {
      id: row.id,
      name: row.name,
      sku: row.sku,
      price: row.price !== null ? row.price : undefined,
      availability: row.availability as ProductAvailability,
      options,
    };
  }

  public findById(variantId: string): ProductVariant | null {
    const row = db
      .prepare("SELECT id, product_id, name, sku, price, availability, options_json FROM product_variants WHERE id = ?")
      .get(variantId) as RawVariantRow | undefined;

    if (!row) return null;
    return this.mapRowToVariant(row);
  }

  public findBySku(sku: string): ProductVariant | null {
    const row = db
      .prepare("SELECT id, product_id, name, sku, price, availability, options_json FROM product_variants WHERE sku = ?")
      .get(sku) as RawVariantRow | undefined;

    if (!row) return null;
    return this.mapRowToVariant(row);
  }

  public findByProductId(productId: string): ProductVariant[] {
    const rows = db
      .prepare(
        "SELECT id, product_id, name, sku, price, availability, options_json FROM product_variants WHERE product_id = ? ORDER BY id ASC"
      )
      .all(productId) as RawVariantRow[];

    return rows.map((r) => this.mapRowToVariant(r));
  }

  public checkAvailability(variantId: string, requestedQuantity = 1): { isAvailable: boolean; availability: ProductAvailability } {
    const variant = this.findById(variantId);
    if (!variant) {
      return { isAvailable: false, availability: "out_of_stock" };
    }

    if (variant.availability === "out_of_stock") {
      return { isAvailable: false, availability: "out_of_stock" };
    }

    // Check active reservations
    const reservedRow = db
      .prepare(
        "SELECT COALESCE(SUM(quantity), 0) as reserved FROM inventory_reservations WHERE variant_id = ? AND status = 'active' AND expires_at > datetime('now')"
      )
      .get(variantId) as { reserved: number } | undefined;

    const reservedCount = reservedRow?.reserved || 0;
    // Default virtual pool is 10 for in_stock, 2 for low_stock
    const basePool = variant.availability === "low_stock" ? 2 : 10;
    const remaining = Math.max(0, basePool - reservedCount);

    return {
      isAvailable: remaining >= requestedQuantity,
      availability: variant.availability,
    };
  }

  public updateAvailability(variantId: string, availability: ProductAvailability): boolean {
    const result = db
      .prepare("UPDATE product_variants SET availability = ? WHERE id = ?")
      .run(availability, variantId);

    return result.changes > 0;
  }
}
