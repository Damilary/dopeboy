import { describe, expect, it } from "vitest";
import { limitRequestBody, shouldSetSecureCookie } from "@/lib/api/security";

describe("secure cookie defaults", () => {
  it("always marks cookies Secure in production, even without a site URL", () => {
    expect(shouldSetSecureCookie({ NODE_ENV: "production" })).toBe(true);
    expect(shouldSetSecureCookie({ NODE_ENV: "production", NEXT_PUBLIC_SITE_URL: "http://localhost" })).toBe(true);
  });

  it("preserves local HTTP development and honors explicit HTTPS URLs", () => {
    expect(shouldSetSecureCookie({ NODE_ENV: "development", NEXT_PUBLIC_SITE_URL: "http://127.0.0.1:4352" })).toBe(false);
    expect(shouldSetSecureCookie({ NODE_ENV: "development", NEXT_PUBLIC_SITE_URL: "https://shop.example" })).toBe(true);
  });
});

describe("request payload size limit", () => {
  it("rejects a declared oversized body before reading it", async () => {
    const request = new Request("http://localhost/api/orders", {
      method: "POST",
      headers: { "content-length": "11" },
    });

    await expect(limitRequestBody(request, 10)).resolves.toBeNull();
  });

  it("rejects malformed declared lengths", async () => {
    const request = new Request("http://localhost/api/orders", {
      method: "POST",
      headers: { "content-length": "10bytes" },
      body: "{}",
    });

    await expect(limitRequestBody(request, 10)).resolves.toBeNull();
  });

  it("rejects a body that exceeds an under-declared Content-Length", async () => {
    const request = new Request("http://localhost/api/orders", {
      method: "POST",
      headers: { "content-length": "1" },
      body: JSON.stringify({ payload: "more than ten bytes" }),
    });

    await expect(limitRequestBody(request, 10)).resolves.toBeNull();
  });

  it("rejects streamed bytes over the limit when Content-Length is absent", async () => {
    const request = new Request("http://localhost/api/orders", {
      method: "POST",
      body: JSON.stringify({ payload: "more than ten bytes" }),
    });

    expect(request.headers.has("content-length")).toBe(false);
    await expect(limitRequestBody(request, 10)).resolves.toBeNull();
  });

  it("counts UTF-8 bytes and preserves a valid body at the exact limit", async () => {
    const source = JSON.stringify({ label: "café" });
    const byteLength = new TextEncoder().encode(source).byteLength;
    const request = new Request("http://localhost/api/orders", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: source,
    });

    const boundedRequest = await limitRequestBody(request, byteLength);
    expect(boundedRequest).not.toBeNull();
    await expect(boundedRequest!.json()).resolves.toEqual({ label: "café" });
  });

  it("cancels a multi-chunk stream as soon as it crosses the limit", async () => {
    let cancelled = false;
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode("123456"));
        controller.enqueue(new TextEncoder().encode("7890"));
      },
      cancel() {
        cancelled = true;
      },
    });
    const request = new Request("http://localhost/api/orders", {
      method: "POST",
      body,
      duplex: "half",
    } as RequestInit & { duplex: "half" });

    await expect(limitRequestBody(request, 5)).resolves.toBeNull();
    expect(cancelled).toBe(true);
  });
});
