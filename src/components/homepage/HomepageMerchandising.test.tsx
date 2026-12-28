import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MotionGlobalConfig } from "framer-motion";
import HomepageMerchandising from "./HomepageMerchandising";
import type { Product } from "@/types/commerce";

const mockProducts: Product[] = [
  {
    id: "prod-1",
    slug: "lagos-high-life-tee",
    publicName: "Lagos High-Life Heavyweight Tee",
    publicDescription: "Luxury tee crafted from 280gsm cotton.",
    category: "T-SHIRTS",
    collections: ["featured"],
    currency: "NGN",
    availability: "in_stock",
    featured: true,
    newArrival: false,
    bestseller: false,
    tags: ["tee"],
    retailPrice: 28000,
    images: [{ id: "img-1", url: "/tee.jpg", altText: "Front" }],
    variants: [
      {
        id: "var-1",
        name: "L",
        sku: "DBY-TEE-01-L",
        availability: "in_stock",
        price: 28000,
        options: { size: "L" },
      },
    ],
  },
  {
    id: "prod-2",
    slug: "monolith-oversized-hoodie",
    publicName: "Monolith Oversized Zip Hoodie",
    publicDescription: "French terry oversized hoodie.",
    category: "OUTERWEAR",
    collections: ["new-arrivals"],
    currency: "NGN",
    availability: "in_stock",
    featured: false,
    newArrival: true,
    bestseller: false,
    tags: ["hoodie"],
    retailPrice: 62000,
    images: [{ id: "img-2", url: "/hoodie.jpg", altText: "Front" }],
    variants: [
      {
        id: "var-2",
        name: "XL",
        sku: "DBY-HOD-01-XL",
        availability: "in_stock",
        price: 62000,
        options: { size: "XL" },
      },
    ],
  },
];

