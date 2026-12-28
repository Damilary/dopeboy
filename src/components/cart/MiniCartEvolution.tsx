"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import Image from "next/image";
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
  ArrowLeft,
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

export default function MiniCartEvolution() {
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
  const [activeInlineView, setActiveInlineView] = useState<"cart" | "online-checkout">("cart");
  const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(new Set());

  // Online checkout simulated state
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [paymentStatus, setPaymentStatus] = useState<"idle" | "processing" | "success">("idle");
  const [orderRef, setOrderRef] = useState<string>("");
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

  const TOAST_DURATION = 6000;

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
          setIsCardOpen(false);
          setActiveInlineView("cart");
        }
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsCardOpen(false);
        setActiveInlineView("cart");
        if (pinMode === "session") {
          setPinMode("unpinned");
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

  const handleClose = () => {
    setIsCardOpen(false);
    setActiveInlineView("cart");
    // Session pin resets to unpinned on explicit close; locked pin persists
    if (pinMode === "session") {
      setPinMode("unpinned");
    }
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
    setOrderRef(ref);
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

  // Instant Online Payment (Simulated inline inside mini-cart card)
  const handlePayOnlineSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerEmail || !customerName) return;

    setPaymentStatus("processing");
    const ref = `DBY-PAY-${Date.now().toString().slice(-6)}`;
    setOrderRef(ref);

    setTimeout(() => {
      setPaymentStatus("success");
      clearCart();
    }, 1000);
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
        <div data-launcher-pill="true" className="fixed bottom-6 right-6 md:bottom-8 md:right-8 z-40 select-none">
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => {
              setIsCardOpen(!isCardOpen);
              setActiveInlineView("cart");
            }}
            aria-label={`Open Mini-Cart with ${itemCount} items`}
            className="flex items-center gap-2.5 py-2.5 px-4 shadow-[0_12px_36px_rgba(0,0,0,0.1)] backdrop-blur-md cursor-pointer transition-all border rounded-full bg-[#FAF8F5] hover:bg-[#F2EFE9] text-neutral-950 border-[#E5E0D8]"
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

      {/* ── Compact Luxury Floating Mini-Cart Card (Fixed Height, Internal Scroll, Full-Bleed Dividers) ── */}
      <AnimatePresence>
        {isCardOpen && (
          <motion.div
            key="mini-cart-evolution-card"
            ref={cardRef}
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={SPRING_TRANSITION}
            className="fixed bottom-20 right-4 sm:right-6 md:bottom-22 md:right-8 z-50 w-[370px] max-w-[calc(100vw-2rem)] bg-[#FAF8F5] text-neutral-950 rounded-[10px] border border-[#E5E0D8] shadow-[0_25px_60px_rgba(0,0,0,0.14)] p-4 sm:p-5 flex flex-col gap-3 select-none backdrop-blur-2xl overflow-hidden"
          >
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
                    "p-1 rounded-[4px] cursor-pointer transition-all flex items-center gap-1 text-[10px] font-mono",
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
                  className="p-1 rounded-[4px] cursor-pointer transition-colors text-neutral-400 hover:text-rose-600 hover:bg-rose-50/80"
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
            ) : activeInlineView === "cart" ? (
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

                {/* Fixed-Height Items Window (max-h-[240px]; Card Never Balloons; Internal Scroll) */}
                <div 
                  ref={itemsScrollContainerRef}
                  className="max-h-[240px] overflow-y-auto flex flex-col gap-2.5 pl-1.5 pr-2 py-1.5 -mr-2 sm:-mr-2.5 scroll-py-1.5 overscroll-contain [scrollbar-width:thin] [scrollbar-color:#C5BFB5_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-[#D5D0C5] [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-[#A8A29E]"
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
                                className="p-0.5 text-neutral-600 hover:text-black cursor-pointer"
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
                                className="p-0.5 text-neutral-600 hover:text-black cursor-pointer"
                              >
                                <Plus className="w-2.5 h-2.5" />
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => removeItem(item.id)}
                              aria-label="Remove item from bag"
                              className="text-neutral-400 hover:text-rose-600 p-1 transition-colors cursor-pointer"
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
                    <span className="font-bold text-neutral-950 text-sm tabular-nums font-black">
                      {formatCurrency(activeSubtotal)}
                    </span>
                  </div>
                  <p className="text-[10px] sm:text-[11px] text-neutral-500 text-center italic font-serif mt-0.5">
                    Complimentary express dispatch in Lagos included.
                  </p>
                </div>

                {/* ── Side-by-Side Dual Checkout Actions (ZERO ARROWS) ── */}
                <div className="flex items-center gap-2 pt-1 shrink-0">
                  {/* Pathway 1: WhatsApp Concierge Dispatch */}
                  <button
                    type="button"
                    onClick={handleLaunchWhatsApp}
                    aria-label="WhatsApp Order"
                    className="flex-1 min-h-[44px] px-2.5 rounded-[6px] bg-[#0A2E1B] hover:bg-[#123E26] border border-[#1C5734] text-white flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs group active:scale-[0.98]"
                  >
                    <WhatsAppIcon className="w-3.5 h-3.5 text-[#25D366] group-hover:scale-105 transition-transform shrink-0" />
                    <span className="text-[10px] font-bold uppercase tracking-[0.06em] whitespace-nowrap text-white">
                      WhatsApp Order
                    </span>
                  </button>

                  {/* Pathway 2: Instant Checkout */}
                  <button
                    type="button"
                    onClick={() => setActiveInlineView("online-checkout")}
                    aria-label="Instant Checkout"
                    className="flex-1 min-h-[44px] px-2.5 rounded-[6px] bg-neutral-950 hover:bg-neutral-800 text-white border border-neutral-900 font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs group active:scale-[0.98]"
                  >
                    <CreditCard className="w-3.5 h-3.5 text-neutral-300 group-hover:scale-105 transition-transform shrink-0 stroke-[2.2]" />
                    <span className="text-[10px] font-bold uppercase tracking-[0.06em] whitespace-nowrap text-white">
                      Instant Checkout
                    </span>
                  </button>
                </div>
              </div>
            ) : (
              /* Inline Paystack Guest Checkout Form (Direct inside Mini-Cart Card) */
              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => setActiveInlineView("cart")}
                  className="inline-flex items-center gap-1.5 text-[10px] font-mono text-neutral-500 hover:text-black transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3 h-3" />
                  <span>Back to Bag</span>
                </button>

                <div className="border-b border-[#E5E0D8] pb-2">
                  <span className="text-[9px] font-mono uppercase tracking-[0.2em] text-neutral-500">
                    Instant Online Checkout
                  </span>
                  <h4 className="text-xs font-serif uppercase tracking-tight text-neutral-950 mt-0.5">
                    Pay Online with Paystack
                  </h4>
                </div>

                {paymentStatus === "success" ? (
                  <div className="py-6 flex flex-col items-center text-center gap-2.5">
                    <CheckCircle2 className="w-9 h-9 text-emerald-600" />
                    <h5 className="text-xs font-bold uppercase text-neutral-950 font-mono tracking-wider">
                      Payment Confirmed
                    </h5>
                    <p className="text-[10px] text-neutral-600 font-mono">
                      Order Reference: <span className="text-neutral-950 font-bold">{orderRef}</span>
                    </p>
                    <p className="text-[10px] text-neutral-500">
                      Your receipt and tracking link have been dispatched.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setIsCardOpen(false);
                        setActiveInlineView("cart");
                        setPaymentStatus("idle");
                      }}
                      className="mt-2 px-4 py-2 bg-neutral-950 hover:bg-neutral-800 text-white text-[10px] font-mono font-bold uppercase rounded-[4px] cursor-pointer"
                    >
                      Close Bag
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handlePayOnlineSubmit} className="flex flex-col gap-2.5">
                    <div>
                      <label className="text-[9px] font-mono uppercase text-neutral-600 block mb-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        required
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Damilare Adebayo"
                        className="w-full bg-white border border-[#E5E0D8] rounded-[4px] px-2.5 py-1.5 text-xs text-neutral-950 placeholder-neutral-400 focus:outline-none focus:border-neutral-950 font-mono"
                      />
                    </div>

                    <div>
                      <label className="text-[9px] font-mono uppercase text-neutral-600 block mb-1">
                        Email Address
                      </label>
                      <input
                        type="email"
                        required
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        placeholder="client@crestoraventures.com"
                        className="w-full bg-white border border-[#E5E0D8] rounded-[4px] px-2.5 py-1.5 text-xs text-neutral-950 placeholder-neutral-400 focus:outline-none focus:border-neutral-950 font-mono"
                      />
                    </div>

                    <div>
                      <label className="text-[9px] font-mono uppercase text-neutral-600 block mb-1">
                        Delivery Address (Lagos)
                      </label>
                      <input
                        type="text"
                        value={customerAddress}
                        onChange={(e) => setCustomerAddress(e.target.value)}
                        placeholder="Victoria Island, Lagos"
                        className="w-full bg-white border border-[#E5E0D8] rounded-[4px] px-2.5 py-1.5 text-xs text-neutral-950 placeholder-neutral-400 focus:outline-none focus:border-neutral-950 font-mono"
                      />
                    </div>

                    <div className="pt-2 border-t border-[#E5E0D8] flex items-center justify-between text-xs font-mono">
                      <span className="text-neutral-500">Total to Pay:</span>
                      <span className="text-neutral-950 font-bold">{formatCurrency(activeSubtotal)}</span>
                    </div>

                    <button
                      type="submit"
                      disabled={paymentStatus === "processing"}
                      className="w-full min-h-[42px] mt-1 bg-neutral-950 hover:bg-neutral-800 text-white text-[10px] font-mono font-bold uppercase tracking-wider rounded-[4px] flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-50"
                    >
                      {paymentStatus === "processing" ? (
                        <span>Simulating Paystack Checkout...</span>
                      ) : (
                        <>
                          <CreditCard className="w-3.5 h-3.5" />
                          <span>Pay {formatCurrency(activeSubtotal)}</span>
                        </>
                      )}
                    </button>
                  </form>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
