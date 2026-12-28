import { NextResponse } from "next/server";

export function getScriptSourceDirective(allowUnsafeEval = false): string {
  return `script-src 'self' 'unsafe-inline'${allowUnsafeEval ? " 'unsafe-eval'" : ""}`;
}

export const SECURITY_HEADERS = {
  "Content-Security-Policy":
    `default-src 'self'; ${getScriptSourceDirective()}; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self'; connect-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none';`,
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};

/**
 * Attaches security headers to Next.js responses (Items 203, 204).
 *
 * The storefront is same-origin by default. It intentionally does not emit a
 * wildcard CORS policy: that would make a future authenticated endpoint
 * readable by any website. A separately reviewed, exact-origin CORS policy is
 * required before exposing an API to another origin.
 */
export function withSecurityHeaders(response: NextResponse): NextResponse {
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    response.headers.set(key, value);
  }

  if (process.env.NODE_ENV === "production") {
    response.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }

  return response;
}

export function shouldSetSecureCookie(
  environment: { NODE_ENV?: string; NEXT_PUBLIC_SITE_URL?: string } = process.env,
): boolean {
  return environment.NODE_ENV === "production"
    || environment.NEXT_PUBLIC_SITE_URL?.startsWith("https://") === true;
}

/**
 * Enforces the API body limit against both declared and streamed byte counts.
 * Returns a bounded request for existing route parsers, or null when the body
 * exceeds the limit. At most maxBytes of attacker-controlled data is retained.
 */
export async function limitRequestBody(
  request: Request,
  maxBytes: number = 1024 * 1024,
): Promise<Request | null> {
  const rejectRequestBody = async (): Promise<null> => {
    await request.body?.cancel().catch(() => undefined);
    return null;
  };

  const declaredLength = request.headers.get("content-length");
  if (declaredLength !== null) {
    if (!/^\d+$/.test(declaredLength)) return rejectRequestBody();
    const bytes = Number(declaredLength);
    if (!Number.isSafeInteger(bytes) || bytes > maxBytes) return rejectRequestBody();
  }

  if (!request.body) return request;

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel().catch(() => undefined);
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const headers = new Headers(request.headers);
  headers.delete("content-length");
  headers.delete("transfer-encoding");
  let nextChunk = 0;
  const boundedBody = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (nextChunk >= chunks.length) {
        controller.close();
        return;
      }
      controller.enqueue(chunks[nextChunk]);
      nextChunk += 1;
    },
  });

  return new Request(request.url, {
    method: request.method,
    headers,
    body: boundedBody,
    signal: request.signal,
    duplex: "half",
  } as RequestInit & { duplex: "half" });
}
