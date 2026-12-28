import { NextResponse } from "next/server";
import { MockPaystackProvider } from "@/lib/services/paystack.service";
import { withSecurityHeaders, limitRequestBody } from "@/lib/api/security";
import { toPublicErrorMessage, toSafeErrorLogCode } from "@/lib/errors/public-error";
import { isMockPaymentModeEnabled } from "@/lib/payments/payment-mode";

const paystackProvider = new MockPaystackProvider();

// Idempotency store for processed webhook events (Item 198)
const processedWebhookEvents = new Set<string>();

export async function POST(request: Request) {
  if (!isMockPaymentModeEnabled()) {
    return withSecurityHeaders(
      NextResponse.json(
        {
          success: false,
          error: {
            code: "MOCK_PAYMENT_DISABLED",
            message: "The simulated payment webhook is disabled outside local verification.",
          },
        },
        { status: 404 }
      )
    );
  }

  try {
    const boundedRequest = await limitRequestBody(request);
    if (!boundedRequest) {
      return withSecurityHeaders(
        NextResponse.json(
          { success: false, error: { code: "PAYLOAD_TOO_LARGE", message: "Payload exceeds 1MB limit." } },
          { status: 413 }
        )
      );
    }

    // ----------------------------------------------------------------------
    // SIMULATION BANNER: DO NOT USE IN PRODUCTION (Items 042, 043, 210)
    // This route is a mock implementation of a Paystack webhook for local 
    // and staging verification. It explicitly rejects live payloads.
    // ----------------------------------------------------------------------

    const signature = request.headers.get("x-paystack-signature");
    if (!signature) {
      console.warn("[MOCK WEBHOOK] Rejected payload: Missing signature");
      return withSecurityHeaders(
        NextResponse.json(
          { success: false, message: "Unauthorized: Missing signature" },
          { status: 401 }
        )
      );
    }

    const isMockSignature = signature === "mock-signature-dopeboy-test";
    
    if (!isMockSignature) {
      console.warn("[MOCK WEBHOOK] Rejected payload: Invalid signature. This endpoint does not accept live payloads.");
      return withSecurityHeaders(
        NextResponse.json(
          { success: false, message: "Unauthorized: Invalid mock signature" },
          { status: 401 }
        )
      );
    }

    const body = await boundedRequest.json();
    const event = body.event || "charge.success";
    const data = body.data || {};
    const reference = data.reference;

    if (!reference) {
      return withSecurityHeaders(
        NextResponse.json(
          {
            success: false,
            error: {
              code: "BAD_REQUEST",
              message: "Missing transaction reference in webhook payload",
            },
          },
          { status: 400 }
        )
      );
    }

    // Idempotency check: duplicate event suppression (Item 198)
    const idempotencyKey = body.id || `${event}:${reference}`;
    if (processedWebhookEvents.has(idempotencyKey)) {
      return withSecurityHeaders(
        NextResponse.json({
          success: true,
          data: {
            received: true,
            event,
            reference,
            duplicate: true,
            message: "Duplicate webhook event suppressed idempotently.",
          },
        })
      );
    }

    let result;
    if (event === "charge.success") {
      result = await paystackProvider.simulateCallback({
        reference,
        scenario: "success",
      });
    } else {
      result = await paystackProvider.simulateCallback({
        reference,
        scenario: "failed_declined",
      });
    }

    // Record event as processed
    processedWebhookEvents.add(idempotencyKey);

    return withSecurityHeaders(
      NextResponse.json({
        success: true,
        data: {
          received: true,
          event,
          orderId: result.orderId,
          reference: result.reference,
          status: result.status,
          duplicate: false,
        },
      })
    );
  } catch (error: unknown) {
    console.error("Error in POST /api/webhooks/paystack:", toSafeErrorLogCode(error));
    const publicMessage = toPublicErrorMessage(error, "Failed to process Paystack webhook");
    return withSecurityHeaders(
      NextResponse.json(
        {
          success: false,
          error: {
            code: "WEBHOOK_PROCESSING_FAILED",
            message: publicMessage,
          },
        },
        { status: 400 }
      )
    );
  }
}

export async function OPTIONS() {
  return withSecurityHeaders(new NextResponse(null, { status: 204 }));
}
