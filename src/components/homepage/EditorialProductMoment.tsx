"use client";

import React, { useState, useRef } from "react";
import Image from "next/image";
import { Check } from "lucide-react";
import { useCart } from "@/lib/cart/cartStore";
import { formatCurrency } from "@/lib/utils/currency";
import type { PublicProduct } from "@/types/commerce";
import { cn } from "@/lib/utils";

// Official WhatsApp Brand Icon
function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M17.472 14.382c-.301-.15-1.78-.878-2.056-.979-.276-.1-.476-.15-.677.15-.2.301-.777.979-.953 1.18-.175.2-.351.226-.652.075-.301-.15-1.27-.468-2.42-1.493-.895-.798-1.5-1.783-1.676-2.084-.175-.301-.019-.464.132-.614.136-.135.301-.351.452-.527.15-.175.2-.301.301-.502.1-.2.05-.376-.025-.527-.075-.15-.677-1.631-.928-2.234-.244-.588-.493-.508-.677-.518-.175-.009-.376-.011-.577-.011-.2 0-.527.075-.803.376-.276.301-1.053 1.029-1.053 2.509 0 1.48 1.079 2.909 1.229 3.11.15.2 2.123 3.242 5.143 4.548.718.311 1.279.497 1.716.636.722.23 1.379.197 1.898.12.578-.087 1.78-.727 2.031-1.429.251-.702.251-1.304.175-1.43-.075-.125-.276-.2-.577-.35zM12.04 2C6.51 2 2.02 6.49 2.02 12.02c0 1.78.47 3.51 1.36 5.04L2 22.04l5.12-1.34c1.48.81 3.15 1.24 4.92 1.24 5.53 0 10.02-4.49 10.02-10.02C22.06 6.49 17.57 2 12.04 2z" />
    </svg>
  );
}

// Canonical Monolith Showcase Product Definition
export const MONOLITH_HERO_PRODUCT: PublicProduct = {
  id: "prod-9",
  slug: "monolith-oversized-zip-hoodie",
  publicName: "Monolith Oversized Zip Hoodie",
  publicDescription:
    "Minimalist ultra-heavyweight 500 GSM zip hoodie with custom matte black YKK dual zippers.",
  category: "knitwear",
  collections: ["essentials", "streetwear"],
  images: [
    {
      id: "img-editorial-monolith",
      url: "/images/editorial-monolith-lookbook.jpg",
      altText: "Monolith Oversized Zip Hoodie high-fashion editorial lookbook campaign photograph in Lagos brutalist pavilion",
    },
    {
      id: "img-editorial-monolith-back",
      url: "/images/products/Monolith_Oversized_Zip_Hoodie_Back.jpeg",
      altText: "Monolith Oversized Zip Hoodie 500 GSM Portuguese French Terry back construction and custom matte black YKK dual hardware detail",
    },
  ],
  variants: [
    {
      id: "v-9-s",
      name: "Small",
      sku: "DPB-MOZ-HD-S",
      availability: "in_stock",
      price: 62000,
      options: { size: "S", color: "Slate Black" },
    },
    {
      id: "v-9-m",
      name: "Medium",
      sku: "DPB-MOZ-HD-M",
      availability: "in_stock",
      price: 62000,
      options: { size: "M", color: "Slate Black" },
    },
    {
      id: "v-9-l",
      name: "Large",
      sku: "DPB-MOZ-HD-L",
      availability: "in_stock",
      price: 62000,
      options: { size: "L", color: "Slate Black" },
    },
    {
      id: "v-9-xl",
      name: "X-Large",
      sku: "DPB-MOZ-HD-XL",
      availability: "in_stock",
      price: 62000,
      options: { size: "XL", color: "Slate Black" },
    },
  ],
  retailPrice: 62000,
  currency: "NGN",
  availability: "in_stock",
  tags: ["zip-hoodie", "heavyweight", "minimalist"],
  bestseller: true,
  featured: true,
};

interface EditorialProductMomentProps {
  className?: string;
}

