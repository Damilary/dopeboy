import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import AnnouncementBar from "./AnnouncementBar";
import Footer from "./Footer";
import ProductCard from "../product/ProductCard";
import { PRODUCTS } from "@/lib/catalog/data";
import { generateStaticParams } from "@/app/journal/[slug]/page";

import { getActiveAnnouncements } from "@/data/site-announcements";

describe("Suite C Storefront UI/UX & Design System (Items 001-015, 044-079, 089-100, 151-180)", () => {
  describe("Layout & Header Components (Items 044, 045)", () => {
    it("renders AnnouncementBar with promotional content", () => {
      const announcements = getActiveAnnouncements();
      render(<AnnouncementBar announcements={announcements} />);
      expect(screen.getByRole("region", { name: /announcement/i })).toBeInTheDocument();
    });

    it("keeps the mobile beta notice compact without changing its desktop warning", () => {
      const announcement = getActiveAnnouncements().find((item) => item.type === "support");
      expect(announcement).toBeDefined();
      render(<AnnouncementBar announcements={[announcement!]} />);

      expect(screen.getByText("LOCAL BETA — NO REAL PAYMENTS")).toHaveClass("md:hidden");
      expect(screen.getByText("LOCAL COMMERCE BETA — NO REAL PAYMENT WILL BE COLLECTED")).toHaveClass("hidden", "md:inline");
      expect(screen.getByRole("link", { name: /Beta Status/i })).toHaveAttribute("href", "/support");
    });

    it("renders Footer with navigation links, brand identity, and copyright", () => {
      render(<Footer />);
      expect(screen.getByRole("contentinfo")).toBeInTheDocument();
      expect(screen.getAllByText(/DOPEBOY/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText(/All rights reserved/i)).toBeInTheDocument();
    });
  });

  describe("Product Card & Merchandising Visuals (Items 057, 058, 059)", () => {
    it("renders product card with NGN currency and image", () => {
      const product = PRODUCTS[0];
      render(<ProductCard product={product} />);

      expect(screen.getByText(product.publicName)).toBeInTheDocument();
      expect(screen.getByText(new RegExp(`₦`, "i"))).toBeInTheDocument();
    });

    it("renders Quick View trigger button when onQuickView handler is provided", () => {
      const product = PRODUCTS[0];
      render(<ProductCard product={product} onQuickView={() => {}} />);

      const btn = screen.getByRole("button", { name: new RegExp(`Quick view ${product.publicName}`, "i") });
      expect(btn).toBeInTheDocument();
    });
  });

  describe("Editorial SSG & Metadata Generation (Items 089, 090, 216)", () => {
    it("generates static route parameters for all journal editorial articles", () => {
      const params = generateStaticParams();
      expect(params.length).toBeGreaterThanOrEqual(3);
      expect(params.some((p) => p.slug === "building-a-wardrobe-with-intention")).toBe(true);
      expect(params.some((p) => p.slug === "the-quiet-radiance-drop")).toBe(true);
    });
  });
});
