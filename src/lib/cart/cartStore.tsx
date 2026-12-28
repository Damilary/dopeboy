"use client";

import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import type { CartItem, Product, ProductVariant } from "@/types/commerce";

// ─── Types ────────────────────────────────────────────────────────────────────

interface CartState {
  items: CartItem[];
  isOpen: boolean;
}

type CartAction =
  | { type: "ADD_ITEM"; product: Product; variant: ProductVariant; quantity: number }
  | { type: "REMOVE_ITEM"; itemId: string }
  | { type: "UPDATE_QUANTITY"; itemId: string; quantity: number }
  | { type: "CLEAR_CART" }
  | { type: "OPEN_CART" }
  | { type: "CLOSE_CART" }
  | { type: "HYDRATE"; items: CartItem[] };

interface CartContextValue extends CartState {
  persistence: "loading" | "saved" | "unavailable";
  addItem: (product: Product, variant: ProductVariant, quantity?: number) => boolean;
  removeItem: (itemId: string) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  clearCart: () => void;
  openCart: () => void;
  closeCart: () => void;
  subtotal: number;
  total: number;
  itemCount: number;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function makeCartItemId(productId: string, variantId: string) {
  return `${productId}::${variantId}`;
}

function calcSubtotal(items: CartItem[]) {
  return items.reduce((acc, item) => {
    const price = item.variant.price ?? item.product.retailPrice;
    return acc + price * item.quantity;
  }, 0);
}

// Storage is untrusted. Build public snapshots rather than spreading stored objects.
const record = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);
const text = (value: unknown): value is string => typeof value === "string";
const id = (value: unknown): value is string =>
  text(value) && value.length > 0 && !value.includes("::");
const money = (value: unknown): value is number =>
  typeof value === "number" &&
  Number.isFinite(value) &&
  value >= 0 &&
  value <= Number.MAX_SAFE_INTEGER;
const quantity = (value: unknown): value is number =>
  Number.isSafeInteger(value) && (value as number) > 0;
const available = (value: unknown): value is ProductVariant["availability"] =>
  value === "in_stock" ||
  value === "low_stock" ||
  value === "out_of_stock" ||
  value === "preorder";
const strings = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every(text);

function cleanVariant(value: unknown): ProductVariant | null {
  if (
    !record(value) ||
    !id(value.id) ||
    !text(value.name) ||
    !text(value.sku) ||
    !available(value.availability) ||
    !record(value.options) ||
    (value.price !== undefined && !money(value.price))
  ) {
    return null;
  }
  const options = value.options;
  if ([options.size, options.color, options.style].some((v) => v !== undefined && !text(v))) {
    return null;
  }
  return {
    id: value.id,
    name: value.name,
    sku: value.sku,
    availability: value.availability,
    ...(value.price !== undefined ? { price: value.price as number } : {}),
    options: {
      ...(options.size !== undefined ? { size: options.size as string } : {}),
      ...(options.color !== undefined ? { color: options.color as string } : {}),
      ...(options.style !== undefined ? { style: options.style as string } : {}),
    },
  };
}

function cleanProduct(value: unknown): Product | null {
  if (
    !record(value) ||
    !id(value.id) ||
    !id(value.slug) ||
    !text(value.publicName) ||
    !value.publicName ||
    !text(value.publicDescription) ||
    !text(value.category) ||
    !strings(value.collections) ||
    !strings(value.tags) ||
    !money(value.retailPrice) ||
    value.currency !== "NGN" ||
    !available(value.availability) ||
    !Array.isArray(value.images) ||
    !Array.isArray(value.variants) ||
    (value.publicDetails !== undefined && !text(value.publicDetails)) ||
    (value.compareAtPrice !== undefined && !money(value.compareAtPrice)) ||
    [value.featured, value.newArrival, value.bestseller].some(
      (v) => v !== undefined && typeof v !== "boolean"
    )
  ) {
    return null;
  }
  const images: Product["images"] = [];
  for (const image of value.images) {
    if (
      !record(image) ||
      !id(image.id) ||
      !text(image.url) ||
      !image.url ||
      !text(image.altText) ||
      (image.width !== undefined && !quantity(image.width)) ||
      (image.height !== undefined && !quantity(image.height))
    ) {
      return null;
    }
    images.push({
      id: image.id,
      url: image.url,
      altText: image.altText,
      ...(image.width !== undefined ? { width: image.width as number } : {}),
      ...(image.height !== undefined ? { height: image.height as number } : {}),
    });
  }
  const variants = value.variants.map(cleanVariant);
  if (
    variants.some((v) => v === null) ||
    new Set(variants.map((v) => v?.id)).size !== variants.length
  ) {
    return null;
  }
  return {
    id: value.id,
    slug: value.slug,
    publicName: value.publicName,
    publicDescription: value.publicDescription,
    ...(value.publicDetails !== undefined ? { publicDetails: value.publicDetails as string } : {}),
    category: value.category,
    collections: [...value.collections],
    tags: [...value.tags],
    images,
    variants: variants as ProductVariant[],
    retailPrice: value.retailPrice,
    currency: "NGN",
    availability: value.availability,
    ...(value.compareAtPrice !== undefined ? { compareAtPrice: value.compareAtPrice as number } : {}),
    ...(value.featured !== undefined ? { featured: value.featured as boolean } : {}),
    ...(value.newArrival !== undefined ? { newArrival: value.newArrival as boolean } : {}),
    ...(value.bestseller !== undefined ? { bestseller: value.bestseller as boolean } : {}),
  };
}