export default function EditorialProductMoment({ className }: EditorialProductMomentProps) {
  const { addItem } = useCart();
  const [selectedSize, setSelectedSize] = useState<string>("L");
  const [activeImageIndex, setActiveImageIndex] = useState<number>(0);
  const [isAdding, setIsAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const product = MONOLITH_HERO_PRODUCT;
  const currentVariant = product.variants.find((v) => v.options?.size === selectedSize) || product.variants[0];

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const container = e.currentTarget;
    const width = container.clientWidth;
    if (width > 0) {
      const newIndex = Math.round(container.scrollLeft / width);
      if (newIndex >= 0 && newIndex < product.images.length && newIndex !== activeImageIndex) {
        setActiveImageIndex(newIndex);
      }
    }
  };

  const handleSelectImage = (index: number) => {
    setActiveImageIndex(index);
    if (scrollContainerRef.current) {
      const width = scrollContainerRef.current.clientWidth || 390;
      if (typeof scrollContainerRef.current.scrollTo === "function") {
        scrollContainerRef.current.scrollTo({
          left: index * width,
          behavior: "smooth",
        });
      } else {
        scrollContainerRef.current.scrollLeft = index * width;
      }
    }
  };

  const handleAddToCart = () => {
    if (isAdding) return;
    setIsAdding(true);

    // 1. Add to global Cart Store
    addItem(product, currentVariant, 1);

    // 2. Dispatch custom event for MiniCart Shopping Trinity
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("dopeboy:cart-item-added", {
          detail: {
            product,
            variant: currentVariant,
            quantity: 1,
          },
        })
      );
    }

    setTimeout(() => {
      setIsAdding(false);
      setJustAdded(true);
      setTimeout(() => setJustAdded(false), 2000);
    }, 240);
  };

  return (
    <section
      id="editorial-product-moment"
      aria-labelledby="editorial-moment-title"
      className={cn(
        "w-full min-h-[100dvh] bg-[#FAF8F5] text-neutral-900 grid grid-cols-1 md:grid-cols-12 overflow-hidden border-b border-[#E5E0D8]",
        className
      )}
    >
      {/* ── LEFT: LOOKBOOK CINEMATIC PHOTOGRAPHY (50% Tablet / 58% Desktop / Full-Bleed Mobile) ── */}
      <div className="md:col-span-6 lg:col-span-7 xl:col-span-7 relative w-full h-[52dvh] sm:h-[60dvh] md:h-full min-h-[380px] md:min-h-[640px] lg:min-h-[100dvh] bg-neutral-950 overflow-hidden select-none">
        {/* ── Mobile Touch Swipe / Horizontal Scroll-Snap Track (< 768px) ── */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          data-testid="mobile-swipe-track"
          className="md:hidden flex w-full h-full overflow-x-auto snap-x snap-mandatory no-scrollbar [touch-action:pan-y_pinch-zoom]"
          style={{ touchAction: "pan-y pinch-zoom" }}
        >
          {product.images.map((img, idx) => (
            <div
              key={`mobile-${img.id}`}
              data-testid={`mobile-slide-${idx}`}
              className="relative w-full h-full shrink-0 snap-center"
            >
              <Image
                src={img.url}
                alt={img.altText}
                fill
                priority={idx === 0}
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover object-center"
              />
            </div>
          ))}
        </div>

        {/* ── Mobile Tactile Pagination Indicators (< 768px, >= 48px touch targets) ── */}
        <div
          role="tablist"
          aria-label="Lookbook views"
          className="md:hidden absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 bg-neutral-950/60 backdrop-blur-md px-2 py-1 rounded-full border border-white/15"
        >
          {product.images.map((img, idx) => {
            const isActive = activeImageIndex === idx;
            const label = idx === 0 ? "Lookbook" : "Hardware Detail";
            return (
              <button
                key={`mobile-indicator-${img.id}`}
                type="button"
                role="tab"
                data-testid={`mobile-indicator-${idx}`}
                aria-selected={isActive}
                aria-label={`Switch to ${label} view`}
                onClick={() => handleSelectImage(idx)}
                className="relative w-12 h-12 min-w-[48px] min-h-[48px] flex items-center justify-center cursor-pointer select-none transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
              >
                <span
                  className={cn(
                    "transition-all duration-300 rounded-full",
                    isActive
                      ? "w-6 h-2 bg-white shadow-xs"
                      : "w-2 h-2 bg-white/40 hover:bg-white/70"
                  )}
                />
                <span className="sr-only">{label}</span>
              </button>
            );
          })}
        </div>

        {/* ── Tablet & Desktop Lookbook View (>= 768px, 50/50 Tablet, 58/42 Desktop) ── */}
        <div className="hidden md:block relative w-full h-full">
          <Image
            src={product.images[activeImageIndex].url}
            alt={product.images[activeImageIndex].altText}
            fill
            priority={activeImageIndex === 0}
            sizes="(max-width: 1024px) 50vw, 58vw"
            className="object-cover object-center transition-opacity duration-300"
          />

          {/* Discreet Detail Switcher / Thumbnail Preview */}
          <div
            role="tablist"
            aria-label="Editorial perspectives"
            className="absolute bottom-6 right-6 z-20 flex items-center gap-2 bg-neutral-950/70 backdrop-blur-md p-1.5 rounded-full border border-white/15 shadow-lg"
          >
            {product.images.map((img, idx) => {
              const isActive = activeImageIndex === idx;
              const label = idx === 0 ? "Lookbook" : "Hardware Detail";
              return (
                <button
                  key={`desktop-${img.id}`}
                  type="button"
                  role="tab"
                  data-testid={`desktop-indicator-${idx}`}
                  aria-selected={isActive}
                  aria-label={`Switch perspective to ${label}`}
                  onClick={() => handleSelectImage(idx)}
                  className={cn(
                    "px-4 py-2 rounded-full font-mono text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer min-h-[48px] min-w-[48px] flex items-center justify-center",
                    isActive
                      ? "bg-white text-neutral-950 shadow-xs"
                      : "text-white/70 hover:text-white hover:bg-white/10"
                  )}
                >
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── RIGHT: ARCHITECTURAL GALLERY DOSSIER (50% Tablet / 42% Desktop / Full-Bleed Mobile) ── */}
      <div className="md:col-span-6 lg:col-span-5 xl:col-span-5 flex flex-col justify-between p-6 sm:p-8 md:p-10 lg:p-20 xl:p-24 bg-[#FAF8F5] border-t md:border-t-0 md:border-l border-[#E5E0D8]">
        {/* Upper Region */}
        <div className="max-w-xl">
          <p className="text-[10px] sm:text-xs font-mono font-bold tracking-[0.25em] uppercase text-neutral-400 mb-3 sm:mb-4">
            Look 01
          </p>

          <h2
            id="editorial-moment-title"
            className="text-3xl sm:text-5xl lg:text-[54px] xl:text-[64px] font-serif font-normal tracking-tight uppercase leading-[0.98] text-neutral-950 mb-3 sm:mb-4 break-words"
          >
            {product.publicName}
          </h2>

          <p className="font-mono text-xl sm:text-2xl lg:text-3xl font-bold tabular-nums text-neutral-950 mb-5 sm:mb-8">
            {formatCurrency(product.retailPrice)}
          </p>

          <p className="text-xs sm:text-base text-neutral-600 leading-relaxed font-normal max-w-lg">
            Double-faced 500 GSM Portuguese French Terry with matte gunmetal dual hardware. 
            A sculptural silhouette engineered for movement.
          </p>
        </div>

        {/* Lower Region: Conversion Bridge */}
        <div className="pt-8 sm:pt-10 lg:pt-16 max-w-xl">
          {/* Size Selector */}
          <div className="mb-5 sm:mb-6">
            <p className="text-[10px] sm:text-xs font-mono font-bold tracking-[0.2em] uppercase text-neutral-400 mb-2.5 sm:mb-3">
              Size
            </p>
            <div className="flex items-center gap-2 sm:gap-3">
              {["S", "M", "L", "XL"].map((size) => {
                const isSelected = selectedSize === size;
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    className={cn(
                      "w-12 h-12 min-h-[48px] min-w-[48px] flex items-center justify-center font-mono text-xs font-bold uppercase transition-all rounded-[3px] border cursor-pointer active:scale-95",
                      isSelected
                        ? "bg-neutral-950 text-white border-neutral-950 shadow-xs"
                        : "bg-white text-neutral-800 border-[#DCD6CA] hover:border-neutral-900 hover:bg-[#F5F2EB]"
                    )}
                  >
                    <span>{size}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Action Button (ZERO ARROW LAW) */}
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={isAdding}
            className={cn(
              "w-full min-h-[50px] sm:min-h-[56px] px-6 sm:px-8 rounded-[3px] font-mono text-xs font-bold uppercase tracking-[0.22em] transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs select-none active:scale-[0.98]",
              justAdded
                ? "bg-emerald-950 text-white"
                : "bg-neutral-950 hover:bg-neutral-800 text-white"
            )}
          >
            {isAdding ? (
              <span className="inline-flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                <span>Securing...</span>
              </span>
            ) : justAdded ? (
              <span className="inline-flex items-center gap-2 font-black">
                <Check className="w-4 h-4 stroke-[3]" />
                <span>Added to Bag</span>
              </span>
            ) : (
              <span>Acquire Piece — {formatCurrency(product.retailPrice)}</span>
            )}
          </button>

          {/* Private WhatsApp Stylist Inquiry (Whisper Link, ZERO ARROWS) */}
          <div className="mt-4 text-center">
            <a
              href={`https://wa.me/2340000000000?text=${encodeURIComponent(
                `Hello Dopeboy Concierge, I would like private styling assistance for the Monolith Oversized Zip Hoodie in Size ${selectedSize}.`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-xs font-mono text-neutral-500 hover:text-neutral-950 transition-colors py-1 cursor-pointer"
            >
              <WhatsAppIcon className="w-3.5 h-3.5 text-emerald-700" />
              <span>Styling consultation via WhatsApp</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
