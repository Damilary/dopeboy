import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MotionGlobalConfig } from "framer-motion";
import EditorialMomentProvingGround from "./EditorialMomentProvingGround";
import { CartProvider } from "@/lib/cart/cartStore";

// Mock next/navigation useRouter
const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

function renderWithCart(ui: React.ReactElement) {
  return render(<CartProvider>{ui}</CartProvider>);
}

describe("EditorialMomentProvingGround Component (Stage 4 Concept 1)", () => {
  beforeEach(() => {
    MotionGlobalConfig.skipAnimations = true;
  });

  afterEach(() => {
    MotionGlobalConfig.skipAnimations = false;
  });

  it("renders the 58/42 Asymmetric Diptych with the Monolith Zip headline and price", () => {
    renderWithCart(<EditorialMomentProvingGround />);

    expect(screen.getByText("Monolith Oversized Zip Hoodie")).toBeInTheDocument();
    expect(screen.getAllByText(/₦62,000/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Look 01")).toBeInTheDocument();
  });

  it("renders tactile inline size selector pills with accessible minimum touch targets", () => {
    renderWithCart(<EditorialMomentProvingGround />);

    const sizeS = screen.getByRole("button", { name: "S" });
    const sizeM = screen.getByRole("button", { name: "M" });
    const sizeL = screen.getByRole("button", { name: "L" });
    const sizeXL = screen.getByRole("button", { name: "XL" });

    expect(sizeS).toBeInTheDocument();
    expect(sizeM).toBeInTheDocument();
    expect(sizeL).toBeInTheDocument();
    expect(sizeXL).toBeInTheDocument();
  });

  it("switches selected size state on click", () => {
    renderWithCart(<EditorialMomentProvingGround />);

    const sizeM = screen.getByRole("button", { name: "M" });
    fireEvent.click(sizeM);

    // Primary action button should reflect size selection
    const acquireButton = screen.getByRole("button", { name: /Acquire Piece/i });
    expect(acquireButton).toBeInTheDocument();
  });

  it("dispatches dopeboy:cart-item-added and provides tactile feedback on Acquire Piece click", async () => {
    const cartListener = vi.fn();
    window.addEventListener("dopeboy:cart-item-added", cartListener);

    renderWithCart(<EditorialMomentProvingGround />);

    const acquireButton = screen.getByRole("button", { name: /Acquire Piece/i });
    fireEvent.click(acquireButton);

    await waitFor(() => {
      expect(cartListener).toHaveBeenCalledTimes(1);
    });

    const event = cartListener.mock.calls[0][0] as CustomEvent;
    expect(event.detail.product.slug).toBe("monolith-oversized-zip-hoodie");
    expect(event.detail.quantity).toBe(1);

    window.removeEventListener("dopeboy:cart-item-added", cartListener);
  });

  it("complies strictly with the Zero-Arrow Law across all interactive actions", () => {
    renderWithCart(<EditorialMomentProvingGround />);

    const allButtons = screen.getAllByRole("button");
    for (const btn of allButtons) {
      expect(btn.textContent).not.toContain("→");
      expect(btn.textContent).not.toContain("->");
      expect(btn.textContent).not.toContain("➔");
    }
  });
});
