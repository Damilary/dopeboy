"use client";

import { useEffect, useRef, useState } from "react";
import { ShoppingBag, Check } from "lucide-react";
import type { Product } from "@/types/commerce";
import { useCart } from "@/lib/cart/cartStore";
import { cn } from "@/lib/utils";

// Map color labels to exact hex values for custom swatches
const COLOR_HEX_MAP: Record<string, string> = {
  charcoal: "#3A3B3C",
  gray: "#8E8E93",
  grey: "#8E8E93",
  black: "#171717",
  beige: "#E5DCD3",
  sand: "#E5DCD3",
  white: "#FFFFFF",
  cream: "#F5F2EB",
  olive: "#4B5320",
};

const getColorHex = (colorName: string): string => {
  const normalized = colorName.toLowerCase();
  for (const [key, value] of Object.entries(COLOR_HEX_MAP)) {
    if (normalized.includes(key)) return value;
  }
  return "#D1D5DB"; // neutral grey fallback
};

interface ProductFormProps {
  product: Product;
}

export default function ProductForm({ product }: ProductFormProps) {
  const { addItem, openCart } = useCart();
  const primaryAddButtonRef = useRef<HTMLButtonElement>(null);

  const sizes = Array.from(
    new Set(product.variants.map((v) => v.options?.size).filter(Boolean))
  ) as string[];

  const colors = Array.from(
    new Set(product.variants.map((v) => v.options?.color).filter(Boolean))
  ) as string[];

  const [selectedSize, setSelectedSize] = useState<string | null>(sizes[0] || null);
  const [selectedColor, setSelectedColor] = useState<string | null>(colors[0] || null);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [showMobileStickyBar, setShowMobileStickyBar] = useState(false);

  useEffect(() => {
    const primaryAddButton = primaryAddButtonRef.current;
    if (!primaryAddButton || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(([entry]) => {
      setShowMobileStickyBar(entry.boundingClientRect.bottom <= 0);
    });
    observer.observe(primaryAddButton);

    return () => observer.disconnect();
  }, []);

  const selectedVariant = product.variants.find(
    (v) => v.options?.size === selectedSize && v.options?.color === selectedColor
  ) ?? product.variants.find((v) => v.options?.size === selectedSize) ?? product.variants[0];

  const isAvailable = selectedVariant?.availability !== "out_of_stock";

  const handleAddToCart = () => {
    if (!selectedVariant || !isAvailable) return;
    addItem(product, selectedVariant, quantity);
    setAdded(true);
    setTimeout(() => {
      setAdded(false);
      openCart();
    }, 900);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Color Selector */}
      {colors.length > 1 && (
        <div className="flex flex-col gap-2">
          <span className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">
            Color: <span className="font-normal text-neutral-900">{selectedColor}</span>
          </span>
          <div className="flex flex-wrap gap-2">
            {colors.map((color) => {
              const colorVariants = product.variants.filter((v) => v.options?.color === color);
              const allOOS = colorVariants.every((v) => v.availability === "out_of_stock");
              const isSelected = selectedColor === color;
              return (
                <button
                  key={color}
                  onClick={() => setSelectedColor(color)}
                  disabled={allOOS}
                  title={color}
                  aria-label={`Select color ${color}`}
                  aria-pressed={isSelected}
                  className={cn(
                    "w-6 h-6 rounded-full border transition-all cursor-pointer relative flex items-center justify-center",
                    isSelected
                      ? "border-neutral-900 ring-2 ring-offset-1 ring-neutral-900 scale-105"
                      : "border-neutral-200 hover:border-neutral-400",
                    allOOS && "opacity-35 cursor-not-allowed line-through"
                  )}
                  style={{ backgroundColor: getColorHex(color) }}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* Controls Container: Size & Quantity side-by-side */}
      <div className="flex items-end gap-3">
        {/* Size Dropdown */}
        {sizes.length > 0 && (
          <div className="flex-1 flex flex-col gap-2">
            <label htmlFor="size-selector" className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">
              Size
            </label>
            <div className="relative">
              <select
                id="size-selector"
                value={selectedSize || ""}
                onChange={(e) => setSelectedSize(e.target.value)}
                className="w-full h-11 appearance-none border border-neutral-200 rounded-[8px] bg-white px-4 text-xs font-bold uppercase tracking-wider text-neutral-900 focus:outline-none focus:border-neutral-900 focus:ring-1 focus:ring-neutral-900 cursor-pointer"
              >
                {sizes.map((size) => {
                  const variantForSize = product.variants.find(
                    (v) => v.options?.size === size && v.options?.color === selectedColor
                  ) ?? product.variants.find((v) => v.options?.size === size);
                  const isOOS = variantForSize?.availability === "out_of_stock";
                  return (
                    <option key={size} value={size} disabled={isOOS}>
                      {size} {isOOS ? "(Out of Stock)" : ""}
                    </option>
                  );
                })}
              </select>
              <div className="absolute inset-y-0 right-3 flex items-center pointer-events-none text-neutral-500">
                <svg width="10" height="6" viewBox="0 0 10 6" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M1 1L5 5L9 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
            </div>
          </div>
        )}

        {/* Quantity */}
        <div className="flex flex-col gap-2">
          <label className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">
            Qty
          </label>
          <div className="flex items-center border border-neutral-200 rounded-[8px] h-11 bg-white overflow-hidden shrink-0">
            <button
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="w-10 h-full flex items-center justify-center hover:bg-neutral-50 transition-colors text-base cursor-pointer text-neutral-500"
              aria-label="Decrease quantity"
            >
              −
            </button>
            <span className="w-6 text-center text-xs font-bold text-neutral-900">{quantity}</span>
            <button
              onClick={() => setQuantity((q) => q + 1)}
              className="w-10 h-full flex items-center justify-center hover:bg-neutral-50 transition-colors text-base cursor-pointer text-neutral-500"
              aria-label="Increase quantity"
            >
              +
            </button>
          </div>
        </div>
      </div>

      {/* Seeded catalogue availability state */}
      {selectedVariant?.availability === "low_stock" && (
        <p className="text-[10px] font-bold text-amber-600 uppercase tracking-widest leading-none mt-1">
          Limited in concept catalogue
        </p>
      )}

      {/* Add to bag */}
      <div className="w-full mt-1">
        <button
          ref={primaryAddButtonRef}
          onClick={handleAddToCart}
          disabled={!isAvailable || added}
          className={cn(
            "w-full h-14 uppercase font-bold tracking-widest text-[11px] md:text-xs transition-all flex items-center justify-center gap-2.5 rounded-full cursor-pointer",
            added
              ? "bg-green-600 text-white"
              : isAvailable
              ? "bg-neutral-950 text-white hover:bg-neutral-800"
              : "bg-neutral-100 text-neutral-400 cursor-not-allowed"
          )}
        >
          {added ? (
            <>
              <Check className="w-4 h-4" /> Added to Bag
            </>
          ) : isAvailable ? (
            <>
              <ShoppingBag className="w-4 h-4 stroke-[1.5]" /> Add to Bag
            </>
          ) : (
            "Out of Stock"
          )}
        </button>

      </div>

      {/* Mobile Sticky Bar */}
      {showMobileStickyBar && (
        <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur border-t border-neutral-100 z-40 px-4 py-3 flex gap-3 items-center">
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold truncate">{product.publicName}</p>
            <p className="text-xs text-neutral-500">
              {selectedSize && `Size: ${selectedSize}`}
              {selectedSize && selectedColor && " · "}
              {selectedColor}
            </p>
          </div>
          <button
            onClick={handleAddToCart}
            disabled={!isAvailable || added}
            className={cn(
              "shrink-0 px-6 py-3 text-xs font-bold uppercase tracking-widest transition-all flex items-center gap-2 rounded-full",
              added
                ? "bg-green-600 text-white"
                : isAvailable
                ? "bg-neutral-950 text-white"
                : "bg-neutral-200 text-neutral-400 cursor-not-allowed"
            )}
          >
            {added ? <Check className="w-3.5 h-3.5" /> : <ShoppingBag className="w-3.5 h-3.5" />}
            {added ? "Added!" : isAvailable ? `₦${product.retailPrice.toLocaleString("en-NG")}` : "OOS"}
          </button>
        </div>
      )}
    </div>
  );
}
