import type { ProductAvailability } from "@/types/commerce";

export const LOW_STOCK_THRESHOLD = 3;
export const OUT_OF_STOCK_THRESHOLD = 0;

export interface InventoryValidationResult {
  isAvailable: boolean;
  effectiveAvailability: ProductAvailability;
  remainingStock: number;
  reason?: string;
}

/**
 * Validates requested item quantity against inventory rules and enforces stock transition invariants.
 *
 * Invariants:
 * - Stock <= 0 transitions immediately to 'out_of_stock' and blocks ordering.
 * - Stock <= 3 transitions to 'low_stock' and flags urgency warning.
 * - Requested quantity exceeding available stock is rejected.
 */
export function validateInventoryGuard(
  currentStock: number,
  requestedQuantity = 1,
  allowPreorder = false
): InventoryValidationResult {
  if (currentStock <= OUT_OF_STOCK_THRESHOLD) {
    if (allowPreorder) {
      return {
        isAvailable: true,
        effectiveAvailability: "preorder",
        remainingStock: 0,
      };
    }
    return {
      isAvailable: false,
      effectiveAvailability: "out_of_stock",
      remainingStock: 0,
      reason: "Item is sold out and unavailable for purchase",
    };
  }

  if (requestedQuantity > currentStock) {
    return {
      isAvailable: false,
      effectiveAvailability: currentStock <= LOW_STOCK_THRESHOLD ? "low_stock" : "in_stock",
      remainingStock: currentStock,
      reason: `Only ${currentStock} unit(s) available in stock`,
    };
  }

  const effectiveAvailability: ProductAvailability =
    currentStock <= LOW_STOCK_THRESHOLD ? "low_stock" : "in_stock";

  return {
    isAvailable: true,
    effectiveAvailability,
    remainingStock: currentStock - requestedQuantity,
  };
}

/**
 * Determine the canonical availability status string based on numeric stock count.
 */
export function determineAvailability(stockCount: number, isPreorder = false): ProductAvailability {
  if (stockCount <= OUT_OF_STOCK_THRESHOLD) {
    return isPreorder ? "preorder" : "out_of_stock";
  }
  if (stockCount <= LOW_STOCK_THRESHOLD) {
    return "low_stock";
  }
  return "in_stock";
}
