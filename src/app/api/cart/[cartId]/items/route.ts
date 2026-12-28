import { NextResponse } from "next/server";
import { CartService } from "@/lib/services/cart.service";
import { withSecurityHeaders, limitRequestBody } from "@/lib/api/security";
import { toSafeErrorLogCode } from "@/lib/errors/public-error";
import {
  CartSessionError,
  resolveCartSessionId,
  setCartSessionCookie,
} from "@/lib/api/cart-session";

const cartService = new CartService();

function failure(error: unknown, fallback: string) {
  const isSessionError = error instanceof CartSessionError;
  return withSecurityHeaders(
    NextResponse.json(
      {
        success: false,
        error: {
          code: isSessionError ? "CART_SESSION_INVALID" : "CART_REQUEST_FAILED",
          message: isSessionError ? error.message : fallback,
        },
      },
      { status: isSessionError ? error.status : 400 }
    )
  );
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ cartId: string }> }
) {
  try {
    const boundedRequest = await limitRequestBody(request);
    if (!boundedRequest) {
      return withSecurityHeaders(
        NextResponse.json(
          { success: false, error: { code: "PAYLOAD_TOO_LARGE", message: "Payload exceeds 1MB." } },
          { status: 413 }
        )
      );
    }

    const { cartId: requestedCartId } = await params;
    const body = await boundedRequest.json();
    const cartId = resolveCartSessionId(boundedRequest, requestedCartId);

    if (!body.productId || !body.variantId) {
      return failure(new Error("Missing required fields"), "Missing required fields: productId and variantId");
    }

    const quantity = body.quantity === undefined ? 1 : Number(body.quantity);
    const cart = cartService.addItem(cartId, body.productId, body.variantId, quantity);
    const response = NextResponse.json({ success: true, data: cart });
    setCartSessionCookie(response, cart.id);
    return withSecurityHeaders(response);
  } catch (error) {
    console.error("Error in POST /api/cart/[cartId]/items:", toSafeErrorLogCode(error));
    return failure(error, "Failed to add item to cart");
  }
}
