import { db } from "../db/client";
import { OrderRepository } from "../db/repositories/order.repository";
import { PaymentRepository } from "../db/repositories/payment.repository";
import { CartRepository } from "../db/repositories/cart.repository";
import { PublicError } from "@/lib/errors/public-error";
import crypto from "crypto";

export interface PaymentInitializationParams {
  orderId: string;
  orderNumber?: string;
  email: string;
  amountInKobo: number;
  currency?: "NGN";
  callbackUrl?: string;
}

export interface PaymentInitializationResult {
  authorizationUrl: string;
  accessCode: string;
  reference: string;
  status: "payment_pending";
}

export interface PaymentVerificationResult {
  reference: string;
  orderId: string;
  status: "paid" | "failed";
  gatewayResponse: string;
  amountInKobo: number;
  paidAt?: string;
}

export interface PaymentSimulationOptions {
  reference: string;
  scenario: "success" | "failed_insufficient_funds" | "failed_declined" | "timeout";
}

export interface IPaystackProvider {
  initializeTransaction(params: PaymentInitializationParams): Promise<PaymentInitializationResult>;
  verifyTransaction(reference: string): Promise<PaymentVerificationResult>;
  simulateCallback(options: PaymentSimulationOptions): Promise<PaymentVerificationResult>;
}

export class MockPaystackProvider implements IPaystackProvider {
  private orderRepo = new OrderRepository();
  private paymentRepo = new PaymentRepository();
  private cartRepo = new CartRepository();

  public generateReference(): string {
    const timestamp = Math.floor(Date.now() / 1000);
    const hex = crypto.randomBytes(4).toString("hex").toUpperCase();
    return `PAY-DB-${timestamp}-${hex}`;
  }

  public async initializeTransaction(
    params: PaymentInitializationParams
  ): Promise<PaymentInitializationResult> {
    return db.transaction((): PaymentInitializationResult => {
      const order = this.orderRepo.findOrderById(params.orderId);
      if (!order) {
        throw new Error(`Order with ID '${params.orderId}' not found.`);
      }

      if (!Number.isSafeInteger(params.amountInKobo) || params.amountInKobo <= 0) {
        throw new PublicError("Payment amount must be a positive integer.");
      }

      const expectedAmountInKobo = order.total * 100;
      if (params.amountInKobo !== expectedAmountInKobo) {
        throw new PublicError("Payment amount does not match the current order total.");
      }

      if (params.email.trim().toLowerCase() !== order.customerEmail.trim().toLowerCase()) {
        throw new PublicError("Payment email does not match the order email.");
      }

      if (order.paymentStatus === "paid") {
        throw new PublicError("This order has already been paid.");
      }

      const reference = this.generateReference();

      // Store in payment repository
      const payment = this.paymentRepo.createPaymentRecord({
        orderId: params.orderId,
        reference,
        amountInKobo: params.amountInKobo,
        currency: params.currency || "NGN",
        status: "pending",
      });

      if (!payment) {
        throw new Error("Payment record could not be created.");
      }

      // Update order status to payment_pending and record reference
      if (!this.orderRepo.updateOrderStatus(params.orderId, order.status, "payment_pending", reference)) {
        throw new Error("Order payment status could not be updated.");
      }

      const authorizationUrl = `/checkout/paystack-mock?reference=${reference}`;
      const accessCode = `ac_mock_${reference}`;

      return {
        authorizationUrl,
        accessCode,
        reference,
        status: "payment_pending",
      };
    })();
  }

  public async simulateCallback(
    options: PaymentSimulationOptions
  ): Promise<PaymentVerificationResult> {
    return db.transaction((): PaymentVerificationResult => {
      const payment = this.paymentRepo.findByReference(options.reference);
      if (!payment) {
        throw new Error(`Payment record with reference '${options.reference}' not found.`);
      }

      const order = this.orderRepo.findOrderById(payment.orderId);
      if (!order) {
        throw new Error(`Order with ID '${payment.orderId}' not found.`);
      }

      if (options.scenario === "success") {
        const paidAt = new Date().toISOString();
        const gatewayResponse = "Successful";

        const updatedPayment = this.paymentRepo.updatePaymentStatus(options.reference, "paid", gatewayResponse, paidAt);
        if (
          !updatedPayment || updatedPayment.status !== "paid" ||
          updatedPayment.gatewayResponse !== gatewayResponse || updatedPayment.paidAt !== paidAt
        ) {
          throw new Error("Payment status could not be updated.");
        }
        if (!this.orderRepo.updateOrderStatus(order.id, "processing", "paid", options.reference)) {
          throw new Error("Order payment status could not be updated.");
        }

        // Clear cart upon paid status
        if (order.cartId) {
          this.cartRepo.clearCart(order.cartId);
          // clearCart returns void; verify its promised effect before committing.
          if (db.prepare("SELECT 1 FROM cart_items WHERE cart_id = ? LIMIT 1").get(order.cartId)) {
            throw new Error("Order cart could not be cleared.");
          }
        }

        return {
          reference: options.reference,
          orderId: order.id,
          status: "paid",
          gatewayResponse,
          amountInKobo: payment.amountInKobo,
          paidAt,
        };
      } else {
        let gatewayResponse = "Transaction failed";
        if (options.scenario === "failed_insufficient_funds") {
          gatewayResponse = "Insufficient funds";
        } else if (options.scenario === "failed_declined") {
          gatewayResponse = "Declined by issuing bank";
        } else if (options.scenario === "timeout") {
          gatewayResponse = "Transaction timed out";
        }

        const updatedPayment = this.paymentRepo.updatePaymentStatus(options.reference, "failed", gatewayResponse);
        if (
          !updatedPayment || updatedPayment.status !== "failed" ||
          updatedPayment.gatewayResponse !== gatewayResponse
        ) {
          throw new Error("Payment status could not be updated.");
        }
        if (!this.orderRepo.updateOrderStatus(order.id, "pending", "failed", options.reference)) {
          throw new Error("Order payment status could not be updated.");
        }

        return {
          reference: options.reference,
          orderId: order.id,
          status: "failed",
          gatewayResponse,
          amountInKobo: payment.amountInKobo,
        };
      }
    })();
  }

  public async verifyTransaction(reference: string): Promise<PaymentVerificationResult> {
    let payment = this.paymentRepo.findByReference(reference);
    if (!payment) {
      // If payment record not found by reference directly, try order repo lookup
      const order = this.orderRepo.findOrderByPaymentReference(reference);
      if (!order) {
        throw new Error(`Transaction reference '${reference}' not found.`);
      }
      payment = this.paymentRepo.findByOrderId(order.id);
      if (!payment) {
        throw new Error(`Transaction reference '${reference}' has no payment record.`);
      }
    }

    // Default pending verification to auto success if not explicitly failed
    if (payment.status === "pending") {
      return this.simulateCallback({ reference, scenario: "success" });
    }

    return {
      reference: payment.reference,
      orderId: payment.orderId,
      status: payment.status === "paid" ? "paid" : "failed",
      gatewayResponse: payment.gatewayResponse || (payment.status === "paid" ? "Successful" : "Failed"),
      amountInKobo: payment.amountInKobo,
      paidAt: payment.paidAt,
    };
  }
}
