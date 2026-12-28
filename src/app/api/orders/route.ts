import { NextResponse } from "next/server";
import { OrderService } from "@/lib/services/order.service";
import { toPublicErrorMessage, toSafeErrorLogCode } from "@/lib/errors/public-error";
import { withSecurityHeaders, limitRequestBody, shouldSetSecureCookie } from "@/lib/api/security";
import { CartSessionError, resolveCartSessionId } from "@/lib/api/cart-session";
import { isMockPaymentModeEnabled } from "@/lib/payments/payment-mode";

const orderService = new OrderService();

export async function POST(request: Request) {
  try {
    const boundedRequest = await limitRequestBody(request);
    if (!boundedRequest) {
      return withSecurityHeaders(
        NextResponse.json(
          {
            success: false,
            error: {
              code: "PAYLOAD_TOO_LARGE",
              message: "Request payload exceeds 1MB limit.",
            },
          },
          { status: 413 }
        )
      );
    }

    if (!isMockPaymentModeEnabled()) {
      return withSecurityHeaders(
        NextResponse.json(
          {
            success: false,
            error: {
              code: "PAYMENT_UNAVAILABLE",
              message: "Checkout is unavailable until a verified payment method is configured.",
            },
          },
          { status: 503 }
        )
      );
    }

    const body = await boundedRequest.json();

    if (!body.cartId) {
      return withSecurityHeaders(
        NextResponse.json(
          {
            success: false,
            error: {
              code: "BAD_REQUEST",
              message: "Missing required field: cartId",
            },
          },
          { status: 400 }
        )
      );
    }

    const cartId = resolveCartSessionId(boundedRequest, body.cartId);

    if (!body.customer || !body.customer.email) {
      return withSecurityHeaders(
        NextResponse.json(
          {
            success: false,
            error: {
              code: "BAD_REQUEST",
              message: "Missing required customer field: email",
            },
          },
          { status: 400 }
        )
      );
    }

    if (!body.shippingAddress || !body.shippingAddress.address || !body.shippingAddress.city) {
      return withSecurityHeaders(
        NextResponse.json(
          {
            success: false,
            error: {
              code: "BAD_REQUEST",
              message: "Missing required shipping address fields: address and city",
            },
          },
          { status: 400 }
        )
      );
    }

    const order = orderService.createOrder({
      cartId,
      customer: body.customer,
      shippingAddress: body.shippingAddress,
      shippingTier: body.shippingTier || "standard",
    });

    const { accessToken, ...publicOrder } = order;
    const response = NextResponse.json(
      {
        success: true,
        data: publicOrder,
      },
      { status: 201 }
    );

    if (accessToken) {
      response.cookies.set(`order_access_${order.id}`, accessToken, {
        path: "/",
        httpOnly: true,
        sameSite: "lax",
        secure: shouldSetSecureCookie(),
        maxAge: 60 * 60 * 24 * 30,
      });
    }

    return withSecurityHeaders(response);
  } catch (error: unknown) {
    console.error("Error in POST /api/orders:", toSafeErrorLogCode(error));
    const publicMessage = toPublicErrorMessage(error, "Failed to create order");
    const status = error instanceof CartSessionError ? error.status : 400;
    return withSecurityHeaders(
      NextResponse.json(
        {
          success: false,
          error: {
            code: "ORDER_CREATION_FAILED",
            message: publicMessage,
          },
        },
        { status }
      )
    );
  }
}

export async function OPTIONS() {
  return withSecurityHeaders(new NextResponse(null, { status: 204 }));
}
