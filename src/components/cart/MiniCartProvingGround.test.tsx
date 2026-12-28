import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import { MotionGlobalConfig } from "framer-motion";
import MiniCartProvingGround from "./MiniCartProvingGround";

describe("MiniCartProvingGround (Production Shopping Trinity Restoration & Fixed Popover Scroll)", () => {
  beforeEach(() => {
    MotionGlobalConfig.skipAnimations = true;
    vi.spyOn(window, "open").mockImplementation(() => null);
  });

  afterEach(() => {
    MotionGlobalConfig.skipAnimations = false;
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("renders the Unified Lab Navigation Bar with all 3 lab tabs and port telemetry", () => {
    render(<MiniCartProvingGround />);

    // Storefront link & Lab branding
    expect(screen.getByText("Storefront")).toBeDefined();
    expect(screen.getByText("DOPEBOY LAB")).toBeDefined();

    // Lab tabs (Unified dual-plane architecture: Staging Twin, Shopping Trinity, Editorial Moment, and Lab Library)
    expect(screen.getByRole("link", { name: /Staging Twin/i })).toBeDefined();
    expect(screen.getByRole("link", { name: /Shopping Trinity/i })).toBeDefined();
    expect(screen.getByRole("link", { name: /Editorial Moment/i })).toBeDefined();
    expect(screen.getByRole("link", { name: /Lab Library/i })).toBeDefined();

    // Telemetry
    expect(screen.getByText(/Port 4352 Active/i)).toBeDefined();
  });

  it("renders the Interactive Proving Ground with Authentic Catalogue Showcase pieces", () => {
    render(<MiniCartProvingGround />);

    // Page title and description
    expect(screen.getByText(/Shopping Trinity: Real Production Flow/i)).toBeDefined();
    expect(screen.getByText(/Interactive Proving Ground/i)).toBeDefined();

    // Catalogue showcase items
    expect(screen.getAllByText("Lagos High-Life Graphic Tee").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Monolith Oversized Zip Hoodie").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Lekki Heavyweight Cargo Trouser").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Midnight Silk Camp Collar Shirt").length).toBeGreaterThanOrEqual(1);

    // Catalogue Add to Bag buttons
    const addBtns = screen.getAllByRole("button", { name: /Add to Bag/i });
    expect(addBtns.length).toBe(4);
  });

  it("can toggle open and close the Mini-Cart popover via console button and launcher pill", async () => {
    render(<MiniCartProvingGround />);

    // Initially, popover is closed
    expect(screen.queryByRole("button", { name: "Close Mini-Cart" })).toBeNull();

    // Open via Console button
    const consoleToggle = screen.getByRole("button", { name: /Toggle Mini-Cart Drawer/i });
    fireEvent.click(consoleToggle);

    // Popover is open
    expect(screen.getByRole("button", { name: "Close Mini-Cart" })).toBeDefined();
    expect(screen.getByText(/Your Bag \(7\)/i)).toBeDefined();

    // Close via close button in popover header
    const closeBtn = screen.getByRole("button", { name: "Close Mini-Cart" });
    fireEvent.click(closeBtn);
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "Close Mini-Cart" })).toBeNull();
    });

    // Open via floating launcher pill
    const launcherPill = screen.getByRole("button", { name: /Open Mini-Cart with 7 items/i });
    fireEvent.click(launcherPill);
    expect(screen.getByRole("button", { name: "Close Mini-Cart" })).toBeDefined();
  });

  it("verifies the refined mini-cart popover has fixed scroll boundary (max-h-[240px]) and full-bleed dividers", () => {
    const { container } = render(<MiniCartProvingGround />);

    // Open the mini-cart
    const consoleToggle = screen.getByRole("button", { name: /Toggle Mini-Cart Drawer/i });
    fireEvent.click(consoleToggle);

    // Header divider touches card body with negative horizontal margins
    const fullBleedHeader = container.querySelector(".-mx-4.sm\\:-mx-5.border-b");
    expect(fullBleedHeader).not.toBeNull();

    // Items list is constrained to max-h-[240px] with internal overflow-y-auto so the card never balloons
    const scrollContainer = container.querySelector(".max-h-\\[240px\\].overflow-y-auto");
    expect(scrollContainer).not.toBeNull();

    // Item card Zone 2 divider touches card body edge-to-edge
    const itemCardZone2 = container.querySelector(".border-t.bg-\\[\\#FAF8F5\\]\\/30");
    expect(itemCardZone2).not.toBeNull();

    // Subtotal divider touches card body with negative horizontal margins
    const subtotalDivider = container.querySelector(".-mx-4.sm\\:-mx-5.border-t");
    expect(subtotalDivider).not.toBeNull();
  });

  it("verifies the 2-zone item card layout: Zone 1 metadata & Zone 2 action row (selection on left, mutation on right)", () => {
    render(<MiniCartProvingGround />);

    // Open the mini-cart
    const consoleToggle = screen.getByRole("button", { name: /Toggle Mini-Cart Drawer/i });
    fireEvent.click(consoleToggle);

    // Close Mini-Cart button has red hover class
    const closeBtn = screen.getByRole("button", { name: "Close Mini-Cart" });
    expect(closeBtn.className).toContain("hover:text-rose-600");

    // Selection buttons on the left
    const selectCheckboxes = screen.getAllByRole("button", { name: /Toggle select/i });
    expect(selectCheckboxes.length).toBe(2);

    // Zone 1 unconstrained title and rich specs
    expect(screen.getAllByText("Lagos High-Life Graphic Tee").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/280GSM Heavyweight/i).length).toBeGreaterThanOrEqual(1);

    // Zone 2 stepper and delete actions
    expect(screen.getAllByRole("button", { name: /Decrease quantity/i }).length).toBe(2);
    expect(screen.getAllByRole("button", { name: /Increase quantity/i }).length).toBe(2);
    expect(screen.getAllByRole("button", { name: /Remove .* from bag/i }).length).toBe(2);
  });

  it("verifies side-by-side checkout buttons have zero arrows", () => {
    render(<MiniCartProvingGround />);

    // Open the mini-cart
    const consoleToggle = screen.getByRole("button", { name: /Toggle Mini-Cart Drawer/i });
    fireEvent.click(consoleToggle);

    // WhatsApp button
    expect(screen.getByText(/WhatsApp Order/i)).toBeDefined();
    expect(screen.queryByText(/WhatsApp Order →/i)).toBeNull();

    // Instant Checkout button
    expect(screen.getByText(/Instant Checkout/i)).toBeDefined();
    expect(screen.queryByText(/Instant Checkout →/i)).toBeNull();
  });

  it("handles adding catalogue pieces naturally: updates count & subtotal, mounts refined toast, and triggers jiggle", () => {
    render(<MiniCartProvingGround />);

    // Initial state: 7 items, ₦298,000 in telemetry
    expect(screen.getAllByText(/₦298,000/i).length).toBeGreaterThanOrEqual(1);

    // Add Lekki Cargo Trouser (₦48,000) from catalogue showcase
    const addTrouserBtn = screen.getAllByRole("button", { name: /Add to Bag/i })[2];
    fireEvent.click(addTrouserBtn);

    // Telemetry updates to 8 items, ₦346,000
    expect(screen.getByText(/Bag:/i)).toBeDefined();
    expect(screen.getAllByText(/₦346,000/i).length).toBeGreaterThanOrEqual(1);

    // Active notification toast is mounted globally
    const toast = screen.getByRole("status");
    expect(toast).toBeDefined();

    // Toaster has flush title without green dot
    expect(screen.getByText(/Piece Added to Bag/i)).toBeDefined();

    // Toaster View Bag button exists with zero arrows
    const viewBagBtn = screen.getByRole("button", { name: "View Bag" });
    expect(viewBagBtn).toBeDefined();
    expect(screen.queryByText(/View Bag →/i)).toBeNull();

    // Close notification button exists
    expect(screen.getByRole("button", { name: "Close notification" })).toBeDefined();
  });

  it("clicking View Bag from the active notification toast opens the mini-cart popover", () => {
    render(<MiniCartProvingGround />);

    // Trigger notification via console button
    const triggerBtn = screen.getByRole("button", { name: /Trigger Add Notification/i });
    fireEvent.click(triggerBtn);

    // Click View Bag
    const viewBagBtn = screen.getByRole("button", { name: "View Bag" });
    fireEvent.click(viewBagBtn);

    // Mini-Cart popover opens
    expect(screen.getByRole("button", { name: "Close Mini-Cart" })).toBeDefined();
    expect(screen.getByText(/Your Bag \(7\)/i)).toBeDefined();
  });

  it("supports selection toggle without unexpected reset and handles zero-selection correctly", () => {
    render(<MiniCartProvingGround />);

    // Open the mini-cart
    const consoleToggle = screen.getByRole("button", { name: /Toggle Mini-Cart Drawer/i });
    fireEvent.click(consoleToggle);

    // Initial subtotal: ₦298,000
    expect(screen.getAllByText(/₦298,000/i).length).toBeGreaterThanOrEqual(1);

    // Unselect first item (Lagos High-Life Graphic Tee: 4 x ₦28,000 = ₦112,000)
    const selectToggles = screen.getAllByRole("button", { name: /Toggle select/i });
    fireEvent.click(selectToggles[0]);

    // Subtotal should now reflect only second item (3 x ₦62,000 = ₦186,000)
    expect(screen.getAllByText(/₦186,000/i).length).toBeGreaterThanOrEqual(1);

    // Unselect second item as well (0 items selected)
    fireEvent.click(selectToggles[1]);

    // Subtotal should now be ₦0 without falling back
    expect(screen.getAllByText(/₦0/i).length).toBeGreaterThanOrEqual(1);
  });

  it("supports quantity adjustments and updates subtotal synchronously", () => {
    render(<MiniCartProvingGround />);

    // Open the mini-cart
    const consoleToggle = screen.getByRole("button", { name: /Toggle Mini-Cart Drawer/i });
    fireEvent.click(consoleToggle);

    // Increase quantity of first item (+1 Tee = +₦28,000)
    const increaseBtns = screen.getAllByRole("button", { name: /Increase quantity/i });
    fireEvent.click(increaseBtns[0]);

    // Count becomes 8, subtotal becomes ₦326,000
    expect(screen.getByText(/Your Bag \(8\)/i)).toBeDefined();
    expect(screen.getAllByText(/₦326,000/i).length).toBeGreaterThanOrEqual(1);

    // Decrease quantity of first item
    const decreaseBtns = screen.getAllByRole("button", { name: /Decrease quantity/i });
    fireEvent.click(decreaseBtns[0]);

    // Back to 7 items, ₦298,000
    expect(screen.getByText(/Your Bag \(7\)/i)).toBeDefined();
    expect(screen.getAllByText(/₦298,000/i).length).toBeGreaterThanOrEqual(1);
  });

  it("renders elegant empty state when all items are removed", () => {
    render(<MiniCartProvingGround />);

    // Open the mini-cart
    const consoleToggle = screen.getByRole("button", { name: /Toggle Mini-Cart Drawer/i });
    fireEvent.click(consoleToggle);

    // Remove both items
    const removeBtns = screen.getAllByRole("button", { name: /Remove .* from bag/i });
    fireEvent.click(removeBtns[0]);
    fireEvent.click(removeBtns[1]);

    // Empty state should be visible
    expect(screen.getByText(/Your bag is empty/i)).toBeDefined();
    expect(screen.getByText(/Add pieces from the catalogue showcase/i)).toBeDefined();
  });

  it("can reset back to baseline bag state with the Reset Baseline Bag action", async () => {
    render(<MiniCartProvingGround />);

    // Open the mini-cart and remove an item
    const consoleToggle = screen.getByRole("button", { name: /Toggle Mini-Cart Drawer/i });
    fireEvent.click(consoleToggle);
    const removeBtns = screen.getAllByRole("button", { name: /Remove .* from bag/i });
    fireEvent.click(removeBtns[0]);

    // Bag is now 3 items (only hoodie remaining)
    expect(screen.getByText(/Your Bag \(3\)/i)).toBeDefined();

    // Click Reset Baseline Bag in utility bar
    const resetBtn = screen.getByRole("button", { name: /Reset Baseline Bag/i });
    fireEvent.click(resetBtn);

    // Popover closed on reset, check telemetry
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "Close Mini-Cart" })).toBeNull();
    });
    expect(screen.getByText(/Bag:/i)).toBeDefined();
    expect(screen.getAllByText(/₦298,000/i).length).toBeGreaterThanOrEqual(1);
  });

  it("supports dismissal via Escape key and tapout click outside", async () => {
    render(<MiniCartProvingGround />);

    // Open mini-cart
    const consoleToggle = screen.getByRole("button", { name: /Toggle Mini-Cart Drawer/i });
    fireEvent.click(consoleToggle);
    expect(screen.getByRole("button", { name: "Close Mini-Cart" })).toBeDefined();

    // Press Escape key
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "Close Mini-Cart" })).toBeNull();
    });

    // Open mini-cart again
    fireEvent.click(consoleToggle);
    expect(screen.getByRole("button", { name: "Close Mini-Cart" })).toBeDefined();

    // Click outside on body
    fireEvent.mouseDown(document.body);
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "Close Mini-Cart" })).toBeNull();
    });
  });

  it("supports Dual-Mode Pinning: Click for Session Pin, 500ms Long-Press for Locked Pin", async () => {
    vi.useFakeTimers();

    render(<MiniCartProvingGround />);

    // Open mini-cart
    const consoleToggle = screen.getByRole("button", { name: /Toggle Mini-Cart Drawer/i });
    fireEvent.click(consoleToggle);

    // Initial pin button
    const pinBtn = screen.getByRole("button", { name: /Pin cart/i });
    expect(pinBtn).toBeDefined();

    // 1. Single Click: Session Pin
    fireEvent.click(pinBtn);
    expect(screen.getByText("PINNED")).toBeDefined();

    // Click outside on body: tapout is bypassed! Mini-Cart remains open!
    fireEvent.mouseDown(document.body);
    expect(screen.getByRole("button", { name: "Close Mini-Cart" })).toBeDefined();

    // 2. Long Press 500ms: Persistent Pin Lock
    fireEvent.pointerDown(pinBtn);
    act(() => {
      vi.advanceTimersByTime(550);
    });
    fireEvent.pointerUp(pinBtn);

    expect(screen.getByText("LOCKED")).toBeDefined();

    // Close via X
    const closeBtn = screen.getByRole("button", { name: "Close Mini-Cart" });
    fireEvent.click(closeBtn);

    // Reopen: Locked Pin persists
    fireEvent.click(consoleToggle);
    expect(screen.getByText("LOCKED")).toBeDefined();

    vi.useRealTimers();
  });

  it("Consecutive Additions: rapid adds on same piece display dynamic multiplier badge", () => {
    render(<MiniCartProvingGround />);

    // Click Add to Bag on first item
    const addBtns = screen.getAllByRole("button", { name: /Add to Bag/i });
    fireEvent.click(addBtns[0]);

    // Initial notification toast
    expect(screen.getByText(/Piece Added to Bag/i)).toBeDefined();

    // Click Add to Bag on same piece again
    fireEvent.click(addBtns[0]);
    expect(screen.getByText("× 2")).toBeDefined();

    // Click 3rd time
    fireEvent.click(addBtns[0]);
    expect(screen.getByText("× 3")).toBeDefined();
  });

  it("In-Cart Additions while pinned: suppresses floating toast and updates piece quantity", () => {
    render(<MiniCartProvingGround />);

    // Open and pin the cart
    const consoleToggle = screen.getByRole("button", { name: /Toggle Mini-Cart Drawer/i });
    fireEvent.click(consoleToggle);
    const pinBtn = screen.getByRole("button", { name: /Pin cart/i });
    fireEvent.click(pinBtn);
    expect(screen.getByText("PINNED")).toBeDefined();

    // Add Lekki Cargo Trouser (3rd item)
    const addBtns = screen.getAllByRole("button", { name: /Add to Bag/i });
    fireEvent.click(addBtns[2]);

    // Redundant toast is suppressed
    expect(screen.queryByRole("status")).toBeNull();

    // Items in drawer now include Lekki Heavyweight Cargo Trouser
    expect(screen.getAllByText("Lekki Heavyweight Cargo Trouser").length).toBeGreaterThanOrEqual(1);
  });
});
