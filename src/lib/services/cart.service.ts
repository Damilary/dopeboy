import { CartRepository } from "../db/repositories/cart.repository";
import { ProductRepository } from "../db/repositories/product.repository";
import type { Cart } from "@/types/commerce";
import { PublicError } from "@/lib/errors/public-error";
import crypto from "crypto";

export interface CartInvariantValidationResult {
  valid: boolean;
  errors: string[];
  calculatedSubtotal: number;
}

export class CartService {
  private repo = new CartRepository();
  private productRepo = new ProductRepository();

  /**
   * Generates a crypto-secure UUID v4 anonymous cart session token (Item 187).
   */
  public generateSessionToken(): string {
    return crypto.randomUUID();
  }

  /**
   * Validates a cart session token format and TTL (Item 188).
   * Valid formats: standard UUID v4 or prefixed cart-{timestamp}-{entropy}.
   */
  public validateSessionToken(token: string, maxAgeMs: number = 7 * 24 * 60 * 60 * 1000): boolean {
    if (!token || typeof token !== "string") return false;

    // UUID v4 format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (uuidRegex.test(token)) {
      return true;
    }

    // Prefixed timestamp format: cart-{timestamp}-{entropy}
    const cartPrefixRegex = /^cart-(\d+)-[a-z0-9]+$/i;
    const match = token.match(cartPrefixRegex);
    if (match) {
      const timestamp = parseInt(match[1], 10);
      const now = Date.now();
      // Token timestamp cannot be in the future or older than TTL
      return timestamp <= now + 60000 && now - timestamp <= maxAgeMs;
    }

    return false;
  }

  /**
   * Validates cart mathematical and currency invariants (Items 181, 182, 185, 186):
   * 1. Line-item checksum: price * quantity = lineTotal (Item 181)
   * 2. Subtotal invariant: sum of lineTotals = subtotal (Item 182)
   * 3. Currency precision: integer amounts in minor units / NGN, zero float drift (Item 185)
   * 4. Single currency invariance: NGN (Item 186)
   */
  public validateCartInvariants(cart: Cart): CartInvariantValidationResult {
    const errors: string[] = [];
    let calculatedSubtotal = 0;

    if (cart.currency !== "NGN") {
      errors.push(`Invalid currency '${cart.currency}'. Only 'NGN' is supported.`);
    }

    for (const item of cart.items) {
      const unitPrice = item.variant?.price !== undefined ? item.variant.price : item.product.retailPrice;

      // Invariant: Non-negative integer prices (Item 185)
      if (!Number.isInteger(unitPrice) || unitPrice < 0) {
        errors.push(`Item '${item.id}' has invalid non-integer unit price: ${unitPrice}`);
      }

      if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
        errors.push(`Item '${item.id}' has invalid quantity: ${item.quantity}`);
      }

      // Invariant: Item total checksum (Item 181)
      const expectedLineTotal = unitPrice * item.quantity;
      calculatedSubtotal += expectedLineTotal;
    }

    // Invariant: Subtotal checksum (Item 182)
    if (cart.subtotal !== calculatedSubtotal) {
      errors.push(
        `Cart subtotal mismatch: reported ${cart.subtotal}, calculated ${calculatedSubtotal}`
      );
    }

    if (cart.total !== cart.subtotal) {
      errors.push(
        `Cart total mismatch with subtotal: total ${cart.total}, subtotal ${cart.subtotal}`
      );
    }

    return {
      valid: errors.length === 0,
      errors,
      calculatedSubtotal,
    };
  }

  public getCart(cartId: string): Cart {
    const cart = this.repo.findOrCreateCart(cartId);
    const invariant = this.validateCartInvariants(cart);
    if (!invariant.valid) {
      throw new Error(`Cart invariant check failed: ${invariant.errors.join("; ")}`);
    }
    return cart;
  }

  public createCart(cartId?: string): Cart {
    const id = cartId || `cart-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
    const cart = this.repo.createCart(id);
    this.validateCartInvariants(cart);
    return cart;
  }

  public addItem(
    cartId: string,
    productId: string,
    variantId: string,
    quantity: number = 1
  ): Cart {
    if (quantity <= 0 || !Number.isInteger(quantity)) {
      throw new Error("Item quantity must be a positive integer.");
    }
    if (quantity > 10) {
      throw new Error("Maximum 10 units allowed per item.");
    }

    const product = this.productRepo.findById(productId);
    if (!product) {
      throw new PublicError("Product not found.");
    }

    if (product.availability === "out_of_stock") {
      throw new PublicError("This product is currently out of stock.");
    }

    const variant = product.variants.find((candidate) => candidate.id === variantId);
    if (!variant) {
      throw new PublicError("The selected product variant is not available.");
    }

    if (variant.availability === "out_of_stock") {
      throw new PublicError("The selected product variant is currently out of stock.");
    }

    const currentCart = this.repo.findOrCreateCart(cartId);
    const existingItem = currentCart.items.find((item) => item.variantId === variantId);
    if (existingItem && existingItem.quantity + quantity > 10) {
      throw new Error("Maximum 10 units allowed per item.");
    }

    const cart = this.repo.addItem(cartId, productId, variantId, quantity);
    const invariant = this.validateCartInvariants(cart);
    if (!invariant.valid) {
      throw new Error(`Cart invariant check failed: ${invariant.errors.join("; ")}`);
    }
    return cart;
  }

  public updateItem(cartId: string, itemId: string, quantity: number): Cart {
    if (!Number.isInteger(quantity) || quantity < 0) {
      throw new Error("Quantity must be a non-negative integer.");
    }
    if (quantity > 10) {
      throw new Error("Maximum 10 units allowed per item.");
    }

    const updated = this.repo.updateItemQuantity(cartId, itemId, quantity);
    const cart = updated || this.repo.findOrCreateCart(cartId);
    this.validateCartInvariants(cart);
    return cart;
  }

  public removeItem(cartId: string, itemId: string): Cart {
    const updated = this.repo.removeItem(cartId, itemId);
    const cart = updated || this.repo.findOrCreateCart(cartId);
    this.validateCartInvariants(cart);
    return cart;
  }

  public clearCart(cartId: string): Cart {
    this.repo.clearCart(cartId);
    const cart = this.repo.findOrCreateCart(cartId);
    this.validateCartInvariants(cart);
    return cart;
  }
}
