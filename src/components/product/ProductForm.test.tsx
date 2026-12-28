import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PRODUCTS } from "@/lib/catalog/data";

const cart = vi.hoisted(() => ({ addItem: vi.fn(), openCart: vi.fn() }));

vi.mock("@/lib/cart/cartStore", () => ({ useCart: () => cart }));

import ProductForm from "./ProductForm";

let observerCallback: IntersectionObserverCallback | undefined;
let observedTarget: Element | undefined;

class TestIntersectionObserver implements IntersectionObserver {
  readonly root: Element | Document | null = null;
  readonly rootMargin = "0px";
  readonly thresholds = [0];

  constructor(callback: IntersectionObserverCallback) {
    observerCallback = callback;
  }

  observe(target: Element) {
    observedTarget = target;
  }

  unobserve() {}
  disconnect() {}
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
}

function reportButtonPosition(bottom: number) {
  const entry = {
    target: observedTarget,
    boundingClientRect: { bottom } as DOMRectReadOnly,
    isIntersecting: bottom > 0,
    intersectionRatio: bottom > 0 ? 1 : 0,
  } as IntersectionObserverEntry;

  act(() => observerCallback?.([entry], {} as IntersectionObserver));
}

describe("ProductForm mobile sticky purchase bar", () => {
  beforeEach(() => {
    observerCallback = undefined;
    observedTarget = undefined;
    vi.stubGlobal("IntersectionObserver", TestIntersectionObserver);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("stays out of the way until the primary purchase button scrolls above the viewport", () => {
    render(<ProductForm product={PRODUCTS[0]} />);

    const primaryButton = screen.getByRole("button", { name: /add to bag/i });
    expect(observedTarget).toBe(primaryButton);
    expect(screen.queryByRole("button", { name: /₦/ })).not.toBeInTheDocument();

    reportButtonPosition(-1);
    expect(screen.getByRole("button", { name: /₦/ })).toBeInTheDocument();

    reportButtonPosition(40);
    expect(screen.queryByRole("button", { name: /₦/ })).not.toBeInTheDocument();
  });
});
