"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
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
  RotateCcw,
  Sparkles,
  Zap,
  Pin
} from "lucide-react";
import LabNavigation from "@/components/lab/LabNavigation";
import TopShell from "@/components/layout/TopShell";
import Footer from "@/components/layout/Footer";
import { useLabMode } from "@/components/lab/LabModeContext";
import type { Announcement } from "@/data/site-announcements";
import { formatCurrency } from "@/lib/utils/currency";
import type { Product } from "@/types/commerce";
import { cn } from "@/lib/utils";

// ── Types & Contracts ────────────────────────────────────────────────────────

export interface LabCartItem {
  id: string;
  name: string;
  size: string;
  fabric: string;
  price: number;
  quantity: number;
  image: string;
}

export const DEFAULT_SAMPLE_ITEMS: LabCartItem[] = [
  {
    id: "item-1",
    name: "Lagos High-Life Graphic Tee",
    size: "L",
    fabric: "280GSM Heavyweight",
    price: 28000,
    quantity: 4,
    image: "/images/products/tee-black.png",
  },
  {
    id: "item-2",
    name: "Monolith Oversized Zip Hoodie",
    size: "XL",
    fabric: "450GSM French Terry",
    price: 62000,
    quantity: 3,
    image: "/images/products/hoodie-black.png",
  },
];

// Authentic Dopeboy Catalogue Showcase Pieces for interactive testing
export const CATALOGUE_SHOWCASE_PIECES = [
  {
    name: "Lagos High-Life Graphic Tee",
    size: "L",
    fabric: "280GSM Heavyweight",
    price: 28000,
    image: "/images/products/tee-black.png",
    category: "Capsule Graphic",
  },
  {
    name: "Monolith Oversized Zip Hoodie",
    size: "XL",
    fabric: "450GSM French Terry",
    price: 62000,
    image: "/images/products/hoodie-black.png",
    category: "Monolith Outerwear",
  },
  {
    name: "Lekki Heavyweight Cargo Trouser",
    size: "34",
    fabric: "Structured Ripstop",
    price: 48000,
    image: "/images/products/cargo-black.png",
    category: "Tailored Utility",
  },
  {
    name: "Midnight Silk Camp Collar Shirt",
    size: "M",
    fabric: "100% Mulberry Silk",
    price: 38000,
    image: "/images/products/shirt-silk.png",
    category: "Atelier Resort",
  },
];

const SPRING_TRANSITION = {
  type: "spring" as const,
  stiffness: 450,
  damping: 35,
};

// Authentic WhatsApp Brand Icon matching official geometry
function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M17.472 14.382c-.301-.15-1.78-.878-2.056-.979-.276-.1-.476-.15-.677.15-.2.301-.777.979-.953 1.18-.175.2-.351.226-.652.075-.301-.15-1.27-.468-2.42-1.493-.895-.798-1.5-1.783-1.676-2.084-.175-.301-.019-.464.132-.614.136-.135.301-.351.452-.527.15-.175.2-.301.301-.502.1-.2.05-.376-.025-.527-.075-.15-.677-1.631-.928-2.234-.244-.588-.493-.508-.677-.518-.175-.009-.376-.011-.577-.011-.2 0-.527.075-.803.376-.276.301-1.053 1.029-1.053 2.509 0 1.48 1.079 2.909 1.229 3.11.15.2 2.123 3.242 5.143 4.548.718.311 1.279.497 1.716.636.722.23 1.379.197 1.898.12.578-.087 1.78-.727 2.031-1.429.251-.702.251-1.304.175-1.43-.075-.125-.276-.2-.577-.35zM12.04 2C6.51 2 2.02 6.49 2.02 12.02c0 1.78.47 3.51 1.36 5.04L2 22.04l5.12-1.34c1.48.81 3.15 1.24 4.92 1.24 5.53 0 10.02-4.49 10.02-10.02C22.06 6.49 17.57 2 12.04 2z" />
    </svg>
  );
}

// ── Main Proving Ground Component ─────────────────────────────────────────────

interface MiniCartProvingGroundProps {
  initialProducts?: Product[];
  announcements?: Announcement[];
}

