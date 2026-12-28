"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus, Check, X, ArrowLeft } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import type { Product } from "@/types/commerce";
import { cn } from "@/lib/utils";

interface MerchandiseQuickActionSandboxProps {
  initialProducts: Product[];
}

const SPRING_TRANSITION = {
  type: "spring",
  stiffness: 400,
  damping: 30,
} as const;

type CapsuleTheme = "alabaster" | "obsidian" | "titanium";

export default function MerchandiseQuickActionSandbox({
  initialProducts,
}: MerchandiseQuickActionSandboxProps) {
  // Use top 3 products for testing the 3 capsule background treatments
  const products = initialProducts.slice(0, 3);

  const formatPrice = (amount: number) =>
    `₦${amount.toLocaleString("en-US")}`;

  if (products.length < 3) return null;

  return (
    <section
      aria-label="Quick Action Interaction Sandbox"
      className="w-full py-12 md:py-16 bg-neutral-50/70 border-b border-neutral-200/80"
    >
      <div className="container mx-auto w-full max-w-[1440px] px-4 md:px-8 flex flex-col gap-8 md:gap-10">
        {/* ── Sandbox Header ── */}
        <header className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 border-b border-neutral-200 pb-5">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 mb-2">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true" />
              <p className="font-mono text-[10px] font-bold tracking-[0.22em] uppercase text-neutral-500">
                Sandbox Review // Section 03-B · Owner Choice
              </p>
            </div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-black tracking-tighter uppercase leading-none text-neutral-950">
              Pattern C Capsule Finish Lab
            </h2>
            <p className="mt-2 text-xs md:text-sm text-neutral-500 leading-relaxed max-w-xl">
              Comparing 3 luxury glass finishes for the right-to-left Horizon Glide capsule. Unapproved patterns removed.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-[3px] font-semibold">
              [Horizon Glide: Right → Left]
            </span>
          </div>
        </header>

        {/* ── 3-Column Comparison Grid: 3 Background Finishes ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
          {/* ══════════════════════════════════════════════════════════════
              OPTION 1: FROSTED ALABASTER GLASS (LUMINOUS LIGHT)
             ══════════════════════════════════════════════════════════════ */}
          {products[0] && (
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between pb-1.5 border-b border-neutral-200">
                <span className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-neutral-950">
                  Option 1 // Frosted Alabaster
                </span>
                <span className="font-mono text-[8px] text-neutral-500 bg-white border border-neutral-200 px-2 py-0.5 rounded-[2px]">
                  Light Liquid Glass
                </span>
              </div>

              <HorizonGlideCard
                product={products[0]}
                theme="alabaster"
                formatPrice={formatPrice}
              />
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════
              OPTION 2: SMOKED OBSIDIAN GLASS (DEEP DARK)
             ══════════════════════════════════════════════════════════════ */}
          {products[1] && (
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between pb-1.5 border-b border-neutral-200">
                <span className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-neutral-950">
                  Option 2 // Smoked Obsidian
                </span>
                <span className="font-mono text-[8px] text-neutral-100 bg-neutral-950 px-2 py-0.5 rounded-[2px]">
                  Architectural Dark
                </span>
              </div>

              <HorizonGlideCard
                product={products[1]}
                theme="obsidian"
                formatPrice={formatPrice}
              />
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════════
              OPTION 3: TRANSLUCENT TITANIUM GLASS (MID-TONE NEUTRAL)
             ══════════════════════════════════════════════════════════════ */}
          {products[2] && (
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between pb-1.5 border-b border-neutral-200">
                <span className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-neutral-950">
                  Option 3 // Translucent Titanium
                </span>
                <span className="font-mono text-[8px] text-neutral-200 bg-neutral-800 px-2 py-0.5 rounded-[2px]">
                  Smoked Slate / Mid-Tone
                </span>
              </div>

              <HorizonGlideCard
                product={products[2]}
                theme="titanium"
                formatPrice={formatPrice}
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// HORIZON GLIDE CARD COMPONENT (WITH DYNAMIC THEME SUPPORT)
// ─────────────────────────────────────────────────────────────────────────────
interface HorizonGlideCardProps {
  product: Product;
  theme: CapsuleTheme;
  formatPrice: (amount: number) => string;
}

type ExpansionStage = "idle" | "size" | "color" | "added";

function HorizonGlideCard({ product, theme, formatPrice }: HorizonGlideCardProps) {
  const [stage, setStage] = useState<ExpansionStage>("idle");
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);

  // Available options
  const availableSizes = ["S", "M", "L", "XL"];
  const availableColors = ["Noir", "Vintage Wash", "Slate"];

  const handleReset = () => {
    setStage("idle");
    setSelectedSize(null);
    setSelectedColor(null);
  };

  const handleSelectSize = (size: string) => {
    setSelectedSize(size);
    setStage("color");
  };

  const handleSelectColor = (color: string) => {
    setSelectedColor(color);
    setStage("added");
    setTimeout(() => {
      handleReset();
    }, 2200);
  };

  const handleBackToSize = () => {
    setSelectedColor(null);
    setStage("size");
  };

  // ── Style configurations per theme ──
  const themeStyles = {
    alabaster: {
      idleButton:
        "bg-white/80 hover:bg-white text-neutral-950 border border-white/90 shadow-md",
      capsule:
        "bg-white/90 backdrop-blur-xl border border-neutral-200/80 text-neutral-950 shadow-[0_8px_30px_rgba(0,0,0,0.12)]",
      divider: "border-neutral-200",
      label: "text-neutral-400",
      pills:
        "text-neutral-700 hover:text-neutral-950 hover:bg-neutral-100/90",
      backBtn:
        "text-neutral-500 hover:text-neutral-950 hover:bg-neutral-100",
      selectedBadge:
        "bg-neutral-950 text-white",
      addedCapsule:
        "bg-neutral-950 text-white shadow-2xl border border-neutral-800",
      addedIcon: "bg-white text-neutral-950",
    },
    obsidian: {
      idleButton:
        "bg-neutral-950/70 hover:bg-neutral-950 text-white border border-white/20 shadow-md",
      capsule:
        "bg-neutral-950/95 backdrop-blur-xl border border-white/20 text-white shadow-[0_8px_30px_rgba(0,0,0,0.4)]",
      divider: "border-neutral-700",
      label: "text-neutral-400",
      pills:
        "text-neutral-300 hover:text-white hover:bg-white/20",
      backBtn:
        "text-neutral-400 hover:text-white hover:bg-white/20",
      selectedBadge:
        "bg-white text-neutral-950",
      addedCapsule:
        "bg-white text-neutral-950 shadow-2xl border border-neutral-200",
      addedIcon: "bg-neutral-950 text-white",
    },
    titanium: {
      idleButton:
        "bg-neutral-800/70 hover:bg-neutral-800 text-white border border-white/25 shadow-md",
      capsule:
        "bg-neutral-900/80 backdrop-blur-xl border border-neutral-700/70 text-neutral-100 shadow-[0_8px_30px_rgba(0,0,0,0.25)]",
      divider: "border-neutral-700",
      label: "text-neutral-400",
      pills:
        "text-neutral-300 hover:text-white hover:bg-white/15",
      backBtn:
        "text-neutral-400 hover:text-white hover:bg-white/15",
      selectedBadge:
        "bg-neutral-100 text-neutral-950",
      addedCapsule:
        "bg-neutral-100 text-neutral-950 shadow-2xl border border-white/40",
      addedIcon: "bg-neutral-950 text-white",
    },
  }[theme];

  return (
    <div className="group flex flex-col gap-3">
      {/* ── Image Container ── */}
      <div className="relative aspect-[3/4] overflow-hidden bg-neutral-100 rounded-[4px]">
        <Link href={`/product/${product.slug}`} className="absolute inset-0" tabIndex={-1} aria-hidden>
          {product.images[0] && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={product.images[0].url}
              alt={product.publicName}
              className="absolute inset-0 object-cover w-full h-full transition-transform duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
              loading="lazy"
            />
          )}
        </Link>

        {/* Corner Notch Badge (Translucent Titanium Tone with Interior Micro-Radius) */}
        <span className="absolute top-0 left-0 bg-neutral-900/80 backdrop-blur-xl text-neutral-100 text-[8px] uppercase font-medium tracking-[0.2em] px-2.5 py-1.5 border-b border-r border-neutral-700/60 rounded-tl-[3px] rounded-br-[4px] pointer-events-none z-10 select-none">
          New Drop
        </span>

        {/* ── Right-Anchored Horizon Glide Capsule (Expanding Right → Left) ── */}
        <div className="absolute bottom-3 right-3 z-30 flex items-center justify-end pointer-events-auto">
          <AnimatePresence mode="wait">
            {stage === "idle" && (
              <motion.button
                key="idle-plus"
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.85 }}
                transition={SPRING_TRANSITION}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setStage("size");
                }}
                aria-label={`Configure ${product.publicName}`}
                className={cn(
                  "w-8 h-8 rounded-full backdrop-blur-md flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 cursor-pointer active:scale-95",
                  themeStyles.idleButton
                )}
              >
                <Plus className="w-4 h-4 stroke-[2.2]" />
              </motion.button>
            )}

            {stage === "size" && (
              <motion.div
                key="stage-size"
                layout
                initial={{ opacity: 0, x: 24, scale: 0.95 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 14, scale: 0.95 }}
                transition={SPRING_TRANSITION}
                className={cn(
                  "h-9 px-2.5 rounded-full flex items-center gap-2 select-none",
                  themeStyles.capsule
                )}
              >
                {/* Dismiss Button */}
                <button
                  type="button"
                  onClick={handleReset}
                  className={cn("w-5 h-5 rounded-full flex items-center justify-center transition-colors cursor-pointer", themeStyles.backBtn)}
                  aria-label="Cancel quick add"
                >
                  <X className="w-3 h-3 stroke-[2]" />
                </button>

                <span className={cn("font-mono text-[8px] font-bold uppercase tracking-[0.16em] pr-1 border-r", themeStyles.label, themeStyles.divider)}>
                  SIZE
                </span>

                {/* Size Pills */}
                <div className="flex items-center gap-1">
                  {availableSizes.map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleSelectSize(size);
                      }}
                      className={cn(
                        "min-w-[20px] h-6 px-1.5 rounded-[2px] font-mono text-[9px] font-bold uppercase flex items-center justify-center transition-all cursor-pointer active:scale-95",
                        themeStyles.pills
                      )}
                      aria-label={`Select size ${size}`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {stage === "color" && (
              <motion.div
                key="stage-color"
                layout
                initial={{ opacity: 0, x: 24, scale: 0.95 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 14, scale: 0.95 }}
                transition={SPRING_TRANSITION}
                className={cn(
                  "h-9 px-2.5 rounded-full flex items-center gap-2 select-none",
                  themeStyles.capsule
                )}
              >
                {/* Back to Size Button */}
                <button
                  type="button"
                  onClick={handleBackToSize}
                  className={cn("w-5 h-5 rounded-full flex items-center justify-center transition-colors cursor-pointer", themeStyles.backBtn)}
                  aria-label="Back to size selection"
                >
                  <ArrowLeft className="w-3 h-3 stroke-[2]" />
                </button>

                {/* Selected Size Badge */}
                <span className={cn("font-mono text-[8px] font-extrabold uppercase px-1.5 py-0.5 rounded-[2px]", themeStyles.selectedBadge)}>
                  {selectedSize}
                </span>

                <span className={cn("font-mono text-[8px] font-bold uppercase tracking-[0.16em] pr-1 border-r", themeStyles.label, themeStyles.divider)}>
                  COLOR
                </span>

                {/* Color Pills */}
                <div className="flex items-center gap-1.5">
                  {availableColors.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleSelectColor(color);
                      }}
                      className={cn(
                        "h-6 px-2 rounded-[2px] font-mono text-[8px] font-bold uppercase tracking-wider transition-all cursor-pointer active:scale-95 whitespace-nowrap",
                        themeStyles.pills
                      )}
                      aria-label={`Select color ${color}`}
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {stage === "added" && (
              <motion.div
                key="stage-added"
                layout
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={SPRING_TRANSITION}
                className={cn(
                  "h-9 px-3.5 rounded-full flex items-center gap-2 select-none",
                  themeStyles.addedCapsule
                )}
              >
                <div className={cn("w-4 h-4 rounded-full flex items-center justify-center", themeStyles.addedIcon)}>
                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                </div>
                <span className="font-mono text-[9px] font-extrabold uppercase tracking-widest whitespace-nowrap">
                  ADDED · {selectedSize} / {selectedColor}
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* ── Metadata ── */}
      <div className="mt-1 flex flex-col gap-1">
        <span className="text-[9px] uppercase font-bold tracking-[0.18em] text-neutral-400 leading-none">
          {product.category || "Apparel"}
        </span>

        <Link href={`/product/${product.slug}`}>
          <h3 className="line-clamp-2 font-serif text-[17px] font-semibold leading-[1.15] tracking-[-0.01em] text-neutral-900 group-hover:text-black md:text-[19px]">
            {product.publicName}
          </h3>
        </Link>

        <div className="mt-1 flex items-center justify-between">
          <span className="text-xs font-medium tabular-nums text-neutral-600">
            {formatPrice(product.retailPrice)}
          </span>
          {selectedSize && (
            <span className="font-mono text-[8px] font-bold uppercase tracking-widest text-neutral-500">
              Selected: {selectedSize} {selectedColor ? `· ${selectedColor}` : ""}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
