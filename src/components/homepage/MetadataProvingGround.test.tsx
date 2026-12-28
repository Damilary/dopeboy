import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MotionGlobalConfig } from "framer-motion";
import MetadataProvingGround from "./MetadataProvingGround";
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

describe("MetadataProvingGround (Approved Direction 03 Pure Monolith 3-A)", () => {
  beforeEach(() => {
    MotionGlobalConfig.skipAnimations = true;
  });

  afterEach(() => {
    MotionGlobalConfig.skipAnimations = false;
  });

  it("renders the canonical Direction 03 Pure Monolith (3-A) showcase with zero diagnostic switcher noise", () => {
    render(<MetadataProvingGround initialProducts={mockProducts} />);

    // Header title and standard label
    expect(screen.getByText("The Pure Monolith (3-A)")).toBeInTheDocument();
    expect(screen.getByText(/Canonical Standard · Direction 03 Approved/i)).toBeInTheDocument();
    expect(screen.getByText(/Storefront Production Standard/i)).toBeInTheDocument();

    // Verify diagnostic switchers are completely absent
    expect(screen.queryByText(/Side-by-Side \(Lagos High-Life\)/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/3-B Split Horizon/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/3-C Dossier Capsule/i)).not.toBeInTheDocument();

    // Verify the three architectural pillars of 3-A
    expect(screen.getByText("Full-Width Title Breathing Room")).toBeInTheDocument();
    expect(screen.getByText("Rock-Solid Anchored Price")).toBeInTheDocument();
    expect(screen.getByText("Dynamic Hover Cross-Fade")).toBeInTheDocument();

    // Verify products are rendered
    expect(screen.getByText("Lagos High-Life Heavyweight Tee")).toBeInTheDocument();
    expect(screen.getByText("Monolith Oversized Zip Hoodie")).toBeInTheDocument();
  });
});