export default function MiniCartProvingGround({
  initialProducts,
  announcements = [],
}: MiniCartProvingGroundProps) {
  const { mode } = useLabMode();
  const isCustomer = mode === "customer";

  // Cart & Interaction State
  const [cartItems, setCartItems] = useState<LabCartItem[]>(DEFAULT_SAMPLE_ITEMS);
  const [selectedItemIds, setSelectedItemIds] = useState<Set<string>>(
    new Set(DEFAULT_SAMPLE_ITEMS.map((i) => i.id))
  );
  const [isMiniCartOpen, setIsMiniCartOpen] = useState(false);
  const [isJiggling, setIsJiggling] = useState(false);
  const [pinMode, setPinMode] = useState<"unpinned" | "session" | "locked">("unpinned");
  const [pulsingItemId, setPulsingItemId] = useState<string | null>(null);
  const [isToastPaused, setIsToastPaused] = useState(false);
  const [activeNotification, setActiveNotification] = useState<{
    item: LabCartItem;
    id: number;
    consecutiveCount: number;
  } | null>(null);

  // Online checkout state inside mini-cart
  const [whatsAppDispatched, setWhatsAppDispatched] = useState<string | null>(null);

  const cardRef = useRef<HTMLDivElement>(null);
  const notificationTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const toastStartTimeRef = useRef<number>(0);
  const toastRemainingTimeRef = useRef<number>(6000);
  const toastScrollStartYRef = useRef<number>(0);

  const longPressTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isLongPressRef = useRef(false);

  const itemCardRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const itemsScrollContainerRef = useRef<HTMLDivElement>(null);

  // Totals
  const itemCount = useMemo(() => cartItems.reduce((acc, i) => acc + i.quantity, 0), [cartItems]);
  const activeItems = useMemo(
    () => cartItems.filter((i) => selectedItemIds.has(i.id)),
    [cartItems, selectedItemIds]
  );
  const subtotal = useMemo(
    () => activeItems.reduce((acc, i) => acc + i.price * i.quantity, 0),
    [activeItems]
  );

  const TOAST_DURATION = 6000;

  const startToastTimer = (durationMs: number) => {
    if (notificationTimeoutRef.current) clearTimeout(notificationTimeoutRef.current);
    toastStartTimeRef.current = Date.now();
    toastRemainingTimeRef.current = durationMs;
    setIsToastPaused(false);
    notificationTimeoutRef.current = setTimeout(() => {
      setActiveNotification(null);
    }, durationMs);
  };

  const handleMouseEnterToast = () => {
    if (notificationTimeoutRef.current) {
      clearTimeout(notificationTimeoutRef.current);
      notificationTimeoutRef.current = null;
    }
    const elapsed = Date.now() - toastStartTimeRef.current;
    toastRemainingTimeRef.current = Math.max(1500, toastRemainingTimeRef.current - elapsed);
    setIsToastPaused(true);
  };

  const handleMouseLeaveToast = () => {
    setIsToastPaused(false);
    toastStartTimeRef.current = Date.now();
    if (notificationTimeoutRef.current) clearTimeout(notificationTimeoutRef.current);
    notificationTimeoutRef.current = setTimeout(() => {
      setActiveNotification(null);
    }, toastRemainingTimeRef.current);
  };

  // Passive window scroll listener to gently dissolve toast on active page scroll (>80px delta)
  useEffect(() => {
    if (!activeNotification) return;

    const handleScroll = () => {
      const delta = Math.abs(window.scrollY - toastScrollStartYRef.current);
      if (delta > 80) {
        setActiveNotification(null);
        if (notificationTimeoutRef.current) {
          clearTimeout(notificationTimeoutRef.current);
          notificationTimeoutRef.current = null;
        }
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, [activeNotification]);

  // Frictionless click-outside (tapout) and Escape key dismissal with Pin Guard
  useEffect(() => {
    if (!isMiniCartOpen) return;

    const handleClickOutside = (e: MouseEvent | TouchEvent) => {
      // Tapout is suspended when cart is pinned (session or locked)
      if (pinMode !== "unpinned") return;

      const target = e.target as HTMLElement | null;
      if (cardRef.current && !cardRef.current.contains(target as Node)) {
        if (!target?.closest("[data-launcher-pill]") && !target?.closest("[data-view-bag-btn]")) {
          setIsMiniCartOpen(false);
        }
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsMiniCartOpen(false);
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
  }, [isMiniCartOpen, pinMode]);

  // Prune deleted item IDs from selectedItemIds without overriding deliberate unselections
  useEffect(() => {
    const validIds = new Set(cartItems.map((i) => i.id));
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
      return changed ? next : prev;
    });
  }, [cartItems]);

  // Trigger Notification Handler (Refined 6.0s duration with consecutive multiplier)
  const triggerNotification = (customItem?: LabCartItem) => {
    const itemToTrigger = customItem || cartItems[0] || DEFAULT_SAMPLE_ITEMS[0];

    setActiveNotification((prev) => {
      const isSame = prev && prev.item.name === itemToTrigger.name;
      const nextCount = isSame ? prev.consecutiveCount + 1 : 1;
      return {
        item: itemToTrigger,
        id: Date.now(),
        consecutiveCount: nextCount,
      };
    });

    toastScrollStartYRef.current = typeof window !== "undefined" ? window.scrollY : 0;
    startToastTimer(TOAST_DURATION);
  };

  // Natural Add-to-Bag handler for authentic catalogue cards
  const handleAddToCart = (piece: typeof CATALOGUE_SHOWCASE_PIECES[0]) => {
    const existingIndex = cartItems.findIndex((i) => i.name === piece.name);

    if (existingIndex > -1) {
      // Increment quantity of existing piece
      const targetItem = cartItems[existingIndex];
      const updatedItem: LabCartItem = { ...targetItem, quantity: targetItem.quantity + 1 };
      const nextCart = [...cartItems];
      nextCart[existingIndex] = updatedItem;
      setCartItems(nextCart);
      setSelectedItemIds((prev) => new Set([...prev, targetItem.id]));

      // Trigger bag jiggle micro-interaction
      setIsJiggling(true);
      setTimeout(() => setIsJiggling(false), 650);

      if (isMiniCartOpen) {
        // Trigger tactile micro-pulse on target piece
        setPulsingItemId(targetItem.id);
        setTimeout(() => setPulsingItemId(null), 900);

        // Smoothly scroll the 240px container to the target piece
        setTimeout(() => {
          const el = itemCardRefs.current[targetItem.id];
          if (itemsScrollContainerRef.current && el) {
            const container = itemsScrollContainerRef.current;
            const targetTop = Math.max(0, el.offsetTop - container.offsetTop - 6);
            container.scrollTo({ top: targetTop, behavior: "smooth" });
          } else if (itemsScrollContainerRef.current) {
            itemsScrollContainerRef.current.scrollTo({ top: 0, behavior: "smooth" });
          }
        }, 50);

        // Suppress redundant floating toast if pinned
        if (pinMode !== "unpinned") {
          setActiveNotification(null);
          if (notificationTimeoutRef.current) clearTimeout(notificationTimeoutRef.current);
          return;
        }
      }

      triggerNotification(updatedItem);
    } else {
      // Add as new piece with synchronous selection update to avoid render desynchronization
      const newItem: LabCartItem = {
        id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: piece.name,
        size: piece.size,
        fabric: piece.fabric,
        price: piece.price,
        quantity: 1,
        image: piece.image,
      };

      setCartItems((prev) => [newItem, ...prev]);
      setSelectedItemIds((prev) => new Set([newItem.id, ...prev]));

      // Trigger bag jiggle micro-interaction
      setIsJiggling(true);
      setTimeout(() => setIsJiggling(false), 650);

      if (isMiniCartOpen) {
        setPulsingItemId(newItem.id);
        setTimeout(() => setPulsingItemId(null), 900);

        setTimeout(() => {
          if (itemsScrollContainerRef.current) {
            itemsScrollContainerRef.current.scrollTo({ top: 0, behavior: "smooth" });
          }
        }, 50);

        if (pinMode !== "unpinned") {
          setActiveNotification(null);
          if (notificationTimeoutRef.current) clearTimeout(notificationTimeoutRef.current);
          return;
        }
      }

      triggerNotification(newItem);
    }
  };

  const handleUpdateQuantity = (id: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) => {
          if (item.id === id) {
            const nextQty = item.quantity + delta;
            return nextQty > 0 ? { ...item, quantity: nextQty } : null;
          }
          return item;
        })
        .filter(Boolean) as LabCartItem[]
    );
  };

  const handleRemoveItem = (id: string) => {
    setCartItems((prev) => prev.filter((i) => i.id !== id));
  };

  const handleToggleSelect = (id: string) => {
    setSelectedItemIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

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
    setIsMiniCartOpen(false);
    // Session pin resets to unpinned on explicit close; locked pin persists
    if (pinMode === "session") {
      setPinMode("unpinned");
    }
  };

  const handleWhatsAppDispatch = () => {
    const ref = `DBY-${Date.now().toString().slice(-6)}`;
    setWhatsAppDispatched(ref);
    setTimeout(() => setWhatsAppDispatched(null), 5000);
  };

  return (
    <div className="min-h-screen flex flex-col font-sans select-none overflow-x-hidden bg-[#FAFAF9] text-[#0C0A09]">
      {/* ── Top Navigation Chrome Layer (Dual-Plane) ── */}
      {isCustomer ? (
        <TopShell
          announcements={announcements}
          forceTransparentUntilScroll={false}
        />
      ) : (
        <LabNavigation activeTab="mini-cart" />
      )}

      {/* ── Discreet Utility Bar (Only visible in Lab Inspector) ── */}
      {!isCustomer && (
        <section className="bg-[#FAF8F5] border-b border-[#E5E0D8] px-4 md:px-8 py-2.5 text-neutral-800">
          <div className="container mx-auto max-w-[1440px] flex flex-wrap items-center justify-between gap-3">
            {/* Quick Trigger Affordances */}
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-500 mr-1">
                Console:
              </span>
              <button
                onClick={() => triggerNotification()}
                className="px-3 py-1.5 rounded-[4px] bg-white hover:bg-neutral-100 text-neutral-900 border border-[#E5E0D8] text-[10px] font-mono font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Zap className="w-3 h-3 text-neutral-900" />
                Trigger Add Notification
              </button>

              <button
                onClick={() => setIsMiniCartOpen(!isMiniCartOpen)}
                aria-label="Toggle Mini-Cart Drawer"
                className="px-3 py-1.5 rounded-[4px] bg-neutral-950 hover:bg-neutral-800 text-white border border-neutral-900 text-[10px] font-mono font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <ShoppingBag className="w-3 h-3 text-white" />
                {isMiniCartOpen ? "Close Mini-Cart" : "Open Mini-Cart"}
              </button>
            </div>

            {/* Telemetry & Clean Reset */}
            <div className="flex items-center gap-4">
              <button
                onClick={() => {
                  setCartItems(DEFAULT_SAMPLE_ITEMS);
                  setSelectedItemIds(new Set(DEFAULT_SAMPLE_ITEMS.map((i) => i.id)));
                  setIsMiniCartOpen(false);
                  setActiveNotification(null);
                }}
                className="text-[10px] font-mono text-neutral-500 hover:text-neutral-950 uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                Reset Baseline Bag
              </button>

              <span className="text-[10px] font-mono text-neutral-500 hidden sm:inline">
                Bag: <strong className="text-neutral-950">{itemCount}</strong> · Subtotal: <strong className="text-neutral-950">{formatCurrency(subtotal)}</strong>
              </span>

              <span className="text-[10px] font-mono text-neutral-500 hidden md:inline border-l border-[#E5E0D8] pl-3">
                Pin Mode:{" "}
                <strong
                  className={cn(
                    "font-bold uppercase",
                    pinMode === "locked"
                      ? "text-emerald-700"
                      : pinMode === "session"
                      ? "text-amber-700"
                      : "text-neutral-950"
                  )}
                >
                  {pinMode}
                </strong>
              </span>
            </div>
          </div>
        </section>
      )}

      {/* ── Active Notification Toast (Hover-Pause, Dynamic Multiplier, Integrated Bottom Borderline, 6.0s Timer) ── */}
      <AnimatePresence>
        {activeNotification && (
          <motion.div
            key={activeNotification.id}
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
            <NotificationCardRefined
              notification={activeNotification}
              isToastPaused={isToastPaused}
              onClose={() => setActiveNotification(null)}
              onOpenCart={() => {
                setActiveNotification(null);
                setIsMiniCartOpen(true);
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Living Proving Ground Surface (Authentic Catalogue Showcase) ── */}
      <main className="flex-1 container mx-auto max-w-[1440px] p-6 md:p-10 flex flex-col gap-8">
        {/* Editorial Header */}
        <div className="border-b border-[#E5E0D8] pb-4">
          <span className="text-[10px] font-mono font-bold uppercase tracking-[0.25em] text-neutral-500">
            {isCustomer ? "Core Collection" : "Interactive Proving Ground"}
          </span>
          <h1 className="text-2xl md:text-3xl font-serif uppercase tracking-tight text-neutral-950 mt-1">
            {isCustomer ? "Dopeboy Signature Edit" : "Shopping Trinity: Real Production Flow"}
          </h1>
          <p className="text-xs text-neutral-600 mt-1 max-w-2xl leading-relaxed">
            {isCustomer
              ? "Select pieces from our current catalogue edit. Experience instant in-bag additions, tactile updates, and swift concierge checkout."
              : "Test adding pieces to bag. The launcher pill jiggles and updates total, the 6.0s bottom-border toast slides down, and the compact fixed-height popover opens with smooth internal scrolling regardless of whether 2, 5, or 20 items are added."}
          </p>
        </div>

        {/* Real Catalogue Showcase Grid (Click "Add to Bag" on any piece to naturally test) */}
        <section aria-label="Catalogue Showcase" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {CATALOGUE_SHOWCASE_PIECES.map((piece) => (
            <div
              key={piece.name}
              className="bg-[#FAF8F5] rounded-[10px] border border-[#E5E0D8] p-4 flex flex-col justify-between gap-4 shadow-xs hover:border-neutral-400 transition-colors"
            >
              <div className="flex flex-col gap-3">
                {/* Visual Thumbnail */}
                <div className="w-full h-44 bg-white rounded-[6px] border border-[#E5E0D8] flex items-center justify-center overflow-hidden shadow-xs relative">
                  <ShoppingBag className="w-10 h-10 text-neutral-400 stroke-[1.2]" />
                  <span className="absolute top-2.5 left-2.5 text-[9px] font-mono uppercase tracking-widest px-2 py-0.5 rounded-full bg-[#FAF8F5] border border-[#E5E0D8] text-neutral-700 font-bold">
                    {piece.category}
                  </span>
                </div>

                {/* Details */}
                <div>
                  <h3 className="font-serif text-sm font-semibold text-neutral-950 leading-snug">
                    {piece.name}
                  </h3>
                  <div className="flex items-center gap-1.5 text-[11px] font-mono mt-1 text-neutral-600">
                    <span className="uppercase">Size {piece.size}</span>
                    <span>·</span>
                    <span className="uppercase">{piece.fabric}</span>
                  </div>
                  <div className="text-sm font-mono font-bold text-neutral-950 mt-2 tabular-nums">
                    {formatCurrency(piece.price)}
                  </div>
                </div>
              </div>

              {/* Add to Bag Action */}
              <button
                type="button"
                onClick={() => handleAddToCart(piece)}
                className="w-full py-2.5 px-4 rounded-[6px] bg-neutral-950 hover:bg-neutral-800 text-white text-[11px] font-mono font-bold uppercase tracking-wider transition-all cursor-pointer shadow-xs active:scale-[0.99] flex items-center justify-center gap-2"
              >
                <Plus className="w-3.5 h-3.5 text-white" />
                Add to Bag
              </button>
            </div>
          ))}
        </section>

        {/* Live Staged WhatsApp Dispatch Confirmation */}
        {whatsAppDispatched && (
          <div className="p-3 bg-emerald-950 text-white border border-emerald-800 rounded-[6px] flex items-center justify-between text-xs font-mono max-w-md">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Concierge Order Dispatched · Ref: {whatsAppDispatched}</span>
            </div>
            <button
              onClick={() => setWhatsAppDispatched(null)}
              className="text-emerald-400 hover:text-white text-sm pl-2 cursor-pointer"
            >
              ×
            </button>
          </div>
        )}
      </main>

      {/* ── Authentic Footer (Only visible in Customer View for full production fidelity) ── */}
      {isCustomer && <Footer />}

      {/* ── Floating Launcher Pill (Bottom-Right Docked Unit) ── */}
      {itemCount > 0 && (
        <FloatingLauncherPill
          itemCount={itemCount}
          subtotal={subtotal}
          isJiggling={isJiggling}
          onToggle={() => setIsMiniCartOpen(!isMiniCartOpen)}
        />
      )}

      {/* ── Compact Luxury Floating Mini-Cart Popover (Fixed Overall Height & Internal Scroll) ── */}
      <AnimatePresence>
        {isMiniCartOpen && (
          <MiniCartCardRefined
            key="mini-cart-refined-card"
            cardRef={cardRef}
            itemsScrollContainerRef={itemsScrollContainerRef}
            itemCardRefs={itemCardRefs}
            items={cartItems}
            selectedItemIds={selectedItemIds}
            subtotal={subtotal}
            itemCount={itemCount}
            pinMode={pinMode}
            pulsingItemId={pulsingItemId}
            onPinPointerDown={handlePinPointerDown}
            onPinPointerUp={handlePinPointerUp}
            onPinPointerLeave={handlePinPointerLeave}
            onPinClick={handlePinClick}
            onClose={handleClose}
            onToggleSelect={handleToggleSelect}
            onUpdateQuantity={handleUpdateQuantity}
            onRemoveItem={handleRemoveItem}
            onLaunchWhatsApp={handleWhatsAppDispatch}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. REFINED NOTIFICATION TOASTER (HOVER-PAUSE, CONSECUTIVE MULTIPLIER, 6.0S TIMER)
// ─────────────────────────────────────────────────────────────────────────────

interface NotificationRefinedProps {
  notification: {
    item: LabCartItem;
    id: number;
    consecutiveCount: number;
  };
  isToastPaused: boolean;
  onClose?: () => void;
  onOpenCart?: () => void;
}

function NotificationCardRefined({
  notification,
  isToastPaused,
  onClose,
  onOpenCart,
}: NotificationRefinedProps) {
  const { item, consecutiveCount, id } = notification;

  return (
    <div className="relative overflow-hidden w-[350px] max-w-[calc(100vw-2rem)] bg-[#FAF8F5]/98 text-neutral-950 rounded-[8px] border border-[#E5E0D8] p-3.5 shadow-[0_16px_36px_rgba(0,0,0,0.12)] backdrop-blur-md flex flex-col gap-2.5">
      {/* Top Row: Flush Header & Close Button with Red Hover */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-serif uppercase tracking-[0.06em] font-bold text-neutral-900">
            Piece Added to Bag
          </span>
          {consecutiveCount > 1 && (
            <motion.span
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="px-1.5 py-0.5 rounded-[3px] bg-neutral-950 text-white font-mono text-[9px] font-bold tracking-wider"
            >
              × {consecutiveCount}
            </motion.span>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close notification"
          className="text-neutral-400 hover:text-rose-600 hover:bg-rose-50/80 rounded-[4px] p-0.5 cursor-pointer transition-colors"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Middle Row: Packshot, Title, Specs & View Bag Action */}
      <div className="flex items-center gap-3">
        <div className="relative w-10 h-12 bg-white rounded-[4px] border border-[#E5E0D8] flex items-center justify-center shrink-0 shadow-xs overflow-hidden">
          <ShoppingBag className="w-4 h-4 text-neutral-800" />
        </div>
        <div className="flex-1 min-w-0">
          <h5 className="font-serif text-xs font-semibold text-neutral-950 truncate">
            {item.name}
          </h5>
          <div className="flex items-center gap-1.5 text-[10px] font-mono mt-0.5 text-neutral-600">
            <span className="uppercase">Size {item.size}</span>
            <span>·</span>
            <span className="font-bold text-neutral-950 tabular-nums">{formatCurrency(item.price)}</span>
          </div>
        </div>
        <button
          type="button"
          data-view-bag-btn="true"
          onClick={onOpenCart}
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
          key={id}
          style={{
            transformOrigin: "left",
            animation: `dbyToastShrink 6s linear forwards`,
            animationPlayState: isToastPaused ? "paused" : "running",
          }}
          className="h-full bg-neutral-950 w-full"
        />
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. REFINED MINI-CART POPOVER (FIXED CARD HEIGHT & INTERNAL SCROLLING)
// ─────────────────────────────────────────────────────────────────────────────

interface MiniCartCardRefinedProps {
  cardRef?: React.Ref<HTMLDivElement>;
  itemsScrollContainerRef?: React.Ref<HTMLDivElement>;
  itemCardRefs?: React.MutableRefObject<Record<string, HTMLDivElement | null>>;
  items: LabCartItem[];
  selectedItemIds: Set<string>;
  subtotal: number;
  itemCount: number;
  pinMode: "unpinned" | "session" | "locked";
  pulsingItemId: string | null;
  onPinPointerDown?: () => void;
  onPinPointerUp?: () => void;
  onPinPointerLeave?: () => void;
  onPinClick?: () => void;
  onClose?: () => void;
  onToggleSelect: (id: string) => void;
  onUpdateQuantity: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onLaunchWhatsApp?: () => void;
}

function MiniCartCardRefined({
  cardRef,
  itemsScrollContainerRef,
  itemCardRefs,
  items,
  selectedItemIds,
  subtotal,
  itemCount,
  pinMode,
  pulsingItemId,
  onPinPointerDown,
  onPinPointerUp,
  onPinPointerLeave,
  onPinClick,
  onClose,
  onToggleSelect,
  onUpdateQuantity,
  onRemoveItem,
  onLaunchWhatsApp,
}: MiniCartCardRefinedProps) {
  return (
    <motion.div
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
          <ShoppingBag className="w-4 h-4 stroke-[2.2] text-neutral-900" />
          <span className="text-xs font-mono font-bold uppercase tracking-[0.16em] text-neutral-950">
            Your Bag ({itemCount})
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Dual-Action Pin Button: Click for Session Pin, 500ms Long-Press for Locked Pin */}
          <button
            type="button"
            onPointerDown={onPinPointerDown}
            onPointerUp={onPinPointerUp}
            onPointerLeave={onPinPointerLeave}
            onClick={onPinClick}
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
            onClick={onClose}
            aria-label="Close Mini-Cart"
            className="p-1 rounded-[4px] cursor-pointer transition-colors text-neutral-400 hover:text-rose-600 hover:bg-rose-50/80"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ── Fixed-Height Items Window (max-h-[240px]; Card Never Balloons; Internal Scroll) ── */}
      <div 
        ref={itemsScrollContainerRef}
        className="max-h-[240px] overflow-y-auto flex flex-col gap-2.5 pl-1.5 pr-2 py-1.5 -mr-2 sm:-mr-2.5 scroll-py-1.5 overscroll-contain [scrollbar-width:thin] [scrollbar-color:#C5BFB5_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-[#D5D0C5] [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-[#A8A29E]"
      >
        {items.length === 0 ? (
          <div className="py-8 flex flex-col items-center justify-center text-center gap-2">
            <ShoppingBag className="w-8 h-8 text-neutral-300 stroke-[1.5]" />
            <p className="font-serif text-xs uppercase tracking-widest text-neutral-500 font-bold">
              Your bag is empty
            </p>
            <p className="text-[10px] font-mono text-neutral-400">
              Add pieces from the catalogue showcase
            </p>
          </div>
        ) : (
          items.map((item) => {
            const isSelected = selectedItemIds.has(item.id);
            const isPulsing = pulsingItemId === item.id;

            return (
              <motion.div
                key={item.id}
                ref={(el) => {
                  if (itemCardRefs?.current) {
                    itemCardRefs.current[item.id] = el;
                  }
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
                    <ShoppingBag className="w-4 h-4 text-neutral-600" />
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col justify-center">
                    <h4 className="font-serif text-[13px] font-semibold text-neutral-950 leading-tight">
                      {item.name}
                    </h4>
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono mt-0.5 text-neutral-600">
                      <span className="uppercase">Size {item.size}</span>
                      <span>·</span>
                      <span className="uppercase">{item.fabric || "Heavyweight"}</span>
                      <span>·</span>
                      <span className="font-bold text-neutral-950 tabular-nums">
                        {formatCurrency(item.price)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Zone 2: Dedicated Action Controls Row (Divider Touching Card Body, Selection on LEFT, Stepper + Trash on RIGHT) */}
                <div className="px-3 py-2 border-t border-[#E5E0D8] bg-[#FAF8F5]/30 flex items-center justify-between">
                  {/* Selection Checkbox on the Left */}
                  <button
                    type="button"
                    onClick={() => onToggleSelect(item.id)}
                    aria-label={`Toggle select ${item.name}`}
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
                    {/* Quantity Stepper */}
                    <div className="flex items-center px-1.5 py-0.5 rounded-[4px] border border-[#DCD6CA] bg-[#FAF8F5]">
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(item.id, -1)}
                        aria-label={`Decrease quantity of ${item.name}`}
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
                        onClick={() => onUpdateQuantity(item.id, 1)}
                        aria-label={`Increase quantity of ${item.name}`}
                        className="p-0.5 text-neutral-600 hover:text-black cursor-pointer"
                      >
                        <Plus className="w-2.5 h-2.5" />
                      </button>
                    </div>

                    {/* Remove Item */}
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.id)}
                      aria-label={`Remove ${item.name} from bag`}
                      className="text-neutral-400 hover:text-rose-600 p-1 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })
        )}
      </div>

      {/* ── Pinned Footer: Subtotal & Shipping (Full-Bleed Divider Touching Card Body) ── */}
      <div className="-mx-4 sm:-mx-5 px-4 sm:px-5 pt-3 border-t border-[#E5E0D8] flex flex-col gap-1 shrink-0">
        <div className="flex items-center justify-between text-xs font-mono">
          <span className="font-bold uppercase tracking-[0.16em] text-neutral-600">Subtotal</span>
          <span className="font-bold text-sm tabular-nums text-neutral-950 font-black">
            {formatCurrency(subtotal)}
          </span>
        </div>
        <p className="text-[10px] sm:text-[11px] text-center italic mt-0.5 font-serif text-neutral-500">
          Complimentary express dispatch in Lagos included.
        </p>
      </div>

      {/* ── Side-by-Side Dual Checkout Actions (ZERO ARROWS) ── */}
      <div className="flex items-center gap-2 pt-1 shrink-0">
        {/* Pathway 1: WhatsApp Checkout */}
        <button
          type="button"
          onClick={onLaunchWhatsApp}
          aria-label="WhatsApp Order"
          className="flex-1 min-h-[44px] px-2.5 rounded-[6px] bg-[#0A2E1B] hover:bg-[#123E26] border border-[#1C5734] text-white flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs group active:scale-[0.98]"
        >
          <WhatsAppIcon className="w-3.5 h-3.5 shrink-0 text-[#25D366] group-hover:scale-105 transition-transform" />
          <span className="text-[10px] font-bold uppercase tracking-[0.06em] whitespace-nowrap text-white">
            WhatsApp Order
          </span>
        </button>

        {/* Pathway 2: Instant Checkout */}
        <button
          type="button"
          aria-label="Instant Checkout"
          className="flex-1 min-h-[44px] px-2.5 rounded-[6px] bg-neutral-950 hover:bg-neutral-800 text-white border border-neutral-900 font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-xs group active:scale-[0.98]"
        >
          <CreditCard className="w-3.5 h-3.5 shrink-0 stroke-[2.2] group-hover:scale-105 transition-transform text-neutral-300" />
          <span className="text-[10px] font-bold uppercase tracking-[0.06em] whitespace-nowrap text-white">
            Instant Checkout
          </span>
        </button>
      </div>
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. FLOATING LAUNCHER PILL (DOCKED BOTTOM-RIGHT UNIT)
// ─────────────────────────────────────────────────────────────────────────────

interface LauncherProps {
  itemCount: number;
  subtotal: number;
  isJiggling: boolean;
  onToggle: () => void;
}

function FloatingLauncherPill({ itemCount, subtotal, isJiggling, onToggle }: LauncherProps) {
  return (
    <div data-launcher-pill="true" className="fixed bottom-6 right-6 md:bottom-8 md:right-8 z-40 select-none">
      <motion.button
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
        onClick={onToggle}
        aria-label={`Open Mini-Cart with ${itemCount} items`}
        className="flex items-center gap-2.5 py-2.5 px-4 shadow-[0_12px_36px_rgba(0,0,0,0.1)] backdrop-blur-md cursor-pointer transition-all border rounded-full bg-[#FAF8F5] hover:bg-[#F2EFE9] text-neutral-950 border-[#E5E0D8]"
      >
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
          <span className="absolute -top-1.5 -right-2 bg-neutral-950 text-white text-[9px] font-mono font-bold min-w-[15px] h-[15px] px-0.5 flex items-center justify-center leading-none rounded-full shadow-xs">
            {itemCount}
          </span>
        </motion.div>

        <span className="text-[11px] font-mono font-bold tabular-nums text-neutral-950">
          {formatCurrency(subtotal)}
        </span>
      </motion.button>
    </div>
  );
}
