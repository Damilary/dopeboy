"use client";
import Image from "next/image";

import { useEffect, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { X, Minus, Plus, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useCart } from "@/lib/cart/cartStore";
import useFocusTrap from "@/lib/hooks/useFocusTrap";
import type { PublicProduct } from "@/types/commerce";

function formatNGN(n: number) {
  return `₦${n.toLocaleString("en-NG")}`;
}

type Recommendation = Pick<PublicProduct, "id" | "slug" | "publicName" | "retailPrice" | "images">;

function isRecommendation(value: unknown): value is Recommendation {
  if (!value || typeof value !== "object") return false;
  const product = value as Record<string, unknown>;
  if (
    typeof product.id !== "string" ||
    !product.id ||
    typeof product.slug !== "string" ||
    !product.slug ||
    typeof product.publicName !== "string" ||
    !product.publicName ||
    typeof product.retailPrice !== "number" ||
    !Number.isFinite(product.retailPrice) ||
    !Array.isArray(product.images)
  ) {
    return false;
  }
  return product.images.every((image: unknown) => {
    if (!image || typeof image !== "object") return false;
    const candidate = image as Record<string, unknown>;
    return (
      typeof candidate.url === "string" &&
      candidate.url.length > 0 &&
      typeof candidate.altText === "string"
    );
  });
}

export default function CartDrawer() {
  const { items, isOpen, closeCart, removeItem, updateQuantity, subtotal, itemCount, persistence } =
    useCart();
  const reduceMotion = useReducedMotion();
  const drawerRef = useFocusTrap<HTMLDivElement>(isOpen, closeCart);
  const [recommendations, setRecommendations] = useState<{
    bagKey: string;
    products: Recommendation[];
  } | null>(null);
  const bagKey = JSON.stringify([...new Set(items.map((item) => item.productId))].sort());
  const recommended =
    isOpen && recommendations?.bagKey === bagKey ? recommendations.products : [];

  useEffect(() => {
    setRecommendations(null);
    const productIds = new Set<string>(JSON.parse(bagKey));
    if (!isOpen || productIds.size === 0) return;
    const controller = new AbortController();
    let active = true;
    void fetch("/api/products?featured=true&limit=8", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Recommendations unavailable");
        const payload: unknown = await response.json();
        if (
          !payload ||
          typeof payload !== "object" ||
          !Array.isArray((payload as { products?: unknown }).products)
        ) {
          return [];
        }
        const candidates = (payload as { products: unknown[] }).products;
        const seen = new Set<string>();
        return candidates
          .filter(isRecommendation)
          .filter((product) => {
            if (productIds.has(product.id) || seen.has(product.id)) return false;
            seen.add(product.id);
            return true;
          })
          .slice(0, 2);
      })
      .then((products) => {
        if (active) setRecommendations({ bagKey, products });
      })
      .catch(() => {
        if (active) setRecommendations({ bagKey, products: [] });
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [isOpen, bagKey]);

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            className="fixed inset-0 bg-black/50 z-40"
            initial={{ opacity: reduceMotion ? 1 : 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: reduceMotion ? 1 : 0 }}
            onClick={closeCart}
          />

          {/* Drawer */}
          <motion.div
            ref={drawerRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-drawer-title"
            className="fixed top-0 right-0 h-full w-full max-w-[420px] bg-white/90 backdrop-blur-2xl saturate-[1.8] border-l border-neutral-200/50 z-50 flex flex-col outline-none"
            initial={{ x: reduceMotion ? 0 : "100%" }}
            animate={{ x: 0 }}
            exit={{ x: reduceMotion ? 0 : "100%" }}
            transition={{
              type: "tween",
              ease: [0.16, 1, 0.3, 1] as [number, number, number, number],
              duration: reduceMotion ? 0 : 0.4,
            }}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-5 border-b border-neutral-100">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5" />
                <h2 id="cart-drawer-title" className="font-bold uppercase tracking-widest text-sm">
                  Your Bag ({itemCount})
                </h2>
              </div>
              <button
                onClick={closeCart}
                className="min-w-[48px] min-h-[48px] -mr-2.5 rounded-full flex items-center justify-center hover:bg-neutral-100 active:scale-95 transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-neutral-900"
                aria-label="Close cart"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Local beta boundary */}
            {subtotal > 0 && (
              <div className="px-6 py-3 bg-neutral-50 border-b border-neutral-100">
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Local beta: this bag and checkout are simulated. No payment or fulfilment will occur.
                </p>
              </div>
            )}

            {persistence === "unavailable" && (
              <p role="status" className="px-6 py-3 text-xs text-neutral-600 border-b border-neutral-100">
                This bag is available for this session, but changes may not be saved on this device.
              </p>
            )}

            {/* Items */}
            <div className="flex-1 overflow-y-auto">
              {items.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center px-8 py-16">
                  <ShoppingBag className="w-12 h-12 text-neutral-200 mb-4" />
                  <h3 className="font-bold uppercase tracking-wider mb-2">Your Bag is Empty</h3>
                  <p className="text-sm text-neutral-500 mb-8">
                    Discover our curated selection of premium pieces.
                  </p>
                  <button
                    onClick={closeCart}
                    className="min-h-[48px] inline-flex items-center justify-center bg-neutral-900 text-white px-8 py-3.5 text-xs font-bold uppercase tracking-widest hover:bg-neutral-700 transition-colors"
                  >
                    Continue Shopping
                  </button>
                </div>
              ) : (
                <div className="px-6 py-4 flex flex-col gap-5">
                  {items.map((item) => {
                    const img = item.product.images[0];
                    const price = item.variant.price ?? item.product.retailPrice;
                    return (
                      <div key={item.id} className="flex gap-4">
                        <Link
                          href={`/product/${item.product.slug}`}
                          onClick={closeCart}
                          className="w-20 h-24 bg-neutral-100 shrink-0 overflow-hidden"
                        >
                          {img && (
                            <Image
                              unoptimized
                              width={1000}
                              height={1000}
                              src={img.url}
                              alt={img.altText}
                              className="w-full h-full object-cover"
                            />
                          )}
                        </Link>
                        <div className="flex-1 flex flex-col justify-between min-w-0">
                          <div className="flex justify-between gap-2">
                            <div className="min-w-0">
                              <Link
                                href={`/product/${item.product.slug}`}
                                onClick={closeCart}
                                className="text-sm font-semibold leading-tight hover:underline line-clamp-2"
                              >
                                {item.product.publicName}
                              </Link>
                              <p className="text-xs text-neutral-500 mt-0.5">
                                {item.variant.options.color} / {item.variant.options.size}
                              </p>
                            </div>
                            <button
                              onClick={() => removeItem(item.id)}
                              className="text-neutral-400 hover:text-neutral-900 transition-colors shrink-0 p-2 relative after:absolute after:inset-[-8px] after:content-['']"
                              aria-label="Remove item"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                          <div className="flex items-center justify-between mt-2">
                            <div className="flex items-center border border-neutral-200">
                              <button
                                onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                className="w-8 h-8 flex items-center justify-center hover:bg-neutral-50 transition-colors"
                                aria-label="Decrease quantity"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="w-8 text-center text-sm font-medium">
                                {item.quantity}
                              </span>
                              <button
                                onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                className="w-8 h-8 flex items-center justify-center hover:bg-neutral-50 transition-colors"
                                aria-label="Increase quantity"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>
                            <span className="text-sm font-semibold">
                              {formatNGN(price * item.quantity)}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Recommended */}
              {items.length > 0 && recommended.length > 0 && (
                <div className="px-6 pb-6 pt-2">
                  <p className="text-xs font-bold uppercase tracking-widest text-neutral-400 mb-4">
                    You Might Also Like
                  </p>
                  <div className="flex gap-3">
                    {recommended.map((p) => (
                      <Link
                        key={p.id}
                        href={`/product/${p.slug}`}
                        onClick={closeCart}
                        className="flex-1 group"
                      >
                        <div className="aspect-[3/4] bg-neutral-100 overflow-hidden mb-2">
                          {p.images[0] && (
                            <Image
                              unoptimized
                              width={1000}
                              height={1000}
                              src={p.images[0].url}
                              alt={p.images[0].altText}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                            />
                          )}
                        </div>
                        <p className="text-xs font-medium line-clamp-1">{p.publicName}</p>
                        <p className="text-xs text-neutral-500">{formatNGN(p.retailPrice)}</p>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Footer with Safe Area Bottom Inset & Zero-Arrow Checkout */}
            {items.length > 0 && (
              <div className="border-t border-neutral-100 px-6 py-5 pb-[max(1.5rem,env(safe-area-inset-bottom,0px))]">
                <div className="flex justify-between text-sm text-neutral-500 mb-1">
                  <span>Subtotal</span>
                  <span>{formatNGN(subtotal)}</span>
                </div>
                <div className="flex justify-between text-xs text-neutral-400 mb-5">
                  <span>Illustrative prices and delivery scenarios</span>
                </div>
                <Link
                  href="/checkout"
                  onClick={closeCart}
                  className="w-full min-h-[48px] bg-neutral-900 text-white py-3.5 flex items-center justify-center text-sm font-bold uppercase tracking-widest hover:bg-neutral-800 active:scale-[0.98] transition-all"
                >
                  Simulated Checkout
                </Link>
                <button
                  onClick={closeCart}
                  className="w-full min-h-[48px] flex items-center justify-center text-center text-xs text-neutral-400 mt-2 hover:text-neutral-700 active:text-neutral-900 transition-colors uppercase tracking-widest"
                >
                  Continue Shopping
                </button>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
