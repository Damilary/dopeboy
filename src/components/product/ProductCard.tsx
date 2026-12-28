"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { Plus, X, ChevronLeft, Eye } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import type { Product } from "@/types/commerce";
import { useOptionalCart } from "@/lib/cart/cartStore";
import { getEditorialSpecs } from "@/lib/commerce/editorialSpecs";
import { cn } from "@/lib/utils";

export type MetadataVariant = "default" | "3a-pure" | "3b-split" | "3c-capsule";

interface ProductCardProps {
  product: Product;
  className?: string;
  metadataVariant?: MetadataVariant;
  onQuickView?: () => void;
  onAddToCart?: (variantId?: string) => void;
  suppressDrawerOpen?: boolean;
  priority?: boolean;
}

const SPRING_TRANSITION = {
  type: "spring",
  stiffness: 400,
  damping: 30,
} as const;

type ExpansionStage = "idle" | "size" | "color";

export default function ProductCard({
  product,
  className,
  metadataVariant = "3a-pure",
  onQuickView,
  onAddToCart,
  suppressDrawerOpen = false,
  priority = false,
}: ProductCardProps) {
  const specs = getEditorialSpecs(product);
  const [stage, setStage] = useState<ExpansionStage>("idle");
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState<string | null>(null);
  const [addedNotice, setAddedNotice] = useState<{
    size: string | null;
    color: string | null;
  } | null>(null);
  const [addError, setAddError] = useState<string | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  const cart = useOptionalCart();
  const cardRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const leaveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const addedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openCartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync loaded state if image was already cached by browser
  useEffect(() => {
    if (imgRef.current?.complete) {
      setIsLoaded(true);
    }
  }, [product.id]);

  const activeSelection =
    addedNotice || (selectedSize ? { size: selectedSize, color: selectedColor } : null);
  const activeSelectionLabel = activeSelection
    ? [activeSelection.size, activeSelection.color].filter(Boolean).join(" · ")
    : null;

  const formatPrice = (amount: number) => `₦${amount.toLocaleString("en-US")}`;

  const img1 = product.images[0];
  const img2 = product.images[1];

  const badgeLabel = product.newArrival
    ? "New Drop"
    : product.bestseller
    ? "Curated"
    : null;

  // Derive real in-stock options from catalog variants without fabricating unavailable/synthetic options
  const variants = (product.variants ?? []).filter(
    (variant) => variant.availability !== "out_of_stock"
  );
  const availableSizes = [
    ...new Set(
      variants
        .map((variant) => variant.options?.size)
        .filter((size): size is string => Boolean(size))
    ),
  ];
  const sizeVariants = variants.filter(
    (variant) => !selectedSize || variant.options?.size === selectedSize
  );
  const availableColors = [
    ...new Set(
      sizeVariants
        .map((variant) => variant.options?.color)
        .filter((color): color is string => Boolean(color))
    ),
  ];

  const handleReset = () => {
    if (leaveTimeoutRef.current) {
      clearTimeout(leaveTimeoutRef.current);
      leaveTimeoutRef.current = null;
    }
    setStage("idle");
    setSelectedSize(null);
    setSelectedColor(null);
    setAddError(null);
  };

  // Mutual exclusion: Close this card if another card opens its quick action
  useEffect(() => {
    const handleOtherOpened = (e: Event) => {
      const customEvent = e as CustomEvent<{ exceptId: string }>;
      if (customEvent.detail?.exceptId !== product.id) {
        if (stage !== "idle" || addError) {
          handleReset();
        }
      }
    };
    window.addEventListener("dopeboy:close-all-quick-actions", handleOtherOpened);
    return () => {
      window.removeEventListener("dopeboy:close-all-quick-actions", handleOtherOpened);
    };
  }, [product.id, stage, addError]);

  // Click outside & Escape key listeners
  useEffect(() => {
    if (stage === "idle" && !addError) return;

    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (cardRef.current && !cardRef.current.contains(event.target as Node)) {
        handleReset();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        handleReset();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("touchstart", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [stage, addError]);

  // Mouse leave / enter debounce for buttery smooth desktop behavior
  const handleMouseEnter = () => {
    if (leaveTimeoutRef.current) {
      clearTimeout(leaveTimeoutRef.current);
      leaveTimeoutRef.current = null;
    }
  };

  const handleMouseLeave = () => {
    if (stage === "size" || stage === "color") {
      leaveTimeoutRef.current = setTimeout(() => {
        handleReset();
      }, 250);
    }
  };

  useEffect(() => {
    return () => {
      if (leaveTimeoutRef.current) clearTimeout(leaveTimeoutRef.current);
      if (addedTimerRef.current) clearTimeout(addedTimerRef.current);
      if (openCartTimerRef.current) clearTimeout(openCartTimerRef.current);
    };
  }, []);

  const handleStartExpansion = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    // Clear previous confirmation notice and errors if user begins a new selection
    if (addedTimerRef.current) {
      clearTimeout(addedTimerRef.current);
      addedTimerRef.current = null;
    }
    setAddedNotice(null);
    setAddError(null);

    // Broadcast mutual exclusion so any other open card closes immediately
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("dopeboy:close-all-quick-actions", {
          detail: { exceptId: product.id },
        })
      );
    }

    if (variants.length <= 1 || product.availability === "out_of_stock") {
      handleFinalAdd(availableSizes[0] ?? null, availableColors[0] ?? null);
      return;
    }
    if (availableSizes.length) setStage("size");
    else if (availableColors.length) setStage("color");
    else handleFinalAdd(null, null);
  };

  const handleSelectSize = (size: string) => {
    setSelectedSize(size);
    setAddError(null);

    if (!variants.some((variant) => variant.options?.size === size && variant.options?.color)) {
      handleFinalAdd(size, null);
      return;
    }

    setStage("color");
  };

  const handleSelectColor = (color: string) => {
    setSelectedColor(color);
    handleFinalAdd(selectedSize, color);
  };

  const handleFinalAdd = (size: string | null, color: string | null) => {
    const matches = variants.filter(
      (variant) =>
        (variant.options?.size || null) === size && (variant.options?.color || null) === color
    );
    if (product.availability === "out_of_stock" || matches.length !== 1) {
      setAddError("Choose an available option on the product page.");
      return;
    }
    const [variant] = matches;
    if (!cart?.addItem(product, variant, 1)) {
      setAddError("Could not add to your bag. Please try again.");
      return;
    }
    setAddError(null);

    // 1. Hold emerald confirmation notice below title for 2.5 seconds
    if (addedTimerRef.current) {
      clearTimeout(addedTimerRef.current);
    }
    setAddedNotice({ size: size || (!color ? "OS" : null), color });
    addedTimerRef.current = setTimeout(() => {
      setAddedNotice(null);
    }, 2500);

    // 2. Cleanly collapse image quick action back to idle immediately
    setStage("idle");
    setSelectedSize(null);
    setSelectedColor(null);

    // 3. Dispatch custom event for Mini-Cart Evolution
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("dopeboy:cart-item-added", {
          detail: { product, variant, quantity: 1 },
        })
      );
    }

    // 4. Dispatch to optional parent callback
    if (onAddToCart) {
      onAddToCart(variant.id);
    }

    // 5. Open "Your Bag" drawer if not suppressed (e.g. homepage MiniCart mode passes suppressDrawerOpen)
    if (cart && !suppressDrawerOpen) {
      if (openCartTimerRef.current) clearTimeout(openCartTimerRef.current);
      openCartTimerRef.current = setTimeout(() => {
        cart.openCart();
      }, 400);
    }
  };

  const handleBackToSize = () => {
    setSelectedColor(null);
    setStage("size");
  };

  return (
    <div
      ref={cardRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={cn("group flex flex-col gap-3", className)}
    >
      {/* ── Image container (Variant B: 4px architectural radius, brand protection) ── */}
      <div
        className="relative aspect-[3/4] overflow-hidden bg-neutral-100 rounded-[4px] select-none"
        onContextMenu={(e) => e.preventDefault()}
      >
        {/* Primary & hover images with anti-download protection & silky fade-in */}
        <Link
          href={`/product/${product.slug}`}
          className="absolute inset-0 select-none"
          tabIndex={-1}
          aria-hidden
          draggable={false}
          onDragStart={(e) => e.preventDefault()}
          onContextMenu={(e) => e.preventDefault()}
        >
          {img1 && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              ref={imgRef}
              src={img1.url}
              alt={img1.altText || product.publicName}
              className={cn(
                "absolute inset-0 object-cover w-full h-full transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105 pointer-events-none select-none",
                isLoaded ? "opacity-100" : "opacity-0"
              )}
              loading={priority ? "eager" : "lazy"}
              decoding="async"
              onLoad={() => setIsLoaded(true)}
              draggable={false}
              onContextMenu={(e) => e.preventDefault()}
            />
          )}
          {img2 && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={img2.url}
              alt={img2.altText || product.publicName}
              className="absolute inset-0 object-cover w-full h-full opacity-0 transition-opacity duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] md:group-hover:opacity-100 pointer-events-none select-none"
              decoding="async"
              draggable={false}
              onContextMenu={(e) => e.preventDefault()}
            />
          )}
        </Link>

        {/* ── BADGE: Corner Notch (Option 3 Translucent Titanium + Interior Micro-Radius) ── */}
        {badgeLabel && (
          <span className="absolute top-0 left-0 bg-neutral-900/80 backdrop-blur-xl text-neutral-100 text-[8px] uppercase font-medium tracking-[0.2em] px-2.5 py-1.5 border-b border-r border-neutral-700/60 rounded-tl-[3px] rounded-br-[4px] pointer-events-none z-10 select-none">
            {badgeLabel}
          </span>
        )}

        {/* ── Quick View Button (When onQuickView is provided, e.g. /shop catalog) ── */}
        {onQuickView && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onQuickView();
            }}
            className="absolute bottom-2.5 left-2.5 right-2.5 z-10 flex h-9.5 translate-y-0 cursor-pointer items-center justify-center gap-2 rounded-[3px] border border-white/20 bg-neutral-950/90 py-0 text-[10px] font-bold uppercase tracking-widest text-white shadow-lg backdrop-blur-md transition-all duration-300 active:scale-[0.98] hover:bg-neutral-950 hover:border-white/40 md:translate-y-2 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100 md:focus-visible:translate-y-0 md:focus-visible:opacity-100"
            aria-label={`Quick view ${product.publicName}`}
          >
            <Eye aria-hidden="true" className="h-3.5 w-3.5 stroke-[2] text-white" />
            Quick View
          </button>
        )}

        {addError && (
          <p
            role="status"
            className="absolute bottom-14 right-3 z-20 max-w-[80%] rounded bg-neutral-950 px-2 py-1 text-xs text-white"
          >
            {addError}
          </p>
        )}

        {/* ── APPROVED OPTION: Right-Anchored Horizon Glide Capsule (Homepage Merchandising) ── */}
        {!onQuickView && (
          <div className="absolute bottom-2.5 right-2.5 sm:bottom-3 sm:right-3 z-10 flex items-center justify-end pointer-events-auto">
            <AnimatePresence mode="wait">
              {stage === "idle" && (
                <motion.button
                  key="idle-plus"
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  transition={SPRING_TRANSITION}
                  onClick={handleStartExpansion}
                  aria-label={`Configure ${product.publicName}`}
                  className="w-8 h-8 rounded-full bg-neutral-900/80 hover:bg-neutral-800 text-white border border-white/30 shadow-md backdrop-blur-md flex items-center justify-center opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity duration-300 cursor-pointer active:scale-95 relative after:absolute after:inset-[-6px] after:content-['']"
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
                  className="h-9 px-2 sm:px-2.5 rounded-full bg-neutral-900/90 backdrop-blur-xl border border-neutral-700/70 text-neutral-100 shadow-[0_8px_30px_rgba(0,0,0,0.25)] flex items-center gap-1.5 sm:gap-2 select-none max-w-[calc(100%-1.25rem)] sm:max-w-none overflow-x-auto no-scrollbar"
                >
                  {/* Dismiss Button with Expanded Hit Area */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleReset();
                    }}
                    className="w-5 h-5 rounded-full flex items-center justify-center text-neutral-400 hover:text-white hover:bg-white/15 transition-colors cursor-pointer shrink-0 relative after:absolute after:inset-[-14px] after:content-[''] active:scale-90"
                    aria-label="Cancel quick add"
                  >
                    <X className="w-3 h-3 stroke-[2]" />
                  </button>

                  <span className="font-mono text-[8px] font-bold uppercase tracking-[0.16em] text-neutral-400 pr-1 border-r border-neutral-700 shrink-0">
                    SIZE
                  </span>

                  {/* Size Pills */}
                  <div className="flex items-center gap-1 shrink-0">
                    {availableSizes.map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleSelectSize(size);
                        }}
                        className="min-w-[22px] h-6 px-1.5 rounded-[2px] font-mono text-[9px] font-bold uppercase flex items-center justify-center text-neutral-300 hover:text-white hover:bg-white/15 active:bg-white/25 transition-all cursor-pointer active:scale-95"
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
                  className="h-9 px-2 sm:px-2.5 rounded-full bg-neutral-900/90 backdrop-blur-xl border border-neutral-700/70 text-neutral-100 shadow-[0_8px_30px_rgba(0,0,0,0.25)] flex items-center gap-1.5 sm:gap-2 select-none max-w-[calc(100%-1.25rem)] sm:max-w-none overflow-x-auto no-scrollbar"
                >
                  {/* Back to Size or Cancel Button with Expanded Hit Area */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      if (availableSizes.length) handleBackToSize();
                      else handleReset();
                    }}
                    className="w-5 h-5 rounded-full flex items-center justify-center text-neutral-400 hover:text-white hover:bg-white/15 transition-colors cursor-pointer shrink-0 relative after:absolute after:inset-[-14px] after:content-[''] active:scale-90"
                    aria-label={
                      availableSizes.length ? "Back to size selection" : "Cancel quick add"
                    }
                  >
                    {availableSizes.length ? (
                      <ChevronLeft className="w-3 h-3 stroke-[2]" />
                    ) : (
                      <X className="w-3 h-3 stroke-[2]" />
                    )}
                  </button>

                  {/* Selected Size Badge */}
                  {selectedSize && (
                    <span className="font-mono text-[8px] font-extrabold uppercase px-1.5 py-0.5 rounded-[2px] bg-neutral-100 text-neutral-950 shrink-0">
                      {selectedSize}
                    </span>
                  )}

                  <span className="font-mono text-[8px] font-bold uppercase tracking-[0.16em] text-neutral-400 pr-1 border-r border-neutral-700 shrink-0">
                    COLOR
                  </span>

                  {/* Color Pills */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    {availableColors.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          handleSelectColor(color);
                        }}
                        className="h-6 px-2 rounded-[2px] font-mono text-[8px] font-bold uppercase tracking-wider text-neutral-300 hover:text-white hover:bg-white/15 active:bg-white/25 transition-all cursor-pointer active:scale-95 whitespace-nowrap"
                        aria-label={`Select color ${color}`}
                      >
                        {color}
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* ── Default / Baseline Product Metadata (Category / Title / Price) ── */}
      {metadataVariant === "default" && (
        <div className="mt-2">
          <div className="flex flex-col gap-1 min-w-0">
            {/* Category Label */}
            <span className="text-[9px] uppercase font-bold tracking-[0.18em] text-neutral-400 leading-none">
              {product.category || "Apparel"}
            </span>

            {/* Product Title */}
            <Link
              href={`/product/${product.slug}`}
              className="mt-1 cursor-pointer transition-colors hover:text-neutral-500"
            >
              <h3 className="line-clamp-2 font-serif text-[17px] font-semibold leading-[1.15] tracking-[-0.01em] text-neutral-900 md:text-[19px]">
                {product.publicName}
              </h3>
            </Link>

            {/* Price & Selection Indicator */}
            <div className="mt-1 flex items-center justify-between">
              <span className="text-xs font-medium tabular-nums text-neutral-600">
                {formatPrice(product.retailPrice)}
              </span>
              {activeSelectionLabel && (
                <span className="font-mono text-[8px] font-bold uppercase tracking-widest text-emerald-600">
                  Selected: {activeSelectionLabel}
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── OPTION 3-A: Pure Monolith (Full Title Row, Anchored Right Price, Cross-Fading Spec) ── */}
      {metadataVariant === "3a-pure" && (
        <div className="mt-2.5">
          <div className="flex flex-col gap-1 min-w-0">
            <Link href={`/product/${product.slug}`} className="group/title cursor-pointer">
              <h3 className="line-clamp-2 font-serif text-[17px] md:text-[19px] font-medium leading-[1.18] tracking-[-0.01em] text-neutral-900 group-hover/title:text-neutral-600 transition-colors">
                {product.publicName}
              </h3>
            </Link>

            <div className="mt-1 flex items-baseline justify-between gap-3">
              {/* Left: Quiet editorial spec or persistent emerald selection notice */}
              <div className="relative h-4 overflow-hidden flex items-center flex-1 min-w-0">
                <AnimatePresence initial={false}>
                  {activeSelectionLabel ? (
                    <motion.span
                      key="active-selection-notice"
                      initial={{ opacity: 0, y: 3 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -3 }}
                      transition={{ duration: 0.18, ease: "easeOut" }}
                      className="font-mono text-[9px] font-bold uppercase tracking-widest text-emerald-600 truncate"
                    >
                      Selected: {activeSelectionLabel}
                    </motion.span>
                  ) : (
                    <motion.div
                      key="editorial-spec-crossfade"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="relative h-4 w-full overflow-hidden flex items-center"
                    >
                      <span className="font-mono text-[10px] md:text-[11px] font-medium uppercase tracking-[0.14em] text-neutral-400 transition-transform duration-300 ease-out group-hover:-translate-y-full truncate">
                        {specs.fabric}
                      </span>
                      <span className="absolute inset-0 font-mono text-[10px] md:text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-700 transition-transform duration-300 ease-out translate-y-full group-hover:translate-y-0 flex items-center truncate">
                        {specs.cut}
                      </span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Right: Anchored price with increased font size & tabular nums */}
              <span className="font-mono text-xs md:text-sm font-bold tabular-nums text-neutral-900 shrink-0">
                {formatPrice(product.retailPrice)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ── OPTION 3-B: Split Horizon Monolith (Left Title, Right Price + Micro-Fabric Subtitle) ── */}
      {metadataVariant === "3b-split" && (
        <div className="mt-2.5">
          <div className="flex flex-col gap-1 min-w-0">
            <div className="flex items-baseline justify-between gap-3">
              <Link
                href={`/product/${product.slug}`}
                className="group/title flex-1 min-w-0 cursor-pointer"
              >
                <h3 className="line-clamp-2 font-serif text-[17px] md:text-[19px] font-medium leading-[1.18] tracking-[-0.01em] text-neutral-900 group-hover/title:text-neutral-600 transition-colors">
                  {product.publicName}
                </h3>
              </Link>
              <span className="font-mono text-xs md:text-[13px] font-bold tabular-nums text-neutral-950 shrink-0">
                {formatPrice(product.retailPrice)}
              </span>
            </div>

            <div className="mt-0.5 flex items-center justify-between">
              <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-neutral-400 group-hover:text-neutral-600 transition-colors">
                {specs.fabric.toUpperCase()} · {specs.cut.toUpperCase()}
              </span>
              {activeSelectionLabel && (
                <span className="font-mono text-[8px] font-bold uppercase tracking-widest text-emerald-600">
                  Selected: {activeSelectionLabel}
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── OPTION 3-C: Monolith Dossier Capsule (Inline Micro-Pill Fabric Weight + Price) ── */}
      {metadataVariant === "3c-capsule" && (
        <div className="mt-2.5">
          <div className="flex flex-col gap-1 min-w-0">
            <Link href={`/product/${product.slug}`} className="group/title cursor-pointer">
              <h3 className="line-clamp-2 font-serif text-[17px] md:text-[19px] font-medium leading-[1.18] tracking-[-0.01em] text-neutral-900 group-hover/title:text-neutral-600 transition-colors">
                {product.publicName}
              </h3>
            </Link>

            <div className="mt-1 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs md:text-[13px] font-semibold tabular-nums text-neutral-900">
                  {formatPrice(product.retailPrice)}
                </span>
                <span className="inline-flex items-center font-mono text-[8px] font-bold uppercase tracking-widest px-1.5 py-0.5 rounded-[2px] bg-neutral-100/90 text-neutral-600 border border-neutral-200/70 group-hover:border-neutral-300 transition-colors">
                  {specs.weight || specs.fabric}
                </span>
              </div>
              {activeSelectionLabel && (
                <span className="font-mono text-[8px] font-bold uppercase tracking-widest text-emerald-600">
                  Selected: {activeSelectionLabel}
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
