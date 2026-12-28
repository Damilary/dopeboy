"use client";
import Image from "next/image";

import Link from "next/link";
import { useEffect, useMemo, useState, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, CheckCircle, ChevronLeft, ChevronRight, ShoppingBag, Trash2, X } from "lucide-react";
import type { Product } from "@/types/commerce";
import { useCart } from "@/lib/cart/cartStore";
import { cn } from "@/lib/utils";
import useFocusTrap from "@/lib/hooks/useFocusTrap";
import { toPublicErrorMessage } from "@/lib/errors/public-error";
import QuickViewBagCounter from "./quick-view/QuickViewBagCounter";

interface QuickViewDrawerProps {
  product: Product;
  isOpen: boolean;
  onClose: () => void;
  mobileOnly?: boolean;
  desktopOnly?: boolean;
}

type QuickViewMode =
  | "idle"
  | "gallery"
  | "variant-preview"
  | "variant-locked"
  | "purchase"
  | "adding"
  | "added"
  | "error"
  | "view-all"
  | "zoom";

const PREMIUM_EASE = [0.22, 1, 0.36, 1] as const;

export default function QuickViewDrawer({
  product,
  isOpen,
  onClose,
  mobileOnly = false,
  desktopOnly = false,
}: QuickViewDrawerProps) {
  const { addItem, removeItem, items, subtotal, itemCount } = useCart();
  const [isDesktop, setIsDesktop] = useState(true);
  const [mounted, setMounted] = useState(false);
  
  const [mode, setMode] = useState<QuickViewMode>("idle");
  const [error, setError] = useState("");
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const isActivePresentation = desktopOnly ? isDesktop : mobileOnly ? !isDesktop : true;

  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const autoplayTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const drawerRef = useFocusTrap<HTMLDivElement>(
    isOpen && isActivePresentation && (!isDesktop || (!desktopOnly && !mobileOnly)),
    onClose
  );

  const sizes = useMemo(
    () => Array.from(new Set(product.variants.map((v) => v.options?.size).filter(Boolean))) as string[],
    [product.variants]
  );
  
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  
  const selectedVariant =
    product.variants.find((variant) => variant.options?.size === selectedSize) ??
    product.variants[0];
    
  const isAvailable = selectedVariant?.availability !== "out_of_stock";

  const images = product.images && product.images.length > 0 ? product.images : [];
  const currentImage = images[activeImageIndex] || images[0];

  useEffect(() => {
    setMounted(true);
    const updateViewport = () => setIsDesktop(window.innerWidth >= 1024);
    updateViewport();
    window.addEventListener("resize", updateViewport);
    return () => window.removeEventListener("resize", updateViewport);
  }, []);

  // Reset state when closing OR when the selected product changes
  useEffect(() => {
    if (!isOpen || product.id) { // Always reset on close, and always reset when product changes.
      setMode("idle");
      setSelectedSize(null);
      setError("");
      setActiveImageIndex(0);
    }
  }, [isOpen, product.id]);

  useEffect(() => {
    // Only lock body scroll if this is acting as a modal overlay (e.g., mobile)
    // The responsive grid mounts both presentations; only the visible modal may own the lock.
    if (!isOpen || !isActivePresentation || (isDesktop && (desktopOnly || mobileOnly))) return;
    
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen, isActivePresentation, isDesktop, desktopOnly, mobileOnly]);

  // Handle Escape Key for Layered Dismissal
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        if (mode === "zoom" || mode === "view-all") {
          setMode("idle");
        } else if (mode === "variant-locked" || mode === "error") {
          setMode("idle");
        } else {
          onClose();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [isOpen, mode, onClose]);

  // Automatic Image Progression
  const resetAutoplay = useCallback(() => {
    if (autoplayTimeoutRef.current) clearInterval(autoplayTimeoutRef.current);
    if (!isOpen || images.length <= 1) return;
    
    // Pause conditions
    if (
      mode !== "idle" ||
      document.hidden ||
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches
    ) {
      return;
    }

    autoplayTimeoutRef.current = setInterval(() => {
      setActiveImageIndex((prev) => (prev + 1) % images.length);
    }, 6000);
  }, [isOpen, images.length, mode]);

  useEffect(() => {
    resetAutoplay();
    return () => {
      if (autoplayTimeoutRef.current) clearInterval(autoplayTimeoutRef.current);
    };
  }, [resetAutoplay]);

  const handleAdd = () => {
    if (mode === "adding") return;
    if (!selectedSize && sizes.length > 0) {
      setError("Please select a size");
      setMode("error");
      return;
    }
    if (!selectedVariant || !isAvailable) return;
    
    setError("");
    setMode("adding");
    
    try {
      addItem(product, selectedVariant, 1);
      setMode("added");
      setTimeout(() => setMode("idle"), 2000);
    } catch (caught: unknown) {
      setError(toPublicErrorMessage(caught, "This item could not be added to the local bag. Please try again."));
      setMode("error");
    }
  };

  const handlePointerEnter = (newMode: QuickViewMode, delay: number) => {
    if (isDesktop && (mode === "idle" || mode === "gallery" || mode === "variant-preview")) {
      if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = setTimeout(() => {
        setMode(newMode);
      }, delay);
    }
  };

  const handlePointerLeave = (fallbackMode: QuickViewMode, delay: number) => {
    if (isDesktop && (mode === "gallery" || mode === "variant-preview" || mode === "purchase")) {
      if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
      hoverTimeoutRef.current = setTimeout(() => {
        setMode(fallbackMode);
      }, delay);
    }
  };

  const hasItems = itemCount > 0;

  const content = (
    <div className="flex h-full flex-col bg-white overflow-hidden relative">
      {/* MEDIA REGION: flex-1, min-height: 0 */}
      <div
        className="relative w-full flex-1 min-h-0 overflow-hidden bg-neutral-100 group"
        onPointerEnter={() => handlePointerEnter("gallery", 100)}
        onPointerLeave={() => handlePointerLeave("idle", 140)}
      >
        <AnimatePresence mode="wait">
          {currentImage && (
            <motion.img
              key={currentImage.url}
              src={currentImage.url}
              alt={currentImage.altText || product.publicName}
              className="absolute inset-0 h-full w-full object-cover"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.26, ease: PREMIUM_EASE }}
            />
          )}
        </AnimatePresence>

        {/* GREEN BOX HEADER OVERLAY */}
        <div className="absolute top-0 inset-x-0 p-5 bg-gradient-to-b from-black/60 via-black/20 to-transparent flex items-start justify-between text-white z-20 pointer-events-none">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-white/80 drop-shadow-sm">
              Product Preview
            </p>
            <h2 id="quick-view-title" className="mt-1 font-serif text-2xl font-semibold leading-none drop-shadow-md">
              Quick View
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-black/20 backdrop-blur-md text-white transition-colors duration-200 hover:bg-white hover:text-black pointer-events-auto cursor-pointer border border-white/20"
            aria-label="Close quick view"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>

        {/* NAVIGATION ARROWS */}
        {images.length > 1 && (
          <div className="absolute inset-x-3 top-1/2 -translate-y-1/2 flex justify-between pointer-events-none z-10">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveImageIndex((prev) => prev === 0 ? images.length - 1 : prev - 1);
                resetAutoplay();
              }}
              className={cn(
                "pointer-events-auto h-8 w-8 rounded-full bg-white/90 shadow-lg text-neutral-800 flex items-center justify-center hover:bg-white transition-transform duration-200 cursor-pointer",
                (mode === "gallery" || !isDesktop) ? "opacity-100 scale-100" : "opacity-0 scale-95"
              )}
              aria-label="Previous product image"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setActiveImageIndex((prev) => (prev + 1) % images.length);
                resetAutoplay();
              }}
              className={cn(
                "pointer-events-auto h-8 w-8 rounded-full bg-white/90 shadow-lg text-neutral-800 flex items-center justify-center hover:bg-white transition-transform duration-200 cursor-pointer",
                (mode === "gallery" || !isDesktop) ? "opacity-100 scale-100" : "opacity-0 scale-95"
              )}
              aria-label="Next product image"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* DUAL ACTION CIRCLE (View All / Zoom Menu) */}
        <div className="absolute top-5 right-5 z-20 pointer-events-auto">
          {/* Note: In a complete implementation, clicking this would open the View All / Zoom compact menu. We simulate the menu toggle via state. */}
          <button 
            type="button"
            className="hidden" 
            onClick={() => setMode(mode === "view-all" ? "idle" : "view-all")}
          >
            Actions
          </button>
        </div>

        {/* HOVER MATRIX TRIGGER LAYER A: Gallery Thumbnails */}
        {images.length > 1 && (
          <motion.div 
            className="absolute bottom-5 inset-x-5 flex gap-2 pointer-events-none z-10 justify-center"
            initial={false}
            animate={{ 
              opacity: (mode === "gallery" || mode === "idle") && !isDesktop ? 1 : mode === "gallery" ? 1 : 0,
              y: mode === "gallery" ? 0 : 8
            }}
            transition={{ duration: 0.2, ease: PREMIUM_EASE }}
          >
            {images.map((img, idx) => (
              <button
                key={img.id || idx}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveImageIndex(idx);
                  resetAutoplay();
                }}
                className={cn(
                  "pointer-events-auto h-12 w-10 rounded-md overflow-hidden border-2 transition-[border-color,transform,opacity] duration-200 cursor-pointer shadow-sm",
                  activeImageIndex === idx
                    ? "border-white scale-110 opacity-100"
                    : "border-transparent opacity-60 hover:opacity-100"
                )}
                aria-label={`View image ${idx + 1}`}
              >
                <Image unoptimized width={1000} height={1000} src={img.url} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </motion.div>
        )}
      </div>

      {/* PRODUCT/ACTION REGION */}
      <div className="flex-shrink-0 bg-white shadow-[0_-8px_30px_rgba(0,0,0,0.06)] z-30 relative">
        
        {/* FLOATING BOX 33 & 34 OVERLAY (Absolute on desktop, relative flow on mobile or when locked) */}
        <div 
          className="px-5 pt-4 pb-4"
          onPointerEnter={() => handlePointerEnter("variant-preview", 120)}
          onPointerLeave={() => handlePointerLeave("idle", 140)}
        >
          {/* BOX 33: Variant Selector */}
          <AnimatePresence>
            {(mode === "variant-locked" || mode === "error" || mode === "variant-preview" || sizes.length === 0 || !isDesktop) && (
              <motion.div
                initial={{ height: 0, opacity: 0, y: 10 }}
                animate={{ height: "auto", opacity: 1, y: 0 }}
                exit={{ height: 0, opacity: 0, y: 10 }}
                transition={{ duration: 0.24, ease: PREMIUM_EASE }}
                className="overflow-hidden"
              >
                <div className="mb-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-neutral-400">
                      Select Size
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {sizes.map((size) => {
                      const variant = product.variants.find((v) => v.options?.size === size);
                      const outOfStock = variant?.availability === "out_of_stock";
                      return (
                        <button
                          key={size}
                          type="button"
                          onClick={() => {
                            setSelectedSize(size);
                            setError("");
                            setMode("variant-locked");
                          }}
                          disabled={outOfStock}
                          aria-pressed={selectedSize === size}
                          className={cn(
                            "min-h-[38px] rounded-lg border text-xs font-semibold transition-[background-color,border-color,color] duration-200 cursor-pointer",
                            selectedSize === size
                              ? "border-neutral-950 bg-neutral-950 text-white shadow-md"
                              : "border-neutral-200 bg-white text-neutral-700 hover:border-neutral-900",
                            outOfStock && "cursor-not-allowed opacity-30 line-through"
                          )}
                        >
                          {size}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* BOX 34: Transactional Block */}
          <div className="flex gap-2 relative">
            <button
              type="button"
              onClick={handleAdd}
              disabled={!isAvailable || mode === "adding"}
              className={cn(
                "flex-1 flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 text-[11px] font-bold uppercase tracking-[0.16em] transition-all duration-300 cursor-pointer shadow-sm text-white",
                mode === "added"
                  ? "bg-emerald-600"
                  : mode === "error"
                  ? "bg-red-600 hover:bg-red-700 animate-shake"
                  : isAvailable
                  ? "bg-neutral-950 hover:bg-neutral-800 hover:shadow-md"
                  : "cursor-not-allowed bg-neutral-100 text-neutral-400"
              )}
            >
              {mode === "added" ? (
                <>
                  <CheckCircle aria-hidden="true" className="h-4 w-4" /> Added
                </>
              ) : mode === "adding" ? (
                "Adding..."
              ) : mode === "error" ? (
                <>
                  <ShoppingBag aria-hidden="true" className="h-4 w-4" />
                  Mutation Failed — Retry
                </>
              ) : isAvailable ? (
                <>
                  <ShoppingBag aria-hidden="true" className="h-4 w-4" /> 
                  Add to Bag — ₦{(selectedVariant?.price ?? product.retailPrice).toLocaleString("en-NG")}
                </>
              ) : (
                "Out of Stock"
              )}
            </button>

            {/* CRITICAL FIX: Explicit System Alert Boundary node for test assertion validation */}
            {mode === "error" && (
              <div 
                role="alert" 
                className="sr-only" 
                aria-live="assertive"
              >
                {error || "This item could not be added to the local bag. Please try again."}
              </div>
            )}
          </div>
        </div>

        {/* TYPOGRAPHY STRIP */}
        <div className="px-5 py-4 border-t border-neutral-100">
          <div className="flex justify-between items-start gap-4">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-neutral-400">
                {product.category || "Apparel"}
              </p>
              <h3 className="mt-1 font-serif text-[22px] font-semibold leading-[1.1] text-neutral-950">
                {product.publicName}
              </h3>
            </div>
            {/* The global product price, acts as fallback/reference */}
            <p className="text-[15px] font-semibold tabular-nums text-neutral-900 font-mono mt-1 shrink-0">
              ₦{product.retailPrice.toLocaleString("en-NG")}
            </p>
          </div>
          <Link
            href={`/product/${product.slug}`}
            onClick={onClose}
            className="mt-4 inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-neutral-900 hover:text-neutral-500 transition-colors duration-200"
          >
            View Full Details <ArrowRight aria-hidden="true" className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {/* LOCAL BETA BAG REGION (Conditional capped height) */}
      <AnimatePresence>
        {hasItems && (
          <motion.section
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.28, ease: PREMIUM_EASE }}
            className="bg-neutral-50 border-t border-neutral-200 flex-shrink-0 flex flex-col max-h-[40vh]"
          >
            <div className="px-5 pt-4 pb-3 flex items-end justify-between gap-4 shrink-0 bg-neutral-50 z-10 sticky top-0 border-b border-neutral-100">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-neutral-900" />
                <h3 className="font-serif text-[17px] font-semibold text-neutral-950 leading-none">
                  My Bag
                </h3>
                <div className="ml-1 flex items-center rounded-full bg-neutral-200/60 px-2 py-0.5 text-[10px] font-bold text-neutral-700">
                  <QuickViewBagCounter count={itemCount} />
                </div>
              </div>
              <p className="text-xs font-semibold tabular-nums text-neutral-900 font-mono">
                ₦{subtotal.toLocaleString("en-NG")}
              </p>
            </div>

            <div className="px-5 pb-5 overflow-y-auto">
              <div className="space-y-3 pt-3">
                {items.map((item) => (
                  <motion.div
                    key={item.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, ease: PREMIUM_EASE }}
                    className="flex items-center gap-3 rounded-xl bg-white p-2.5 shadow-[0_2px_8px_rgba(0,0,0,0.02)] border border-neutral-100/60 group/item"
                  >
                    <div className="h-14 w-11 shrink-0 overflow-hidden rounded-[8px] bg-neutral-100">
                      {item.product.images[0] && (
                        <Image unoptimized width={1000} height={1000}
                          src={item.product.images[0].url}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold text-neutral-900">
                        {item.product.publicName}
                      </p>
                      <p className="mt-0.5 text-[10px] text-neutral-500 font-mono font-medium">
                        Size {item.variant.options?.size ?? "Standard"} · Qty {item.quantity}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-[11px] font-mono font-semibold text-neutral-900">
                        ₦{((item.variant.price ?? item.product.retailPrice) * item.quantity).toLocaleString("en-NG")}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="text-neutral-300 hover:text-rose-500 transition-colors duration-200 p-1 cursor-pointer opacity-0 group-hover/item:opacity-100"
                        aria-label={`Remove ${item.product.publicName} from bag`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
              <Link
                href="/checkout"
                onClick={onClose}
                className="mt-5 flex min-h-12 w-full items-center justify-center rounded-xl bg-neutral-950 px-5 text-[11px] font-bold uppercase tracking-[0.16em] text-white transition-colors hover:bg-neutral-800 shadow-md"
              >
                Continue to Checkout
              </Link>
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );

  if (!mounted || !isOpen) return null;

  // Render modal content
  // Desktop is a fixed right sheet, Mobile is a bottom-up sheet.
  if (isDesktop && mobileOnly) return null;
  if (!isDesktop && desktopOnly) return null;

  // On desktop, the drawer is rendered inline inside a <motion.aside> container in ProductGrid.
  // We do not need a portal, fixed overlay, or backdrop for the desktop version.
  if (isDesktop && desktopOnly) {
    return <>{content}</>;
  }

  // Mobile version (or standard modal fallback if ever needed)
  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            className="fixed inset-0 z-40 bg-black/45 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setMode("idle")} // First click drops focus
            onDoubleClick={onClose} // Double click background closes
          />
          <motion.div
            ref={drawerRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby="quick-view-title"
            className={cn(
              "fixed z-50 bg-white shadow-2xl outline-none flex flex-col overflow-hidden",
              isDesktop
                ? "right-0 top-0 bottom-0 w-[460px] rounded-l-3xl"
                : "inset-x-0 bottom-0 h-[90dvh] rounded-t-3xl"
            )}
            initial={isDesktop ? { x: "100%" } : { y: "100%" }}
            animate={isDesktop ? { x: 0 } : { y: 0 }}
            exit={isDesktop ? { x: "100%" } : { y: "100%" }}
            transition={{ duration: 0.32, ease: PREMIUM_EASE }}
          >
            {!isDesktop && (
              <div className="absolute top-3 inset-x-0 flex justify-center z-50 pointer-events-none">
                <span className="h-1.5 w-12 rounded-full bg-black/20" />
              </div>
            )}
            <div className="flex-1 overflow-hidden">{content}</div>
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body
  );
}
