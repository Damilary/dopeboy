import { NextResponse } from "next/server";
import { CartService } from "@/lib/services/cart.service";
import { shouldSetSecureCookie } from "@/lib/api/security";

export const CART_COOKIE_NAME = "cart_id";
const cartService = new CartService();

export class CartSessionError extends Error {
  public readonly status: 400 | 403;

  constructor(message: string, status: 400 | 403) {
    super(message);
    this.name = "CartSessionError";
    this.status = status;
  }
}

function readCookie(request: Request, name: string): string | undefined {
  const cookieHeader = request.headers.get("cookie");
  if (!cookieHeader) return undefined;

  const prefix = `${name}=`;
  const cookie = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));

  return cookie ? decodeURIComponent(cookie.slice(prefix.length)) : undefined;
}

function normalizeRequestedCartId(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const normalized = value.trim();
  return normalized || undefined;
}

export function getRequestedCartId(request: Request, bodyCartId?: unknown): string | undefined {
  const queryCartId = new URL(request.url).searchParams.get("cartId");
  return (
    normalizeRequestedCartId(bodyCartId) ||
    normalizeRequestedCartId(queryCartId) ||
    normalizeRequestedCartId(request.headers.get("x-cart-id"))
  );
}

/**
 * Resolves an anonymous cart session and binds it to the HttpOnly cookie.
 * A caller may bootstrap a new session once, but cannot switch an existing
 * browser session to an arbitrary cart id supplied in a body or query string.
 */
export function resolveCartSessionId(request: Request, bodyCartId?: unknown): string {
  const cookieCartId = normalizeRequestedCartId(readCookie(request, CART_COOKIE_NAME));
  const requestedCartId = getRequestedCartId(request, bodyCartId);
  const cartId = requestedCartId || cookieCartId || cartService.generateSessionToken();

  if (!cartService.validateSessionToken(cartId)) {
    throw new CartSessionError("Invalid cart session.", 400);
  }

  if (cookieCartId && requestedCartId && cookieCartId !== requestedCartId) {
    throw new CartSessionError("Cart session does not match this browser.", 403);
  }

  return cartId;
}

export function setCartSessionCookie(response: NextResponse, cartId: string): void {
  response.cookies.set(CART_COOKIE_NAME, cartId, {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: shouldSetSecureCookie(),
    maxAge: 60 * 60 * 24 * 7,
  });
}
