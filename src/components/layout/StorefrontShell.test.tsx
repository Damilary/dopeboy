import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import StorefrontShell from "./StorefrontShell";
import { usePathname } from "next/navigation";
import { getActiveAnnouncements } from "@/data/site-announcements";
import { CartProvider } from "@/lib/cart/cartStore";

// Mock next/navigation
vi.mock("next/navigation", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/navigation")>();
  return {
    ...actual,
    usePathname: vi.fn(),
    useRouter: () => ({
      push: vi.fn(),
      replace: vi.fn(),
      prefetch: vi.fn(),
      back: vi.fn(),
      forward: vi.fn(),
    }),
  };
});

describe("StorefrontShell (Lab Route Isolation & Nav Suppression)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("suppresses TopShell and Footer on /lab/* routes to prevent z-index collisions", () => {
    vi.mocked(usePathname).mockReturnValue("/lab/mini-cart");
    const announcements = getActiveAnnouncements();

    render(
      <CartProvider>
        <StorefrontShell announcements={announcements}>
          <div data-testid="lab-content">Lab Proving Ground Content</div>
        </StorefrontShell>
      </CartProvider>
    );

    // Lab content is rendered directly
    expect(screen.getByTestId("lab-content")).toBeInTheDocument();

    // TopShell announcement bar and Footer are NOT rendered
    expect(screen.queryByRole("region", { name: /announcement/i })).toBeNull();
    expect(screen.queryByRole("contentinfo")).toBeNull();
  });

  it("renders TopShell and Footer on storefront routes (e.g. /)", () => {
    vi.mocked(usePathname).mockReturnValue("/");
    const announcements = getActiveAnnouncements();

    render(
      <CartProvider>
        <StorefrontShell announcements={announcements}>
          <div data-testid="storefront-content">Storefront Homepage Content</div>
        </StorefrontShell>
      </CartProvider>
    );

    // Storefront content is rendered
    expect(screen.getByTestId("storefront-content")).toBeInTheDocument();

    // TopShell announcement bar and Footer ARE rendered
    expect(screen.getByRole("region", { name: /announcement/i })).toBeInTheDocument();
    expect(screen.getByRole("contentinfo")).toBeInTheDocument();
  });
});
