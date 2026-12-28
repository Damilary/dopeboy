import { NextResponse } from "next/server";
import { CartService } from "@/lib/services/cart.service";
import { limitRequestBody, withSecurityHeaders } from "@/lib/api/security";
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

export async function GET(
  request: Request,
  { params }: { params: Promise<{ cartId: string }> }
) {
  try {
    const { cartId: requestedCartId } = await params;
    const cartId = resolveCartSessionId(request, requestedCartId);
    const cart = cartService.getCart(cartId);
    const response = NextResponse.json({ success: true, data: cart });
    setCartSessionCookie(response, cartId);
    return withSecurityHeaders(response);
  } catch (error) {
    console.error("Error in GET /api/cart/[cartId]:", toSafeErrorLogCode(error));
    return failure(error, "Failed to fetch cart");
  }
}

export async function DELETE(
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
    const cartId = resolveCartSessionId(boundedRequest, requestedCartId);
    const cart = cartService.clearCart(cartId);
    const response = NextResponse.json({ success: true, data: cart });
    setCartSessionCookie(response, cartId);
    return withSecurityHeaders(response);
  } catch (error) {
    console.error("Error in DELETE /api/cart/[cartId]:", toSafeErrorLogCode(error));
    return failure(error, "Failed to clear cart");
  }
}
