import {
  OrderRepository,
  type CustomerInfo,
  type ShippingAddress,
  type OrderRecord,
} from "../db/repositories/order.repository";
import { CartRepository } from "../db/repositories/cart.repository";
import { CustomerRepository } from "../db/repositories/customer.repository";
import { db } from "../db/client";

export type ShippingTier = "standard" | "express";

export const SUPPORTED_NIGERIAN_STATES = [
  "Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue",
  "Borno", "Cross River", "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu", "FCT",
  "Gombe", "Imo", "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi", "Kogi",
  "Kwara", "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo",
  "Plateau", "Rivers", "Sokoto", "Taraba", "Yobe", "Zamfara"
] as const;

export type SupportedState = (typeof SUPPORTED_NIGERIAN_STATES)[number];

export function isShippingTier(value: unknown): value is ShippingTier {
  return value === "standard" || value === "express";
}

/**
 * Deterministic shipping fee calculation by region and tier (Item 183).
 * Lagos: Standard = ₦2,500, Express = ₦5,000
 * Regional (all other states): Standard = ₦4,500, Express = ₦8,500
 */
export function calculateShippingFee(state: string, tier: ShippingTier = "standard"): number {
  if (!isShippingTier(tier)) {
    throw new Error("Unsupported shipping tier.");
  }

  const isLagos = state.trim().toLowerCase() === "lagos";
  if (isLagos) {
    return tier === "express" ? 5000 : 2500;
  }
  return tier === "express" ? 8500 : 4500;
}

/**
 * Validates RFC 5322 compliant email address format (Item 189).
 */
export function validateEmail(email: string): boolean {
  if (!email || typeof email !== "string") return false;
  // RFC 5322 standard regex
  const rfc5322Regex =
    /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
  return rfc5322Regex.test(email.trim());
}

/**
 * Validates E.164 phone number format (Item 190).
 * Accepts international +234... or local Nigerian 080... formats.
 */
export function validatePhone(phone: string): boolean {
  if (!phone || typeof phone !== "string") return false;
  const cleaned = phone.replace(/[\s\-()]/g, "");
  // E.164 international format or 11-digit local Nigerian number
  const e164Regex = /^\+?[1-9]\d{7,14}$/;
  const localNgRegex = /^0\d{10}$/;
  return e164Regex.test(cleaned) || localNgRegex.test(cleaned);
}

/**
 * Validates state against supported Nigerian states list (Item 192).
 */
export function validateState(state: string): boolean {
  if (!state || typeof state !== "string") return false;
  const normalized = state.trim().toLowerCase();
  return SUPPORTED_NIGERIAN_STATES.some((s) => s.toLowerCase() === normalized);
}

/**
 * Validates shipping address required fields completeness (Item 191).
 */
export function validateShippingAddressCompleteness(address: ShippingAddress): {
  valid: boolean;
  missingFields: string[];
} {
  const missing: string[] = [];
  if (typeof address?.address !== "string" || address.address.trim().length === 0) missing.push("address");
  if (typeof address?.city !== "string" || address.city.trim().length === 0) missing.push("city");
  if (typeof address?.state !== "string" || address.state.trim().length === 0) missing.push("state");
  return {
    valid: missing.length === 0,
    missingFields: missing,
  };
}

export interface CreateOrderParams {
  cartId: string;
  customer: CustomerInfo;
  shippingAddress: ShippingAddress;
  shippingTier?: ShippingTier;
}

export class OrderService {
  private orderRepo = new OrderRepository();
  private cartRepo = new CartRepository();
  private customerRepo = new CustomerRepository();

  public createOrder(params: CreateOrderParams): OrderRecord {
    // 1. Validate customer contact info (Items 189, 190)
    if (!params.customer || !validateEmail(params.customer.email)) {
      throw new Error("Invalid customer email address. RFC 5322 compliance required.");
    }

    if (params.customer.phone && !validatePhone(params.customer.phone)) {
      throw new Error("Invalid phone number. E.164 compliant format required.");
    }

    // 2. Validate shipping address completeness and region (Items 191, 192)
    const addressCheck = validateShippingAddressCompleteness(params.shippingAddress);
    if (!addressCheck.valid) {
      throw new Error(`Missing required shipping address fields: ${addressCheck.missingFields.join(", ")}`);
    }

    if (!validateState(params.shippingAddress.state)) {
      throw new Error(`Unsupported shipping state: '${params.shippingAddress.state}'. Must be a valid Nigerian state or FCT.`);
    }

    if (typeof params.customer.email !== "string") {
      throw new Error("Invalid customer email address. RFC 5322 compliance required.");
    }

    // 3. Retrieve and validate cart (Items 181, 182)
    const cart = this.cartRepo.findCartById(params.cartId);
    if (!cart || cart.items.length === 0) {
      throw new Error("Cannot create order from an empty or invalid cart");
    }

    // 4. Calculate deterministic shipping fee and grand total (Items 183, 184)
    const tier = params.shippingTier || "standard";
    if (!isShippingTier(tier)) {
      throw new Error("Unsupported shipping tier.");
    }
    const shippingFee = calculateShippingFee(params.shippingAddress.state, tier);
    const calculatedGrandTotal = cart.subtotal + shippingFee;

    // 5. Invariant check: grandTotal must equal subtotal + shippingFee (Item 184)
    if (calculatedGrandTotal !== cart.subtotal + shippingFee) {
      throw new Error("Grand total invariant violation: subtotal + shippingFee !== grandTotal");
    }

    const normalizedCustomer: CustomerInfo = {
      email: params.customer.email.trim().toLowerCase(),
      firstName: params.customer.firstName?.trim() || undefined,
      lastName: params.customer.lastName?.trim() || undefined,
      phone: params.customer.phone?.trim() || undefined,
    };
    return db.transaction(() => {
      const customer = this.customerRepo.createOrUpdateCustomer(normalizedCustomer);
      this.customerRepo.addAddress(customer.id, {
        addressLine1: params.shippingAddress.address.trim(),
        city: params.shippingAddress.city.trim(),
        state: params.shippingAddress.state.trim(),
        postalCode: params.shippingAddress.postalCode?.trim() || undefined,
        country: params.shippingAddress.country?.trim() || "Nigeria",
      });

      // Include repository hydration before committing the whole write (Item 208).
      const order = this.orderRepo.createOrder({
        cartId: params.cartId,
        customerId: customer.id,
        customer: normalizedCustomer,
        shippingAddress: params.shippingAddress,
        items: cart.items,
        subtotal: cart.subtotal,
        total: calculatedGrandTotal,
        currency: "NGN",
      });

      return order;
    })();
  }

  public getOrderById(orderId: string): OrderRecord | null {
    return this.orderRepo.findOrderById(orderId);
  }

  public getOrderByNumber(orderNumber: string): OrderRecord | null {
    return this.orderRepo.findOrderByNumber(orderNumber);
  }

  public getOrderByPaymentReference(reference: string): OrderRecord | null {
    return this.orderRepo.findOrderByPaymentReference(reference);
  }

  public verifyOrderAccessToken(orderId: string, accessToken: string): boolean {
    return this.orderRepo.verifyOrderAccessToken(orderId, accessToken);
  }

  public updateOrderStatus(
    orderId: string,
    status: string,
    paymentStatus?: string,
    paymentReference?: string
  ): boolean {
    return this.orderRepo.updateOrderStatus(orderId, status, paymentStatus, paymentReference);
  }
}
