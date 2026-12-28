import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getScriptSourceDirective } from "@/lib/api/security";

// In-memory sliding window rate limiter scaffold (Item 044)
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 60 * 1000;
const MAX_REQUESTS = 60;

export function checkRateLimit(ip: string): { allowed: boolean; remaining: number } {
  const now = Date.now();
  const record = rateLimitMap.get(ip);

  if (!record || now > record.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return { allowed: true, remaining: MAX_REQUESTS - 1 };
  }

  if (record.count >= MAX_REQUESTS) {
    return { allowed: false, remaining: 0 };
  }

  record.count += 1;
  return { allowed: true, remaining: MAX_REQUESTS - record.count };
}

function getClientKey(request: NextRequest): string {
  // Forwarded headers are only trustworthy when a known reverse proxy has
  // been configured. Accepting an arbitrary x-forwarded-for value lets a
  // caller rotate identities and bypass the limiter.
  if (process.env.TRUST_PROXY === "true") {
    return (
      request.headers.get("x-real-ip")?.trim() ||
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      "trusted-proxy-unknown"
    );
  }

  return "direct-client";
}

export function middleware(request: NextRequest) {
  const start = Date.now();
  const { pathname } = request.nextUrl;
  const isApiRoute = pathname === "/api" || pathname.startsWith("/api/");
  const ip = getClientKey(request);

  // 1. API Route Rate Limiting (Item 044)
  if (pathname.startsWith("/api/")) {
    const { allowed } = checkRateLimit(ip);
    if (!allowed) {
      return new NextResponse(
        JSON.stringify({
          success: false,
          error: {
            code: "RATE_LIMIT_EXCEEDED",
            message: "Too many requests. Please retry in a moment.",
          },
        }),
        {
          status: 429,
          headers: {
            "Content-Type": "application/json",
            "Retry-After": "60",
            "X-RateLimit-Limit": String(MAX_REQUESTS),
            "X-RateLimit-Remaining": "0",
          },
        }
      );
    }
  }

  const response = NextResponse.next();

  // 2. HTTP Security Headers (Item 203, 204) — SAMEORIGIN allows isolated /lab/mobile viewport simulator
  response.headers.set("X-Frame-Options", "SAMEORIGIN");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set(
    "Content-Security-Policy",
    `default-src 'self'; frame-ancestors 'self'; ${getScriptSourceDirective(process.env.NODE_ENV === "development" && !isApiRoute)}; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; connect-src 'self';`
  );

  // 3. Request Logging & Audit Trail (Item 045)
  if (process.env.NODE_ENV === "development" || pathname.startsWith("/api/")) {
    const duration = Date.now() - start;
    if (process.env.NODE_ENV === "development") {
      console.log(`[AUDIT] ${request.method} ${pathname} (${duration}ms)`);
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
