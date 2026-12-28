"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Check, ShoppingBag } from "lucide-react";
import LabNavigation from "@/components/lab/LabNavigation";
import MiniCart from "@/components/cart/MiniCart";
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

export default function EditorialMomentProvingGround() {
  const { addItem, itemCount, openCart } = useCart();
  const [selectedSize, setSelectedSize] = useState<string>("L");
  const [isAdding, setIsAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const [viewMode, setViewMode] = useState<"desktop-split" | "mobile-stack">("desktop-split");

  const product = MONOLITH_HERO_PRODUCT;
  const currentVariant = product.variants.find((v) => v.options?.size === selectedSize) || product.variants[0];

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
    <div className="min-h-screen bg-[#FAF8F5] text-neutral-900 flex flex-col font-sans selection:bg-[#FDE68A] selection:text-neutral-950">
      {/* Universal Lab Header */}
      <LabNavigation activeTab="editorial-moment" />

      {/* ── Minimal Lab Telemetry Controls (Ultra-Thin Bar) ── */}
      <div className="bg-white border-b border-[#E5E0D8] px-4 md:px-8 py-2 z-20 shrink-0">
        <div className="container mx-auto max-w-[1440px] flex items-center justify-between gap-3 text-xs font-mono">
          <div className="flex items-center gap-2.5">
            <span className="text-neutral-400 font-bold uppercase tracking-widest text-[10px]">
              Stage 4 Proving Ground
            </span>
            <span className="text-neutral-300">/</span>
            <span className="font-bold text-neutral-900 uppercase tracking-wider text-[11px]">
              Full Viewport Editorial Split
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Viewport Simulation Controls */}
            <div className="flex items-center gap-1 bg-[#FAF8F5] p-0.5 rounded-md border border-[#E5E0D8]">
              <button
                type="button"
                onClick={() => setViewMode("desktop-split")}
                className={cn(
                  "px-2.5 py-1 rounded-[4px] text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer",
                  viewMode === "desktop-split" ? "bg-white text-neutral-950 shadow-xs" : "text-neutral-500 hover:text-neutral-900"
                )}
              >
                Full Screen
              </button>
              <button
                type="button"
                onClick={() => setViewMode("mobile-stack")}
                className={cn(
                  "px-2.5 py-1 rounded-[4px] text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer",
                  viewMode === "mobile-stack" ? "bg-white text-neutral-950 shadow-xs" : "text-neutral-500 hover:text-neutral-900"
                )}
              >
                Mobile
              </button>
            </div>

            {/* Quick Bag Trigger */}
            <button
              type="button"
              onClick={() => openCart()}
              className="flex items-center gap-1.5 text-neutral-700 hover:text-neutral-950 text-[11px] font-bold cursor-pointer border-l border-[#E5E0D8] pl-3"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Bag ({itemCount})</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── Main Viewport Canvas (EDGE-TO-EDGE FULL VIEWPORT) ── */}
      <main className="flex-1 flex flex-col w-full p-0 m-0">
        {viewMode === "mobile-stack" ? (
          /* Mobile Preview Frame */
          <div className="flex-1 flex items-center justify-center p-4 sm:p-8 bg-neutral-200/50">
            <div className="w-full max-w-[420px] rounded-[24px] overflow-hidden shadow-2xl border border-neutral-300 bg-white">
              <section aria-labelledby="editorial-moment-title" className="w-full bg-[#FAF8F5] flex flex-col">
                <div className="relative w-full h-[520px] bg-neutral-950">
                  <Image
                    src={product.images[0].url}
                    alt={product.images[0].altText}
                    fill
                    priority
                    sizes="420px"
                    className="object-cover object-center"
                  />
                </div>
                <div className="p-7 flex flex-col justify-between bg-[#FAF8F5]">
                  <div>
                    <p className="text-[10px] font-mono font-bold tracking-[0.25em] uppercase text-neutral-400 mb-2">
                      Look 01
                    </p>
                    <h2
                      id="editorial-moment-title"
                      className="text-3xl font-serif font-normal tracking-tight uppercase leading-[1.05] text-neutral-950 mb-2"
                    >
                      {product.publicName}
                    </h2>
                    <p className="font-mono text-xl font-bold tabular-nums text-neutral-950 mb-4">
                      {formatCurrency(product.retailPrice)}
                    </p>
                    <p className="text-xs text-neutral-600 leading-relaxed font-normal mb-6">
                      Double-faced 500 GSM Portuguese French Terry with matte gunmetal dual hardware. A sculptural silhouette engineered for movement.
                    </p>
                  </div>
                  <div>
                    <div className="mb-4">
                      <p className="text-[10px] font-mono font-bold tracking-[0.2em] uppercase text-neutral-400 mb-2">
                        Size
                      </p>
                      <div className="grid grid-cols-4 gap-2">
                        {["S", "M", "L", "XL"].map((size) => {
                          const isSelected = selectedSize === size;
                          return (
                            <button
                              key={size}
                              type="button"
                              onClick={() => setSelectedSize(size)}
                              className={cn(
                                "min-h-[44px] flex items-center justify-center font-mono text-xs font-bold uppercase transition-all rounded-[3px] border cursor-pointer",
                                isSelected ? "bg-neutral-950 text-white border-neutral-950 shadow-xs" : "bg-white text-neutral-800 border-[#DCD6CA]"
                              )}
                            >
                              <span>{size}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddToCart}
                      disabled={isAdding}
                      className={cn(
                        "w-full min-h-[50px] px-8 rounded-[3px] font-mono text-xs font-bold uppercase tracking-[0.2em] transition-all flex items-center justify-center gap-2 cursor-pointer select-none",
                        justAdded ? "bg-emerald-950 text-white" : "bg-neutral-950 hover:bg-neutral-800 text-white"
                      )}
                    >
                      {isAdding ? "Securing..." : justAdded ? "Added to Bag" : `Acquire Piece — ${formatCurrency(product.retailPrice)}`}
                    </button>
                  </div>
                </div>
              </section>
            </div>
          </div>
        ) : (
          /* ========================================================================= */
          /* SECTION 04: EDITORIAL PRODUCT MOMENT — FULL-BLEED ARCHITECTURAL VIEWPORT   */
          /* ========================================================================= */
          <section
            aria-labelledby="editorial-moment-title"
            className="w-full flex-1 min-h-[calc(100dvh-53px)] lg:h-[calc(100dvh-53px)] bg-[#FAF8F5] text-neutral-900 grid grid-cols-1 lg:grid-cols-12 overflow-hidden"
          >
            {/* ── LEFT: 58% FULL-BLEED CINEMATIC PHOTOGRAPHY (EDGE-TO-EDGE) ── */}
            <div className="lg:col-span-7 xl:col-span-7 relative w-full h-[70dvh] lg:h-full min-h-[500px] lg:min-h-full bg-neutral-950 overflow-hidden select-none">
              <Image
                src={product.images[0].url}
                alt={product.images[0].altText}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 58vw"
                className="object-cover object-center"
              />
            </div>

            {/* ── RIGHT: 42% ARCHITECTURAL GALLERY DOSSIER (WHISPER QUIET) ── */}
            <div className="lg:col-span-5 xl:col-span-5 flex flex-col justify-between p-8 sm:p-12 md:p-16 lg:p-20 xl:p-24 bg-[#FAF8F5] border-t lg:border-t-0 lg:border-l border-[#E5E0D8]">
              {/* Upper Region */}
              <div className="max-w-xl">
                <p className="text-xs font-mono font-bold tracking-[0.25em] uppercase text-neutral-400 mb-4">
                  Look 01
                </p>

                <h2
                  id="editorial-moment-title"
                  className="text-4xl sm:text-5xl lg:text-[54px] xl:text-[64px] font-serif font-normal tracking-tight uppercase leading-[0.98] text-neutral-950 mb-4"
                >
                  {product.publicName}
                </h2>

                <p className="font-mono text-2xl lg:text-3xl font-bold tabular-nums text-neutral-950 mb-8">
                  {formatCurrency(product.retailPrice)}
                </p>

                <p className="text-sm sm:text-base text-neutral-600 leading-relaxed font-normal max-w-lg">
                  Double-faced 500 GSM Portuguese French Terry with matte gunmetal dual hardware. 
                  A sculptural silhouette engineered for movement.
                </p>
              </div>

              {/* Lower Region: Conversion Bridge */}
              <div className="pt-10 lg:pt-16 max-w-xl">
                {/* Size Selector */}
                <div className="mb-6">
                  <p className="text-xs font-mono font-bold tracking-[0.2em] uppercase text-neutral-400 mb-3">
                    Size
                  </p>
                  <div className="flex items-center gap-3">
                    {["S", "M", "L", "XL"].map((size) => {
                      const isSelected = selectedSize === size;
                      return (
                        <button
                          key={size}
                          type="button"
                          onClick={() => setSelectedSize(size)}
                          className={cn(
                            "w-12 h-12 min-h-[48px] flex items-center justify-center font-mono text-xs font-bold uppercase transition-all rounded-[3px] border cursor-pointer",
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
                    "w-full min-h-[56px] px-8 rounded-[3px] font-mono text-xs font-bold uppercase tracking-[0.22em] transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs select-none",
                    justAdded
                      ? "bg-emerald-950 text-white"
                      : "bg-neutral-950 hover:bg-neutral-800 active:scale-[0.99] text-white"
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
        )}
      </main>

      {/* Mount Live Shopping Trinity */}
      <MiniCart />
    </div>
  );
}
