"use client";
import Image from "next/image";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, X } from "lucide-react";
import { PRODUCTS } from "@/lib/catalog/data";
import { useCart } from "@/lib/cart/cartStore";
import useFocusTrap from "@/lib/hooks/useFocusTrap";
import type { Product } from "@/types/commerce";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "featured", label: "Featured Collection" },
  { id: "new-arrivals", label: "New Arrivals" },
  { id: "essentials", label: "Essentials" },
];

const SIZES = ["XS", "S", "M", "L", "XL", "2XL", "3XL"];

interface ScrollGridProductCardProps {
  product: Product;
}

function ScrollGridProductCard({ product }: ScrollGridProductCardProps) {
  const { addItem, openCart } = useCart();
  const [mobileSizeOpen, setMobileSizeOpen] = useState(false);
  const [selectedMobileSize, setSelectedMobileSize] = useState<string | null>(null);

  const drawerRef = useFocusTrap(mobileSizeOpen, () => setMobileSizeOpen(false));

  useEffect(() => {
    if (!mobileSizeOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileSizeOpen]);

  const formatPrice = (amount: number, currency: string) =>
    new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      minimumFractionDigits: 0,
    }).format(amount);

  const img1 = product.images[0];
  const img2 = product.images[1] || product.images[0];

  const handleSizeClick = (size: string) => {
    const variant = product.variants.find(
      (v) => v.options.size?.toUpperCase() === size.toUpperCase()
    );
    if (variant && variant.availability !== "out_of_stock") {
      addItem(product, variant, 1);
      openCart();
    }
  };

  const handleMobileAdd = () => {
    if (!selectedMobileSize) return;
    const variant = product.variants.find(
      (v) => v.options.size?.toUpperCase() === selectedMobileSize.toUpperCase()
    );
    if (variant && variant.availability !== "out_of_stock") {
      addItem(product, variant, 1);
      setMobileSizeOpen(false);
      setSelectedMobileSize(null);
      openCart();
    }
  };

  return (
    <>
      <div className="relative group flex flex-col gap-3 w-[260px] sm:w-[280px] md:w-[320px] lg:w-[360px] shrink-0 snap-start">
        {/* Media Wrapper */}
        <div className="relative aspect-[3/4] overflow-hidden bg-neutral-100 border border-neutral-100">
          <Link href={`/product/${product.slug}`} className="absolute inset-0" tabIndex={-1} aria-hidden>
            {img1 && (
              <Image unoptimized width={1000} height={1000}
                src={img1.url}
                alt={img1.altText || product.publicName}
                className="absolute inset-0 object-cover w-full h-full transition-transform duration-700 group-hover:scale-105"
                loading="lazy"
              />
            )}
            {img2 && (
              <Image unoptimized width={1000} height={1000}
                src={img2.url}
                alt={img2.altText || product.publicName}
                className="absolute inset-0 object-cover w-full h-full opacity-0 transition-opacity duration-500 md:group-hover:opacity-100"
                loading="lazy"
              />
            )}
          </Link>

          {/* Badges */}
          <div className="absolute top-3 left-3 flex flex-col gap-1 pointer-events-none z-10">
            {product.newArrival && (
              <span className="bg-white text-neutral-900 text-[9px] uppercase font-bold tracking-widest px-2 py-1 border border-neutral-900">
                New Concept
              </span>
            )}
            {product.bestseller && (
              <span className="bg-neutral-900 text-white text-[9px] uppercase font-bold tracking-widest px-2 py-1">
                Concept Pick
              </span>
            )}
          </div>

          {/* Desktop Hover Sizing Row (Ashluxe Inspired) */}
          <div className="absolute left-3 right-3 bottom-4 z-10 grid grid-cols-7 gap-1 bg-white/95 p-1.5 shadow-lg border border-neutral-100 transition-all duration-300 opacity-0 translate-y-3 pointer-events-none md:group-hover:opacity-100 md:group-hover:translate-y-0 md:group-hover:pointer-events-auto">
            {SIZES.map((size) => {
              const variant = product.variants.find(
                (v) => v.options.size?.toUpperCase() === size.toUpperCase()
              );
              const isAvailable = variant && variant.availability !== "out_of_stock";

              return (
                <button
                  key={size}
                  type="button"
                  disabled={!isAvailable}
                  onClick={() => handleSizeClick(size)}
                  className={cn(
                    "h-8 text-[10px] font-bold uppercase tracking-wider transition-all duration-150 flex items-center justify-center border",
                    isAvailable
                      ? "border-neutral-900 text-neutral-900 hover:bg-neutral-900 hover:text-white"
                      : "border-neutral-200 text-neutral-300 line-through bg-neutral-50 cursor-not-allowed"
                  )}
                  aria-label={isAvailable ? `Add ${product.publicName} in size ${size}` : `${size} size unavailable`}
                >
                  {size}
                </button>
              );
            })}
          </div>

          {/* Mobile "+" Add Button */}
          <button
            onClick={() => setMobileSizeOpen(true)}
            className="absolute bottom-3 right-3 z-10 md:hidden w-10 h-10 rounded-full bg-white text-neutral-900 shadow-md border border-neutral-200 flex items-center justify-center hover:bg-neutral-50 active:scale-95 transition-all"
            aria-label={`Select size for ${product.publicName}`}
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>

        {/* Info Area */}
        <div className="flex flex-col gap-1">
          <Link
            href={`/product/${product.slug}`}
            className="text-xs font-bold uppercase tracking-widest hover:text-neutral-500 transition-colors leading-snug"
          >
            {product.publicName}
          </Link>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-neutral-600">
              {formatPrice(product.retailPrice, product.currency)}
            </span>
            {product.compareAtPrice && product.compareAtPrice > product.retailPrice && (
              <span className="text-xs text-neutral-400 line-through">
                {formatPrice(product.compareAtPrice, product.currency)}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Drawer Sheet Backdrop & Panel */}
      {mobileSizeOpen && (
        <>
          {/* Backdrop Overlay */}
          <div
            onClick={() => setMobileSizeOpen(false)}
            className="fixed inset-0 bg-black/45 z-[998] transition-opacity duration-300"
          />

          {/* Sizing Sheet Panel */}
          <div
            ref={drawerRef as React.RefObject<HTMLDivElement>}
            className="fixed bottom-0 left-0 right-0 z-[999] bg-white border-t border-neutral-200 p-6 pb-8 shadow-2xl rounded-t-xl transition-all max-h-[85vh] overflow-y-auto flex flex-col gap-5 md:hidden"
            role="dialog"
            aria-modal="true"
            aria-labelledby="select-size-title"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
              <h3 id="select-size-title" className="text-sm font-bold uppercase tracking-widest text-neutral-800">
                Select Size
              </h3>
              <button
                onClick={() => setMobileSizeOpen(false)}
                className="p-1 text-neutral-500 hover:text-neutral-800"
                aria-label="Close sheet"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Product Details Row */}
            <div className="flex gap-4">
              {img1 && (
                <Image unoptimized width={1000} height={1000}
                  src={img1.url}
                  alt={product.publicName}
                  className="w-16 h-20 object-cover bg-neutral-50 border border-neutral-100"
                />
              )}
              <div className="flex flex-col justify-center">
                <p className="text-xs font-bold uppercase tracking-widest text-neutral-800">{product.publicName}</p>
                <p className="text-xs text-neutral-500 font-medium mt-1">
                  {formatPrice(product.retailPrice, product.currency)}
                </p>
              </div>
            </div>

            {/* Sizing Grid Option selection */}
            <div className="grid grid-cols-4 gap-2">
              {SIZES.map((size) => {
                const variant = product.variants.find(
                  (v) => v.options.size?.toUpperCase() === size.toUpperCase()
                );
                const isAvailable = variant && variant.availability !== "out_of_stock";

                return (
                  <button
                    key={size}
                    type="button"
                    disabled={!isAvailable}
                    onClick={() => isAvailable && setSelectedMobileSize(size)}
                    className={cn(
                      "h-12 text-xs font-bold uppercase tracking-wider flex items-center justify-center border transition-all",
                      isAvailable
                        ? selectedMobileSize === size
                          ? "border-neutral-900 bg-neutral-900 text-white"
                          : "border-neutral-300 text-neutral-800 hover:border-neutral-950"
                        : "border-neutral-100 text-neutral-300 line-through bg-neutral-50 cursor-not-allowed"
                    )}
                  >
                    {size}
                  </button>
                );
              })}
            </div>

            {/* Action button */}
            <button
              onClick={handleMobileAdd}
              disabled={!selectedMobileSize}
              className={cn(
                "w-full py-4 text-xs font-bold uppercase tracking-widest transition-all duration-300 mt-2",
                selectedMobileSize
                  ? "bg-neutral-950 text-white hover:bg-neutral-850 active:scale-95"
                  : "bg-neutral-200 text-neutral-400 cursor-not-allowed"
              )}
            >
              Add to Cart
            </button>
          </div>
        </>
      )}
    </>
  );
}