describe("HomepageMerchandising (Promoted Section 03 Canonical)", () => {
  beforeEach(() => {
    MotionGlobalConfig.skipAnimations = true;
    window.scrollTo = vi.fn();
    window.scrollBy = vi.fn();
  });

  afterEach(() => {
    MotionGlobalConfig.skipAnimations = false;
    vi.restoreAllMocks();
  });

  it("renders Sticky Horizon Bar with considered selection subtitle and category tabs", () => {
    render(<HomepageMerchandising initialProducts={mockProducts} />);

    // Verify Sticky Horizon Bar elements: Subtitle on left + Category Tabs on right
    expect(screen.getByText(/A considered selection from the latest Dopeboy catalogue/i)).toBeInTheDocument();
    expect(screen.getByRole("tablist", { name: "Merchandising Categories" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Featured/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /New In/i })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Concept Picks/i })).toBeInTheDocument();
  });

  it("switches category tabs and updates active filtered products", async () => {
    render(<HomepageMerchandising initialProducts={mockProducts} />);

    // Initially on Featured (query: {} shows both products)
    expect(screen.getByText("Lagos High-Life Heavyweight Tee")).toBeInTheDocument();
    expect(screen.getByText("Monolith Oversized Zip Hoodie")).toBeInTheDocument();

    // Switch to New In tab (only prod-2 has newArrival: true)
    const newInTab = screen.getByRole("tab", { name: /New In/i });
    fireEvent.click(newInTab);

    // New In active: prod-2 visible, prod-1 filtered out
    await waitFor(() => {
      expect(screen.getByText("Monolith Oversized Zip Hoodie")).toBeInTheDocument();
      expect(screen.queryByText("Lagos High-Life Heavyweight Tee")).not.toBeInTheDocument();
    });

    // Switch to Concept Picks tab (no products have bestseller: true)
    const conceptPicksTab = screen.getByRole("tab", { name: /Concept Picks/i });
    fireEvent.click(conceptPicksTab);
    await waitFor(() => {
      expect(screen.queryByText("Lagos High-Life Heavyweight Tee")).not.toBeInTheDocument();
      expect(screen.queryByText("Monolith Oversized Zip Hoodie")).not.toBeInTheDocument();
    });
  });

  it("renders the centered category action button with zero arrows and no divider border line", () => {
    render(<HomepageMerchandising initialProducts={mockProducts} />);

    const actionBtn = screen.getByRole("link", { name: /Shop All Featured/i });
    expect(actionBtn).toBeInTheDocument();
    expect(screen.queryByText(/Shop All Featured →/i)).not.toBeInTheDocument();
    expect(actionBtn.querySelector("svg")).toBeNull();

    // Verify action container has zero divider border line above the button
    const actionContainer = actionBtn.closest("div.flex.justify-center");
    expect(actionContainer).not.toHaveClass("border-t");
  });

  it("triggers docked scroll reset smoothly below SiteHeader when user is scrolled past horizon", () => {
    // Set desktop window dimensions and scrolled down page offset
    Object.defineProperty(window, "innerWidth", { writable: true, configurable: true, value: 1200 });
    Object.defineProperty(window, "pageYOffset", { writable: true, configurable: true, value: 600 });

    const { container } = render(<HomepageMerchandising initialProducts={mockProducts} />);

    // Mock heading bounding rect
    const headingEl = container.querySelector("#merchandising-title");
    expect(headingEl).toBeInTheDocument();

    const newInTab = screen.getByRole("tab", { name: /New In/i });
    fireEvent.click(newInTab);

    // Verify window.scrollTo was called with smooth behavior
    expect(window.scrollTo).toHaveBeenCalledWith(
      expect.objectContaining({
        behavior: "smooth",
      })
    );
  });

  it("renders top-row products with eager image loading for instant fold decoding", () => {
    const { container } = render(<HomepageMerchandising initialProducts={mockProducts} />);

    const images = container.querySelectorAll("img");
    expect(images.length).toBeGreaterThan(0);
    // Top-row items (< 4) have priority={true}, ensuring loading="eager"
    images.forEach((img) => {
      expect(img.getAttribute("loading")).toBe("eager");
    });
  });

  it("mounts the native scroll-snap detent with zero blank whitespace buffer", () => {
    render(<HomepageMerchandising initialProducts={mockProducts} />);

    const section = screen.getByTestId("scroll-latch-track");
    const content = screen.getByTestId("scroll-latch-content");
    const sentinel = screen.getByTestId("scroll-snap-sentinel");
    expect(section).toBeInTheDocument();
    expect(content).toBeInTheDocument();
    expect(sentinel).toBeInTheDocument();
    // Zero empty paddingBottom buffer
    expect(section.style.paddingBottom).toBe("");
    expect(sentinel.style.scrollSnapAlign).toBe("end");
  });

  it("activates next category tab pulse when scroll reaches bottom dwell zone", async () => {
    Object.defineProperty(window, "innerHeight", { writable: true, configurable: true, value: 800 });

    render(<HomepageMerchandising initialProducts={mockProducts} />);
    const section = screen.getByTestId("scroll-latch-track");

    // Mock section resting at viewport bottom
    vi.spyOn(section, "getBoundingClientRect").mockReturnValue({
      bottom: 810, // within the detent window (800 + 40 to 800 - 120)
      top: -600,
      height: 1410,
      width: 1200,
      left: 0,
      right: 1200,
      x: 0,
      y: -600,
      toJSON: () => {},
    });

    // Trigger scroll event to evaluate dwell state
    fireEvent.scroll(window);

    // When on "featured", next mode is "new-arrivals" -> pulse badge renders
    await waitFor(() => {
      const pulseBadge = screen.getByTestId("pulse-badge-new-arrivals");
      expect(pulseBadge).toBeInTheDocument();
    });
  });

  it("steals exactly 2 downward scroll strokes at the bottom before unlocking, with upward scroll immunity", async () => {
    Object.defineProperty(window, "innerHeight", { writable: true, configurable: true, value: 800 });

    render(<HomepageMerchandising initialProducts={mockProducts} />);
    const section = screen.getByTestId("scroll-latch-track");

    vi.spyOn(section, "getBoundingClientRect").mockReturnValue({
      bottom: 810,
      top: -600,
      height: 1410,
      width: 1200,
      left: 0,
      right: 1200,
      x: 0,
      y: -600,
      toJSON: () => {},
    });

    let mockTime = 1000;
    vi.spyOn(Date, "now").mockImplementation(() => mockTime);

    // Stroke 1 Down: Must be intercepted
    const event1 = new WheelEvent("wheel", { deltaY: 50, cancelable: true });
    window.dispatchEvent(event1);
    expect(event1.defaultPrevented).toBe(true);

    // Advance time past the 350ms stroke debounce threshold
    mockTime += 400;

    // Stroke 2 Down: Must be intercepted
    const event2 = new WheelEvent("wheel", { deltaY: 60, cancelable: true });
    window.dispatchEvent(event2);
    expect(event2.defaultPrevented).toBe(true);

    // Advance time past debounce threshold for Stroke 3
    mockTime += 400;

    // Stroke 3 Down: 2 scrolls were consumed -> latch unlocks, event is NOT intercepted
    const event3 = new WheelEvent("wheel", { deltaY: 60, cancelable: true });
    window.dispatchEvent(event3);
    expect(event3.defaultPrevented).toBe(false);

    // Upward scroll (deltaY < 0): must never be intercepted
    const eventUp = new WheelEvent("wheel", { deltaY: -50, cancelable: true });
    window.dispatchEvent(eventUp);
    expect(eventUp.defaultPrevented).toBe(false);
  });
});
