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

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ cartId: string; itemId: string }> }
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

    const { cartId: requestedCartId, itemId } = await params;
    const body = await boundedRequest.json();
    const cartId = resolveCartSessionId(boundedRequest, requestedCartId);

    if (body.quantity === undefined) {
      return failure(new Error("Missing quantity"), "Missing field: quantity");
    }

    const cart = cartService.updateItem(cartId, itemId, Number(body.quantity));
    const response = NextResponse.json({ success: true, data: cart });
    setCartSessionCookie(response, cart.id);
    return withSecurityHeaders(response);
  } catch (error) {
    console.error("Error in PATCH /api/cart/[cartId]/items/[itemId]:", toSafeErrorLogCode(error));
    return failure(error, "Failed to update item quantity");
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ cartId: string; itemId: string }> }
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

    const { cartId: requestedCartId, itemId } = await params;
    const cartId = resolveCartSessionId(boundedRequest, requestedCartId);
    const cart = cartService.removeItem(cartId, itemId);
    const response = NextResponse.json({ success: true, data: cart });
    setCartSessionCookie(response, cart.id);
    return withSecurityHeaders(response);
  } catch (error) {
    console.error("Error in DELETE /api/cart/[cartId]/items/[itemId]:", toSafeErrorLogCode(error));
    return failure(error, "Failed to remove item");
  }
}
