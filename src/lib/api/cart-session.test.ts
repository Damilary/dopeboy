import { describe, expect, it, vi } from "vitest";
import { NextResponse } from "next/server";
import { setCartSessionCookie } from "@/lib/api/cart-session";

describe("cart session cookie Secure attribute", () => {
  it.each([
    { label: "production without a public URL", nodeEnv: "production", siteUrl: "", secure: true },
    { label: "production with an HTTP URL", nodeEnv: "production", siteUrl: "http://localhost", secure: true },
    { label: "development with a local HTTP URL", nodeEnv: "development", siteUrl: "http://localhost", secure: false },
    { label: "development with an HTTPS URL", nodeEnv: "development", siteUrl: "https://shop.example", secure: true },
  ])("serializes $label correctly", ({ nodeEnv, siteUrl, secure }) => {
    vi.stubEnv("NODE_ENV", nodeEnv);
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", siteUrl);

    try {
      const response = new NextResponse(null);
      setCartSessionCookie(response, "cart_test_session");
      const setCookie = response.headers.get("set-cookie") ?? "";

      expect(setCookie).toContain("cart_id=cart_test_session");
      expect(setCookie).toMatch(/HttpOnly/i);
      expect(setCookie).toMatch(/SameSite=Lax/i);
      expect(setCookie.includes("; Secure")).toBe(secure);
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
