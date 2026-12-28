import { NextResponse } from "next/server";
import { MockPaystackProvider } from "@/lib/services/paystack.service";
import {
  parseMockPaymentRequest,
  type MockPaymentErrorResponse,
  type MockPaymentFailureResponse,
  type MockPaymentSuccessResponse,
} from "@/lib/payments/mock-payment";
import { PublicError, toSafeErrorLogCode } from "@/lib/errors/public-error";
import { withSecurityHeaders, limitRequestBody } from "@/lib/api/security";
import { isMockPaymentModeEnabled } from "@/lib/payments/payment-mode";

const paystackProvider = new MockPaystackProvider();

export async function POST(request: Request) {
  if (!isMockPaymentModeEnabled()) {
    return withSecurityHeaders(
      NextResponse.json(
        { status: "error", error: "The mock payment endpoint is disabled outside local verification." },
        { status: 404 }
      )
    );
  }

  try {
    const boundedRequest = await limitRequestBody(request);
    if (!boundedRequest) {
      return withSecurityHeaders(
        NextResponse.json(
          { status: "error", error: "Request payload exceeds 1MB limit." },
          { status: 413 }
        )
      );
    }

    const parsed = parseMockPaymentRequest(await boundedRequest.json());
    if (!parsed.success) {
      const response: MockPaymentErrorResponse = {
        status: "error",
        error: parsed.error,
      };
      return withSecurityHeaders(NextResponse.json(response, { status: 400 }));
    }

    const { orderId, email, amount, scenario } = parsed.data;

    // 1. Initialize transaction in DB (creates payment, updates order to payment_pending)
    const initResult = await paystackProvider.initializeTransaction({
      orderId,
      email,
      amountInKobo: amount,
    });

    // 2. Simulate callback immediately based on scenario (updates payment and order to paid/failed)
    const payResult = await paystackProvider.simulateCallback({
      reference: initResult.reference,
      scenario: scenario === "failed" ? "failed_declined" : "success",
    });

    if (payResult.status === "paid") {
      console.info("[MOCK PAYSTACK] Simulated success");
      const response: MockPaymentSuccessResponse = {
        status: "success",
        reference: payResult.reference,
        orderId: payResult.orderId,
        message: "Payment successful (simulated)",
      };
      return withSecurityHeaders(NextResponse.json(response));
    } else {
      console.info("[MOCK PAYSTACK] Simulated failure");
      const response: MockPaymentFailureResponse = {
        status: "failed",
        reference: payResult.reference,
        orderId: payResult.orderId,
        message: "Simulated payment failure — card declined. Please try another card.",
      };
      return withSecurityHeaders(NextResponse.json(response));
    }
  } catch (error: unknown) {
    console.error("[MOCK PAYSTACK] Error:", toSafeErrorLogCode(error));
    const response: MockPaymentErrorResponse = {
      status: "error",
      error: error instanceof PublicError
        ? error.message
        : "The local payment simulation could not be completed.",
    };
    return withSecurityHeaders(NextResponse.json(response, { status: error instanceof PublicError ? 400 : 500 }));
  }
}
