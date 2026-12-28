"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { 
  ShoppingBag, 
  X, 
  Plus, 
  Minus, 
  Trash2, 
  Check, 
  CreditCard, 
  CheckCircle2, 
  Pin
} from "lucide-react";
import { useCart } from "@/lib/cart/cartStore";
import { formatCurrency } from "@/lib/utils/currency";
import type { Product, ProductVariant } from "@/types/commerce";
import { cn } from "@/lib/utils";

interface ToastPayload {
  product: Product;
  variant: ProductVariant;
  quantity: number;
}

interface ToastNoticeData extends ToastPayload {
  id: number;
  consecutiveCount: number;
}

const SPRING_TRANSITION = {
  type: "spring" as const,
  stiffness: 450,
  damping: 35,
};

// Authentic WhatsApp Brand Icon matching official geometry
function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M17.472 14.382c-.301-.15-1.78-.878-2.056-.979-.276-.1-.476-.15-.677.15-.2.301-.777.979-.953 1.18-.175.2-.351.226-.652.075-.301-.15-1.27-.468-2.42-1.493-.895-.798-1.5-1.783-1.676-2.084-.175-.301-.019-.464.132-.614.136-.135.301-.351.452-.527.15-.175.2-.301.301-.502.1-.2.05-.376-.025-.527-.075-.15-.677-1.631-.928-2.234-.244-.588-.493-.508-.677-.518-.175-.009-.376-.011-.577-.011-.2 0-.527.075-.803.376-.276.301-1.053 1.029-1.053 2.509 0 1.48 1.079 2.909 1.229 3.11.15.2 2.123 3.242 5.143 4.548.718.311 1.279.497 1.716.636.722.23 1.379.197 1.898.12.578-.087 1.78-.727 2.031-1.429.251-.702.251-1.304.175-1.43-.075-.125-.276-.2-.577-.35zM12.04 2C6.51 2 2.02 6.49 2.02 12.02c0 1.78.47 3.51 1.36 5.04L2 22.04l5.12-1.34c1.48.81 3.15 1.24 4.92 1.24 5.53 0 10.02-4.49 10.02-10.02C22.06 6.49 17.57 2 12.04 2z" />
    </svg>
  );
}

/**
 * MiniCart: Canonical Dopeboy Shopping Trinity (Production Reusable)
 * 
 * - Tier 1: Quiet Notification Toaster (Hover-pause, consecutive count multiplier, 0.06em tracking).
 * - Tier 2: Docked Pill Launcher (Tabular count & price, micro-jiggle on add).
 * - Tier 3: 370px Popover Companion (Zone 1 vertically centered packshot & specs, unclipped
 *           scrollbar in gutter, shelf margin guards, dual-mode pinning, balanced luxury dual CTAs).
 */