export default function ProductScrollGrid() {
  const [activeTab, setActiveTab] = useState("featured");

  const filteredProducts = PRODUCTS.filter((product) => {
    if (activeTab === "featured") {
      return product.featured || product.newArrival;
    }
    if (activeTab === "new-arrivals") {
      return product.collections.includes("new-arrivals");
    }
    if (activeTab === "essentials") {
      return product.collections.includes("essentials");
    }
    return true;
  });

  return (
    <section className="py-16 md:py-24 border-b border-neutral-100">
      {/* List Title Area */}
      <div className="flex items-center justify-between px-4 md:px-8 mb-8 md:mb-10">
        {/* Tabs on Left */}
        <ul className="flex items-center gap-6 md:gap-8">
          {TABS.map((tab) => (
            <li key={tab.id}>
              <button
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "text-xs md:text-sm font-bold uppercase tracking-widest pb-1 border-b-2 transition-all",
                  activeTab === tab.id
                    ? "border-neutral-900 text-neutral-900"
                    : "border-transparent text-neutral-400 hover:text-neutral-600"
                )}
              >
                {tab.label}
              </button>
            </li>
          ))}
        </ul>

        {/* Action Link on Right */}
        <Link
          href="/shop"
          className="text-xs md:text-sm font-bold uppercase tracking-widest text-neutral-700 border-b border-neutral-900 pb-0.5 hover:opacity-60 transition-opacity"
        >
          View All
        </Link>
      </div>

      {/* Horizontal Scroll Grid Area */}
      <div className="flex gap-4 overflow-x-auto px-4 md:px-8 pb-6 snap-x snap-mandatory scroll-smooth scrollbar-hide">
        {filteredProducts.map((product) => (
          <ScrollGridProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
