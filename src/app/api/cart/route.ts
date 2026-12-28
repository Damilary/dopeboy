import { NextResponse } from "next/server";
import { CartService } from "@/lib/services/cart.service";
import { toPublicErrorMessage, toSafeErrorLogCode } from "@/lib/errors/public-error";
import { withSecurityHeaders, limitRequestBody } from "@/lib/api/security";
import {
  CartSessionError,
  resolveCartSessionId,
  setCartSessionCookie,
} from "@/lib/api/cart-session";

const cartService = new CartService();

function errorResponse(error: unknown, fallback: string, defaultStatus: number) {
  const status = error instanceof CartSessionError ? error.status : defaultStatus;
  const message = error instanceof CartSessionError
    ? error.message
    : toPublicErrorMessage(error, fallback);

  return withSecurityHeaders(
    NextResponse.json(
      {
        success: false,
        error: {
          code: error instanceof CartSessionError ? "CART_SESSION_INVALID" : "CART_REQUEST_FAILED",
          message,
        },
      },
      { status }
    )
  );
}

export async function GET(request: Request) {
  try {
    const cartId = resolveCartSessionId(request);
    const cart = cartService.getCart(cartId);
    const response = NextResponse.json({ success: true, data: cart });
    setCartSessionCookie(response, cartId);
    return withSecurityHeaders(response);
  } catch (error) {
    console.error("Error in GET /api/cart:", toSafeErrorLogCode(error));
    return errorResponse(error, "Failed to fetch cart", 500);
  }
}

export async function POST(request: Request) {
  try {
    const boundedRequest = await limitRequestBody(request);
    if (!boundedRequest) {
      return withSecurityHeaders(
        NextResponse.json(
          {
            success: false,
            error: { code: "PAYLOAD_TOO_LARGE", message: "Request payload exceeds 1MB limit." },
          },
          { status: 413 }
        )
      );
    }

    const body = await boundedRequest.json().catch(() => ({}));
    const cartId = resolveCartSessionId(boundedRequest, body.cartId);
    const cart = body.productId && body.variantId
      ? cartService.addItem(
          cartId,
          body.productId,
          body.variantId,
          body.quantity === undefined ? 1 : Number(body.quantity)
        )
      : cartService.getCart(cartId);

    const response = NextResponse.json({ success: true, data: cart });
    setCartSessionCookie(response, cart.id);
    return withSecurityHeaders(response);
  } catch (error) {
    console.error("Error in POST /api/cart:", toSafeErrorLogCode(error));
    return errorResponse(error, "Failed to update cart", 400);
  }
}

export async function PATCH(request: Request) {
  try {
    const boundedRequest = await limitRequestBody(request);
    if (!boundedRequest) {
      return withSecurityHeaders(
        NextResponse.json(
          {
            success: false,
            error: { code: "PAYLOAD_TOO_LARGE", message: "Request payload exceeds 1MB limit." },
          },
          { status: 413 }
        )
      );
    }

    const body = await boundedRequest.json();
    const cartId = resolveCartSessionId(boundedRequest, body.cartId);

    if (!body.itemId || body.quantity === undefined) {
      return errorResponse(new Error("Missing itemId or quantity"), "Missing itemId or quantity", 400);
    }

    const cart = cartService.updateItem(cartId, body.itemId, Number(body.quantity));
    const response = NextResponse.json({ success: true, data: cart });
    setCartSessionCookie(response, cart.id);
    return withSecurityHeaders(response);
  } catch (error) {
    console.error("Error in PATCH /api/cart:", toSafeErrorLogCode(error));
    return errorResponse(error, "Failed to update cart item quantity", 400);
  }
}

export async function DELETE(request: Request) {
  try {
    const boundedRequest = await limitRequestBody(request);
    if (!boundedRequest) {
      return withSecurityHeaders(
        NextResponse.json(
          {
            success: false,
            error: { code: "PAYLOAD_TOO_LARGE", message: "Request payload exceeds 1MB limit." },
          },
          { status: 413 }
        )
      );
    }

    const { searchParams } = new URL(boundedRequest.url);
    const body = await boundedRequest.json().catch(() => ({}));
    const cartId = resolveCartSessionId(boundedRequest, body.cartId || searchParams.get("cartId"));
    const itemId = body.itemId || searchParams.get("itemId");
    const clear = Boolean(body.clear) || searchParams.get("clear") === "true";

    const cart = clear
      ? cartService.clearCart(cartId)
      : itemId
        ? cartService.removeItem(cartId, itemId)
        : cartService.getCart(cartId);

    const response = NextResponse.json({ success: true, data: cart });
    setCartSessionCookie(response, cart.id);
    return withSecurityHeaders(response);
  } catch (error) {
    console.error("Error in DELETE /api/cart:", toSafeErrorLogCode(error));
    return errorResponse(error, "Failed to remove item or clear cart", 400);
  }
}

export async function OPTIONS() {
  return withSecurityHeaders(new NextResponse(null, { status: 204 }));
}