export default function MiniCart() {
  const router = useRouter();
  const { 
    items, 
    subtotal, 
    itemCount, 
    updateQuantity, 
    removeItem, 
    clearCart,
  } = useCart();

  // ─── State ─────────────────────────────────────────────────────────────────
  const [isJiggling, setIsJiggling] = useState(false);
  const [toastNotice, setToastNotice] = useState<ToastNoticeData | null>(null);
  const [isToastPaused, setIsToastPaused] = useState(false);
  const [isCardOpen, setIsCardOpen] = useState(false);
  const [pinMode, setPinMode] = useState<"unpinned" | "session" | "locked">("unpinned");
  const [pulsingItemId, setPulsingItemId] = useState<string | null>(null);
  const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(new Set());
  const [whatsAppDispatchedRef, setWhatsAppDispatchedRef] = useState<string | null>(null);

  const cardRef = useRef<HTMLDivElement>(null);
  const toastTimerRef = useRef<NodeJS.Timeout | null>(null);
  const toastStartTimeRef = useRef<number>(0);
  const toastRemainingTimeRef = useRef<number>(6000);
  const toastScrollStartYRef = useRef<number>(0);

  const longPressTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isLongPressRef = useRef(false);

  const itemCardRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const itemsScrollContainerRef = useRef<HTMLDivElement>(null);
  const triggerElementRef = useRef<HTMLElement | null>(null);

  const TOAST_DURATION = 6000;

  const handleClose = useCallback(() => {
    setIsCardOpen(false);
    // Session pin resets to unpinned on explicit close; locked pin persists
    if (pinMode === "session") {
      setPinMode("unpinned");
    }
    // WCAG 2.2 focus restoration: return focus back to triggering launcher element
    if (triggerElementRef.current && typeof triggerElementRef.current.focus === "function") {
      setTimeout(() => {
        triggerElementRef.current?.focus();
      }, 50);
    }
  }, [pinMode]);


  const startToastTimer = (durationMs: number) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastStartTimeRef.current = Date.now();
    toastRemainingTimeRef.current = durationMs;
    setIsToastPaused(false);
    toastTimerRef.current = setTimeout(() => {
      setToastNotice(null);
    }, durationMs);
  };

  const handleMouseEnterToast = () => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    const elapsed = Date.now() - toastStartTimeRef.current;
    toastRemainingTimeRef.current = Math.max(1500, toastRemainingTimeRef.current - elapsed);
    setIsToastPaused(true);
  };

  const handleMouseLeaveToast = () => {
    setIsToastPaused(false);
    toastStartTimeRef.current = Date.now();
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastNotice(null);
    }, toastRemainingTimeRef.current);
  };

  // Passive window scroll listener to gently dissolve toast on active page scroll (>80px delta)
  useEffect(() => {
    if (!toastNotice) return;

    const handleScroll = () => {
      const delta = Math.abs(window.scrollY - toastScrollStartYRef.current);
      if (delta > 80) {
        setToastNotice(null);
        if (toastTimerRef.current) {
          clearTimeout(toastTimerRef.current);
          toastTimerRef.current = null;
        }
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, [toastNotice]);

  // Synchronously sync selectedItemIds without desynchronizing user selections
  useEffect(() => {
    const validIds = new Set(items.map((i) => i.id));
    setSelectedItemIds((prev) => {
      let changed = false;
      const next = new Set<string>();
      for (const id of prev) {
        if (validIds.has(id)) {
          next.add(id);
        } else {
          changed = true;
        }
      }
      // If newly added item, select it
      for (const item of items) {
        if (!prev.has(item.id)) {
          next.add(item.id);
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [items]);

  // Listen for custom add-to-cart events from ProductCards
  useEffect(() => {
    const handleCartAdd = (e: Event) => {
      const customEvent = e as CustomEvent<ToastPayload>;
      if (!customEvent.detail) return;

      const { product, variant, quantity } = customEvent.detail;
      const targetItemId = `${product.id}::${variant.id}`;

      // Luxury Micro-Interaction: bag icon jiggles on add
      setIsJiggling(true);
      setTimeout(() => setIsJiggling(false), 650);

      // If mini-cart card is currently open:
      if (isCardOpen) {
        // Trigger tactile micro-pulse on target piece
        setPulsingItemId(targetItemId);
        setTimeout(() => setPulsingItemId(null), 900);

        // Smoothly scroll the 240px container to the target piece
        setTimeout(() => {
          const el = itemCardRefs.current[targetItemId];
          if (itemsScrollContainerRef.current && el) {
            const container = itemsScrollContainerRef.current;
            const targetTop = Math.max(0, el.offsetTop - container.offsetTop - 6);
            container.scrollTo({ top: targetTop, behavior: "smooth" });
          } else if (itemsScrollContainerRef.current) {
            itemsScrollContainerRef.current.scrollTo({ top: 0, behavior: "smooth" });
          }
        }, 50);

        // Suppress redundant floating toast if pinned to avoid visual noise
        if (pinMode !== "unpinned") {
          setToastNotice(null);
          if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
          return;
        }
      }

      // Display/update refined notification toast with consecutive additions tracking
      setToastNotice((prev) => {
        const isSamePiece =
          prev &&
          prev.product.id === product.id &&
          prev.variant.id === variant.id;
        const nextCount = isSamePiece ? prev.consecutiveCount + 1 : 1;
        return {
          product,
          variant,
          quantity,
          id: Date.now(),
          consecutiveCount: nextCount,
        };
      });

      toastScrollStartYRef.current = typeof window !== "undefined" ? window.scrollY : 0;
      startToastTimer(TOAST_DURATION);
    };

    window.addEventListener("dopeboy:cart-item-added", handleCartAdd);
    return () => {
      window.removeEventListener("dopeboy:cart-item-added", handleCartAdd);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, [isCardOpen, pinMode]);

  // Frictionless click-outside (tapout) & Escape dismissal with Pin Guard
  useEffect(() => {
    if (!isCardOpen) return;

    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      // Tapout is suspended when cart is pinned (session or locked)
      if (pinMode !== "unpinned") return;

      const target = e.target as HTMLElement | null;
      if (cardRef.current && !cardRef.current.contains(target as Node)) {
        if (!target?.closest("[data-launcher-pill]") && !target?.closest("[data-view-bag-btn]")) {
          handleClose();
        }
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleClose();
      } else if (e.key === "Tab" && pinMode === "unpinned" && cardRef.current) {
        const focusable = cardRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length > 0) {
          const first = focusable[0];
          const last = focusable[focusable.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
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
  }, [isCardOpen, pinMode]);

  // Dual Pin Action: Click = Session Pin; 500ms Long-Press = Persistent Lock
  const handlePinPointerDown = () => {
    isLongPressRef.current = false;
    if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
    longPressTimerRef.current = setTimeout(() => {
      isLongPressRef.current = true;
      setPinMode("locked");
    }, 500);
  };

  const handlePinPointerUp = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handlePinPointerLeave = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handlePinClick = () => {
    if (isLongPressRef.current) {
      isLongPressRef.current = false;
      return;
    }
    // Single click toggles between unpinned and session
    setPinMode((prev) => (prev === "unpinned" ? "session" : "unpinned"));
  };

  // Active items for checkout
  const activeItems = useMemo(() => {
    return items.filter((i) => selectedItemIds.has(i.id));
  }, [items, selectedItemIds]);

  const activeSubtotal = useMemo(() => {
    return activeItems.reduce((acc, item) => {
      const price = item.variant.price ?? item.product.retailPrice;
      return acc + price * item.quantity;
    }, 0);
  }, [activeItems]);

  const toggleSelectItem = (id: string) => {
    setSelectedItemIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  // Direct WhatsApp Concierge dispatch
  const handleLaunchWhatsApp = () => {
    const ref = `DBY-${Date.now().toString().slice(-6)}`;
    setWhatsAppDispatchedRef(ref);

    const itemsSummary = activeItems
      .map(
        (i) =>
          `• ${i.product.publicName} (${i.variant.options?.size || "OS"}) x ${i.quantity} — ${formatCurrency(
            (i.variant.price ?? i.product.retailPrice) * i.quantity
          )}`
      )
      .join("\n");

    const message = `Hello Dopeboy Private Client Concierge, I would like to place an order:\n\nReference: ${ref}\n\n${itemsSummary}\n\nSubtotal: ${formatCurrency(
      activeSubtotal
    )}\n\nPlease confirm availability and provide Lagos delivery & payment details.`;

    const waUrl = `https://wa.me/2348140000000?text=${encodeURIComponent(message)}`;
    window.open(waUrl, "_blank", "noopener,noreferrer");
  };

  // Direct Production Checkout Navigation
  const handleProceedToCheckout = () => {
    setIsCardOpen(false);
    router.push("/checkout");
  };

  return (
    <>
      {/* ── Refined Notification Toaster (Hover-Pause, Consecutive Multiplier, 6.0s Progress Line) ── */}
      <AnimatePresence>
        {toastNotice && (
          <motion.div
            key={toastNotice.id}
            initial={{ opacity: 0, y: -16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.95 }}
            transition={SPRING_TRANSITION}
            onMouseEnter={handleMouseEnterToast}
            onMouseLeave={handleMouseLeaveToast}
            role="status"
            aria-live="polite"
            className="fixed top-20 md:top-24 right-4 sm:right-8 z-50 select-none"
          >
            <div className="relative overflow-hidden w-[350px] max-w-[calc(100vw-2rem)] bg-[#FAF8F5]/98 text-neutral-950 rounded-[8px] border border-[#E5E0D8] p-3.5 shadow-[0_16px_36px_rgba(0,0,0,0.12)] backdrop-blur-md flex flex-col gap-2.5">
              {/* Top Row: Flush Header & Close Button with Red Hover */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-serif uppercase tracking-[0.06em] font-bold text-neutral-900">
                    Piece Added to Bag
                  </span>
                  {toastNotice.consecutiveCount > 1 && (
                    <motion.span
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="px-1.5 py-0.5 rounded-[3px] bg-neutral-950 text-white font-mono text-[9px] font-bold tracking-wider"
                    >
                      × {toastNotice.consecutiveCount}
                    </motion.span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setToastNotice(null)}
                  aria-label="Close notification"
                  className="text-neutral-400 hover:text-rose-600 hover:bg-rose-50/80 rounded-[4px] p-0.5 cursor-pointer transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Middle Row: Packshot, Title, Specs & View Bag Action */}
              <div className="flex items-center gap-3">
                <div className="relative w-10 h-12 bg-white rounded-[4px] border border-[#E5E0D8] flex items-center justify-center shrink-0 overflow-hidden shadow-xs">
                  {toastNotice.product.images?.[0]?.url ? (
                    <Image
                      src={toastNotice.product.images[0].url}
                      alt={toastNotice.product.publicName}
                      fill
                      sizes="40px"
                      className="object-cover"
                    />
                  ) : (
                    <ShoppingBag className="w-4 h-4 text-neutral-800" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h5 className="font-serif text-xs font-semibold text-neutral-950 truncate">
                    {toastNotice.product.publicName}
                  </h5>
                  <div className="flex items-center gap-1.5 text-[10px] font-mono mt-0.5 text-neutral-600">
                    <span className="uppercase">
                      Size {toastNotice.variant.options?.size || toastNotice.variant.name}
                    </span>
                    <span>·</span>
                    <span className="font-bold text-neutral-950 tabular-nums">
                      {formatCurrency(toastNotice.variant.price ?? toastNotice.product.retailPrice)}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  data-view-bag-btn="true"
                  onClick={() => {
                    setToastNotice(null);
                    setIsCardOpen(true);
                  }}
                  className="px-3 py-1.5 bg-neutral-950 hover:bg-neutral-800 text-white rounded-[4px] text-[10px] font-mono font-bold uppercase tracking-wider shrink-0 cursor-pointer shadow-xs transition-colors"
                >
                  View Bag
                </button>
              </div>

              {/* Integrated Bottom Borderline Countdown (6.0s Duration with Hover-Pause) */}
              <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#E5E0D8] overflow-hidden">
                <style>{`
                  @keyframes dbyToastShrink {
                    from { transform: scaleX(1); }
                    to { transform: scaleX(0); }
                  }
                `}</style>
                <div
                  key={toastNotice.id}
                  style={{
                    transformOrigin: "left",
                    animation: `dbyToastShrink 6s linear forwards`,
                    animationPlayState: isToastPaused ? "paused" : "running",
                  }}
                  className="h-full bg-neutral-950 w-full"
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Persistent Floating Mini-Cart Launcher (Bottom-Right Docked Unit) ── */}
      {itemCount > 0 && (
        <div 
          data-launcher-pill="true" 
          className={cn(
            "fixed bottom-5 right-4 sm:bottom-8 sm:right-8 z-40 select-none pb-[env(safe-area-inset-bottom,0px)]",
            isCardOpen && "hidden sm:block"
          )}
        >
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => {
              if (!isCardOpen) {
                triggerElementRef.current = document.activeElement as HTMLElement | null;
              }
              setIsCardOpen(!isCardOpen);
            }}
            aria-label={`Open Mini-Cart with ${itemCount} items`}
            className="flex items-center gap-2.5 py-2.5 px-4 shadow-[0_12px_36px_rgba(0,0,0,0.12)] backdrop-blur-md cursor-pointer transition-all border rounded-full bg-[#FAF8F5] hover:bg-[#F2EFE9] text-neutral-950 border-[#E5E0D8] min-h-[44px]"
          >
            {/* Animated Shopping Bag (Jiggles on Add) */}
            <motion.div
              animate={
                isJiggling
                  ? {
                      rotate: [0, -14, 14, -10, 10, -5, 5, 0],
                      scale: [1, 1.25, 1.15, 1.05, 1],
                    }
                  : { rotate: 0, scale: 1 }
              }
              transition={{ duration: 0.55, ease: "easeInOut" }}
              className="relative text-neutral-900 flex items-center justify-center"
            >
              <ShoppingBag className="w-4 h-4 stroke-[2.2]" />
              <span className="absolute -top-1.5 -right-2 bg-neutral-950 text-white text-[9px] font-mono font-bold rounded-full min-w-[15px] h-[15px] px-0.5 flex items-center justify-center leading-none shadow-xs">
                {itemCount}
              </span>
            </motion.div>

            <span className="text-[11px] font-mono font-bold tabular-nums text-neutral-950">
              {formatCurrency(subtotal)}
            </span>
          </motion.button>
        </div>
      )}

      {/* ── Contextual Mini-Cart (Mobile Bottom Sheet / Desktop Floating Card) ── */}
      <AnimatePresence>
        {isCardOpen && (
          <>
            {/* Mobile Dimmed Backdrop */}
            <motion.div
              key="mini-cart-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={handleClose}
              className="fixed inset-0 bg-black/45 backdrop-blur-xs z-45 sm:hidden"
              aria-hidden="true"
            />

            <motion.div
              key="mini-cart-card"
              ref={cardRef}
              initial={{ opacity: 0, scale: 0.96, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 16 }}
              transition={SPRING_TRANSITION}
              className="fixed inset-x-0 bottom-0 sm:bottom-22 sm:right-8 sm:left-auto z-50 w-full sm:w-[370px] sm:max-w-[calc(100vw-2rem)] bg-[#FAF8F5] text-neutral-950 rounded-t-[20px] rounded-b-none sm:rounded-[10px] border-t sm:border border-[#E5E0D8] shadow-[0_-12px_40px_rgba(0,0,0,0.18)] sm:shadow-[0_25px_60px_rgba(0,0,0,0.14)] p-4 sm:p-5 pb-[max(1.25rem,env(safe-area-inset-bottom,0px))] sm:pb-5 flex flex-col gap-3 select-none backdrop-blur-2xl overflow-hidden max-h-[85dvh] sm:max-h-none"
            >
              {/* Tactile Mobile Pull Handle Indicator */}
              <div className="w-10 h-1 bg-neutral-300 rounded-full mx-auto -mt-1 mb-0.5 sm:hidden shrink-0" aria-hidden="true" />

              {/* ── Pinned Header (Full-Bleed Divider Touching Card Body, Dual Pin Action & Red Close Hover) ── */}
              <div className="-mx-4 sm:-mx-5 px-4 sm:px-5 pb-3 border-b border-[#E5E0D8] flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-neutral-900 stroke-[2.2]" />
                  <span className="text-xs font-mono font-bold uppercase tracking-[0.16em] text-neutral-950">
                    Your Bag ({itemCount})
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {/* Dual-Action Pin Button: Click for Session Pin, 500ms Long-Press for Locked Pin */}
                  <button
                    type="button"
                    onPointerDown={handlePinPointerDown}
                    onPointerUp={handlePinPointerUp}
                    onPointerLeave={handlePinPointerLeave}
                    onClick={handlePinClick}
                    aria-label={
                      pinMode === "locked"
                        ? "Cart locked pinned (click to unpin)"
                        : pinMode === "session"
                        ? "Cart session pinned (click to unpin, long-press to lock)"
                        : "Pin cart (click for session, long-press to lock)"
                    }
                    title={
                      pinMode === "locked"
                        ? "Locked Pinned · Persists on close"
                        : pinMode === "session"
                        ? "Session Pinned · Tapout disabled"
                        : "Pin Cart · Click for session, long-press to lock"
                    }
                    className={cn(
                      "p-1.5 sm:p-1 rounded-[4px] cursor-pointer transition-all flex items-center gap-1 text-[10px] font-mono",
                      pinMode === "locked"
                        ? "bg-neutral-950 text-white font-bold px-1.5 shadow-xs"
                        : pinMode === "session"
                        ? "bg-[#E5E0D8] text-neutral-950 font-medium px-1.5"
                        : "text-neutral-400 hover:text-neutral-900 hover:bg-neutral-200/60"
                    )}
                  >
                    <Pin
                      className={cn(
                        "w-3.5 h-3.5 transition-transform",
                        pinMode !== "unpinned" ? "rotate-45 fill-current" : ""
                      )}
                    />
                    {pinMode === "locked" && <span>LOCKED</span>}
                    {pinMode === "session" && <span>PINNED</span>}
                  </button>

                  <button
                    type="button"
                    onClick={handleClose}
                    aria-label="Close Mini-Cart"
                    className="min-w-[36px] min-h-[36px] sm:min-w-0 sm:min-h-0 sm:p-1 rounded-[4px] cursor-pointer transition-colors text-neutral-400 hover:text-rose-600 hover:bg-rose-50/80 flex items-center justify-center"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

            {/* ── Body ── */}
            {items.length === 0 ? (
              <div className="py-8 text-center flex flex-col items-center justify-center gap-2">
                <ShoppingBag className="w-8 h-8 text-neutral-300 stroke-[1.5]" />
                <p className="font-serif text-xs uppercase tracking-widest text-neutral-500 font-bold">
                  Your bag is empty
                </p>
                <p className="text-[10px] text-neutral-400 font-mono mt-0.5">
                  Add pieces from the catalogue to begin.
                </p>
              </div>
            ) : (
              /* Compact Cart View */
              <div className="flex flex-col gap-3">
                {/* Dispatched WhatsApp Notification Banner */}
                {whatsAppDispatchedRef && (
                  <div className="p-2.5 bg-emerald-950 text-white border border-emerald-800 rounded-[4px] flex items-center justify-between text-[10px] font-mono">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>Concierge Order Staged · {whatsAppDispatchedRef}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setWhatsAppDispatchedRef(null)}
                      className="text-emerald-400 hover:text-white text-xs pl-1 cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                )}

                {/* Fixed-Height Items Window (max-h-[38dvh] mobile / max-h-[240px] desktop; Internal Scroll) */}
                <div 
                  ref={itemsScrollContainerRef}
                  className="max-h-[38dvh] sm:max-h-[240px] overflow-y-auto flex flex-col gap-2.5 pl-1.5 pr-2 py-1.5 -mr-2 sm:-mr-2.5 scroll-py-1.5 overscroll-contain [scrollbar-width:thin] [scrollbar-color:#C5BFB5_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-[#D5D0C5] [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-[#A8A29E]"
                >
                  {items.map((item) => {
                    const isSelected = selectedItemIds.has(item.id);
                    const unitPrice = item.variant.price ?? item.product.retailPrice;
                    const isPulsing = pulsingItemId === item.id;

                    return (
                      <motion.div
                        key={item.id}
                        ref={(el) => {
                          itemCardRefs.current[item.id] = el;
                        }}
                        animate={
                          isPulsing
                            ? { scale: [1, 1.025, 0.99, 1] }
                            : { scale: 1 }
                        }
                        transition={{ duration: 0.45, ease: "easeInOut" }}
                        className={cn(
                          "bg-white rounded-[6px] border border-[#E5E0D8] shadow-xs flex flex-col overflow-hidden shrink-0 transition-shadow",
                          isPulsing && "relative z-10 ring-1 ring-neutral-950 shadow-md"
                        )}
                      >
                        {/* Zone 1: Visual Packshot & Uncrunched Metadata */}
                        <div className="p-3 flex items-center gap-3">
                          <div className="relative w-12 h-14 bg-[#FAF8F5] rounded-[4px] border border-[#E5E0D8] shrink-0 flex items-center justify-center overflow-hidden">
                            {item.product.images?.[0]?.url ? (
                              <Image
                                src={item.product.images[0].url}
                                alt={item.product.publicName}
                                fill
                                sizes="48px"
                                className="object-cover"
                              />
                            ) : (
                              <ShoppingBag className="w-4 h-4 text-neutral-600" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0 flex flex-col justify-center">
                            <h4 className="font-serif text-[13px] font-semibold text-neutral-950 leading-tight">
                              {item.product.publicName}
                            </h4>
                            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono mt-0.5 text-neutral-600">
                              <span className="uppercase">
                                Size {item.variant.options?.size || item.variant.name}
                              </span>
                              <span>·</span>
                              <span className="font-bold text-neutral-950 tabular-nums">
                                {formatCurrency(unitPrice)}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Zone 2: Dedicated Action Controls Row */}
                        <div className="px-3 py-2 border-t border-[#E5E0D8] bg-[#FAF8F5]/30 flex items-center justify-between">
                          {/* Selection Checkbox on the Left */}
                          <button
                            type="button"
                            onClick={() => toggleSelectItem(item.id)}
                            aria-label={`Toggle selection of ${item.product.publicName}`}
                            className="flex items-center gap-1.5 text-[10px] font-mono text-neutral-600 hover:text-neutral-950 cursor-pointer"
                          >
                            <div
                              className={cn(
                                "w-3.5 h-3.5 rounded-[3px] border flex items-center justify-center transition-all",
                                isSelected
                                  ? "bg-neutral-950 border-neutral-950 text-white"
                                  : "border-neutral-300 bg-white hover:border-neutral-500"
                              )}
                            >
                              {isSelected && <Check className="w-2.5 h-2.5 stroke-[3.5] text-white" />}
                            </div>
                            <span>Selected</span>
                          </button>

                          {/* Mutation Actions on the Right */}
                          <div className="flex items-center gap-2">
                            <div className="flex items-center px-1.5 py-0.5 rounded-[4px] border border-[#DCD6CA] bg-[#FAF8F5]">
                              <button
                                type="button"
                                onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                aria-label={`Decrease quantity of ${item.product.publicName}`}
                                className="relative p-0.5 text-neutral-600 hover:text-black cursor-pointer after:absolute after:-inset-2 after:content-['']"
                              >
                                <Minus className="w-2.5 h-2.5" />
                              </button>
                              <span 
                                className={cn(
                                  "px-2 text-[10px] font-mono font-bold tabular-nums transition-colors",
                                  isPulsing ? "text-emerald-700 font-black scale-110" : "text-neutral-950"
                                )}
                              >
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                aria-label={`Increase quantity of ${item.product.publicName}`}
                                className="relative p-0.5 text-neutral-600 hover:text-black cursor-pointer after:absolute after:-inset-2 after:content-['']"
                              >
                                <Plus className="w-2.5 h-2.5" />
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => removeItem(item.id)}
                              aria-label="Remove item from bag"
                              className="relative text-neutral-400 hover:text-rose-600 p-1 transition-colors cursor-pointer after:absolute after:-inset-2 after:content-['']"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>

                {/* ── Pinned Footer: Subtotal & Shipping (Full-Bleed Divider Touching Card Body) ── */}
                <div className="-mx-4 sm:-mx-5 px-4 sm:px-5 pt-3 border-t border-[#E5E0D8] flex flex-col gap-1 shrink-0">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-neutral-600 font-bold uppercase tracking-[0.16em]">Subtotal</span>
                    <span
                      aria-live="polite"
                      aria-atomic="true"
                      className="font-bold text-neutral-950 text-sm tabular-nums font-black"
                    >
                      {formatCurrency(activeSubtotal)}
                    </span>
                  </div>
                  <p className="text-[10px] sm:text-[11px] text-neutral-500 text-center italic font-serif mt-0.5">
                    Complimentary express dispatch in Lagos included.
                  </p>
                </div>

                {/* ── Side-by-Side Dual Checkout Actions (Thumb Zone 48px Mobile / ZERO ARROWS) ── */}
                <div className="flex items-center gap-2 pt-1 shrink-0">
                  {/* Pathway 1: WhatsApp Concierge Dispatch */}
                  <button
                    type="button"
                    onClick={handleLaunchWhatsApp}
                    aria-label="WhatsApp Order"
                    className="flex-1 min-h-[48px] sm:min-h-[44px] px-2.5 rounded-[6px] bg-[#0A2E1B] hover:bg-[#123E26] active:bg-[#15462b] border border-[#1C5734] text-white flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs group active:scale-[0.98]"
                  >
                    <WhatsAppIcon className="w-3.5 h-3.5 text-[#25D366] group-hover:scale-105 transition-transform shrink-0" />
                    <span className="text-[11px] sm:text-[10px] font-bold uppercase tracking-[0.06em] whitespace-nowrap text-white">
                      WhatsApp Order
                    </span>
                  </button>

                  {/* Pathway 2: Direct Production Checkout */}
                  <button
                    type="button"
                    onClick={handleProceedToCheckout}
                    aria-label="Proceed to Checkout"
                    className="flex-1 min-h-[48px] sm:min-h-[44px] px-2.5 rounded-[6px] bg-neutral-950 hover:bg-neutral-800 active:bg-neutral-900 text-white border border-neutral-900 font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs group active:scale-[0.98]"
                  >
                    <CreditCard className="w-3.5 h-3.5 text-neutral-300 group-hover:scale-105 transition-transform shrink-0 stroke-[2.2]" />
                    <span className="text-[11px] sm:text-[10px] font-bold uppercase tracking-[0.06em] whitespace-nowrap text-white">
                      Checkout
                    </span>
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  </>
);
}