function cleanItems(value: unknown): CartItem[] {
  if (!Array.isArray(value)) return [];
  const items: CartItem[] = [];
  const seen = new Set<string>();
  let subtotal = 0;
  let count = 0;
  for (const row of value) {
    if (!record(row) || !quantity(row.quantity)) continue;
    const product = cleanProduct(row.product);
    const variant = cleanVariant(row.variant);
    if (
      !product ||
      !variant ||
      row.productId !== product.id ||
      row.variantId !== variant.id ||
      row.id !== makeCartItemId(product.id, variant.id) ||
      seen.has(row.id as string) ||
      !product.variants.some((v) => v.id === variant.id)
    ) {
      continue;
    }
    const price = variant.price ?? product.retailPrice;
    const line = price * row.quantity;
    if (
      !Number.isFinite(line) ||
      line > Number.MAX_SAFE_INTEGER ||
      subtotal + line > Number.MAX_SAFE_INTEGER ||
      !Number.isSafeInteger(count + row.quantity)
    ) {
      continue;
    }
    subtotal += line;
    count += row.quantity;
    seen.add(row.id as string);
    items.push({
      id: row.id as string,
      productId: product.id,
      variantId: variant.id,
      quantity: row.quantity,
      product,
      variant,
    });
  }
  return items;
}

// ─── Reducer ─────────────────────────────────────────────────────────────────

function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case "ADD_ITEM": {
      if (!quantity(action.quantity)) return state;
      const id = makeCartItemId(action.product.id, action.variant.id);
      const candidate = cleanItems([
        {
          id,
          productId: action.product.id,
          variantId: action.variant.id,
          quantity: action.quantity,
          product: action.product,
          variant: action.variant,
        },
      ]);
      if (!candidate.length) return state;
      const existing = state.items.find((i) => i.id === id);
      if (existing) {
        const next = state.items.map((i) =>
          i.id === id ? { ...i, quantity: i.quantity + action.quantity } : i
        );
        if (cleanItems(next).length !== next.length) return state;
        return {
          ...state,
          items: next,
        };
      }
      const next = [...state.items, candidate[0]];
      return cleanItems(next).length === next.length ? { ...state, items: next } : state;
    }
    case "REMOVE_ITEM":
      return { ...state, items: state.items.filter((i) => i.id !== action.itemId) };
    case "UPDATE_QUANTITY":
      if (action.quantity <= 0) {
        return { ...state, items: state.items.filter((i) => i.id !== action.itemId) };
      }
      if (!quantity(action.quantity)) return state;
      {
        const next = state.items.map((i) =>
          i.id === action.itemId ? { ...i, quantity: action.quantity } : i
        );
        return cleanItems(next).length === next.length ? { ...state, items: next } : state;
      }
    case "CLEAR_CART":
      return { ...state, items: [] };
    case "OPEN_CART":
      return { ...state, isOpen: true };
    case "CLOSE_CART":
      return { ...state, isOpen: false };
    case "HYDRATE":
      return { ...state, items: action.items };
    default:
      return state;
  }
}

// ─── Context ─────────────────────────────────────────────────────────────────

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<CartState>({ items: [], isOpen: false });
  const currentState = useRef(state);
  const [hydrated, setHydrated] = useState(false);
  const [persistence, setPersistence] = useState<CartContextValue["persistence"]>("loading");
  const [readBlocked, setReadBlocked] = useState(false);

  const dispatch = React.useCallback((action: CartAction) => {
    const previous = currentState.current;
    const next = cartReducer(previous, action);
    if (next === previous) return false;
    currentState.current = next;
    setState(next);
    return true;
  }, []);

  // Hydrate from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem("dopeboy_cart");
      if (saved) {
        try {
          dispatch({ type: "HYDRATE", items: cleanItems(JSON.parse(saved)) });
        } catch {
          dispatch({ type: "HYDRATE", items: [] });
        }
      }
    } catch {
      setReadBlocked(true);
      setPersistence("unavailable");
    }
    setHydrated(true);
  }, [dispatch]);

  // Persist to localStorage
  useEffect(() => {
    if (!hydrated || readBlocked) return;
    try {
      localStorage.setItem("dopeboy_cart", JSON.stringify(cleanItems(state.items)));
      setPersistence("saved");
    } catch {
      setPersistence("unavailable");
    }
  }, [state.items, hydrated, readBlocked]);

  const subtotal = calcSubtotal(state.items);
  const total = subtotal; // delivery calculated at checkout
  const itemCount = state.items.reduce((acc, i) => acc + i.quantity, 0);

  const value: CartContextValue = {
    ...state,
    persistence,
    subtotal,
    total,
    itemCount,
    addItem: (product, variant, quantity = 1) =>
      hydrated && dispatch({ type: "ADD_ITEM", product, variant, quantity }),
    removeItem: (itemId) => dispatch({ type: "REMOVE_ITEM", itemId }),
    updateQuantity: (itemId, quantity) =>
      dispatch({ type: "UPDATE_QUANTITY", itemId, quantity }),
    clearCart: () => dispatch({ type: "CLEAR_CART" }),
    openCart: () => dispatch({ type: "OPEN_CART" }),
    closeCart: () => dispatch({ type: "CLOSE_CART" }),
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}

export function useOptionalCart(): CartContextValue | null {
  return useContext(CartContext);
}
