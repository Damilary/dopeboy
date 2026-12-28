import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { middleware } from "./middleware";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

function getPolicy(pathname: string): string | null {
  const response = middleware(new NextRequest(`http://localhost${pathname}`));
  return response.headers.get("Content-Security-Policy");
}

describe("storefront middleware Content Security Policy", () => {
  it("allows Next.js development eval only for storefront document routes", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.spyOn(console, "log").mockImplementation(() => undefined);

    expect(getPolicy("/shop")).toContain("script-src 'self' 'unsafe-inline' 'unsafe-eval'");
    expect(getPolicy("/api/health")).not.toContain("'unsafe-eval'");
    expect(getPolicy("/api")).not.toContain("'unsafe-eval'");
  });

  it("keeps eval out of production storefront and API policies", () => {
    vi.stubEnv("NODE_ENV", "production");

    expect(getPolicy("/shop")).not.toContain("'unsafe-eval'");
    expect(getPolicy("/api/health")).not.toContain("'unsafe-eval'");
  });
});
