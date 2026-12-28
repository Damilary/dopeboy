"use client";

import { useEffect, useState } from "react";
import { Search, X } from "lucide-react";
import Link from "next/link";
import type { Product } from "@/types/commerce";
import ProductCard from "@/components/product/ProductCard";

type SearchState =
  | { term: string; status: "loading" | "error" }
  | { term: string; status: "success"; products: Product[]; total: number };

function parseResponse(value: unknown): { products: Product[]; total: number } {
  if (!value || typeof value !== "object") throw new Error("Invalid response");
  const data = value as Record<string, unknown>;
  if (!Array.isArray(data.products) || !Number.isSafeInteger(data.total) ||
      (data.total as number) < data.products.length || data.products.length > 12 ||
      (data.total !== 0 && data.products.length === 0)) {
    throw new Error("Invalid response");
  }
  for (const item of data.products) {
    if (!item || typeof item !== "object" || typeof item.id !== "string" ||
        typeof item.slug !== "string" || typeof item.publicName !== "string" ||
        typeof item.category !== "string" || typeof item.retailPrice !== "number" ||
        !Number.isFinite(item.retailPrice) || !Array.isArray(item.images) ||
        !item.images.every((image: unknown) => image && typeof image === "object" &&
          typeof (image as Record<string, unknown>).url === "string" &&
          typeof (image as Record<string, unknown>).altText === "string")) {
      throw new Error("Invalid response");
    }
  }
  return { products: data.products as Product[], total: data.total as number };
}

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const [retry, setRetry] = useState(0);
  const [state, setState] = useState<SearchState | null>(null);
  const term = query.trim();

  useEffect(() => {
    if (!term) return;
    const controller = new AbortController();
    let current = true;
    setState({ term, status: "loading" });
    const params = new URLSearchParams({ q: term, limit: "12", searchMode: "literal" });
    fetch(`/api/products?${params.toString()}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Request failed");
        return response.json();
      })
      .then(parseResponse)
      .then((data) => {
        if (current) setState({ term, status: "success", ...data });
      })
      .catch(() => {
        if (current && !controller.signal.aborted) setState({ term, status: "error" });
      });
    return () => { current = false; controller.abort(); };
  }, [term, retry]);

  const visible = term && state?.term === term ? state : null;
  const results = visible?.status === "success" ? visible.products : [];

  return (
    <div className="min-h-screen pt-32 md:pt-36 px-4 md:px-8 max-w-[1440px] mx-auto">
      <div className="max-w-3xl mx-auto pt-10 pb-16">
        <header className="mx-auto mb-10 max-w-2xl text-center">
          <h1 className="font-serif text-4xl font-medium uppercase leading-none tracking-[0.14em] text-neutral-900 md:text-6xl">Search Dopeboy</h1>
          <p className="mt-4 text-xs leading-relaxed text-neutral-500 md:text-sm">Find a product, category, collection, or style from the concept catalogue.</p>
        </header>
        {/* Search input */}
        <div className="relative flex items-center border-b-2 border-neutral-900 mb-10">
          <Search className="w-5 h-5 text-neutral-400 mr-3 shrink-0" />
          <input
            aria-label="Search products"
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products, categories, tags…"
            className="flex-1 py-4 text-xl md:text-2xl font-serif outline-none bg-transparent placeholder:text-neutral-300"
          />
          {query && (
            <button onClick={() => setQuery("")} className="ml-3 flex h-11 w-11 items-center justify-center text-neutral-400 transition-colors hover:text-neutral-900" aria-label="Clear search">
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Popular searches (when empty) */}
        {!term && (
          <div className="text-center mt-12">
            <p className="text-[10px] text-neutral-400 uppercase tracking-[0.2em] mb-6 font-bold">Popular Searches</p>
            <div className="flex flex-wrap justify-center gap-2">
              {["Oversized Tee", "Denim", "Bomber", "Trousers", "Accessories", "New Arrivals"].map((term) => (
                <button
                  key={term}
                  onClick={() => setQuery(term)}
                  className="px-4 py-2 bg-neutral-50 text-[11px] font-bold uppercase tracking-widest text-neutral-600 hover:bg-neutral-900 hover:text-white transition-colors rounded-sm"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Results area */}
      <div className="pb-20">
        {term && (!visible || visible.status === "loading") && (
          <p role="status" className="text-center py-24 text-neutral-500">Searching products…</p>
        )}
        {visible?.status === "error" && (
          <div role="alert" className="text-center py-24">
            <p className="text-neutral-500 mb-6">Search is unavailable. Please try again.</p>
            <button type="button" onClick={() => setRetry((value) => value + 1)} className="border border-neutral-900 px-6 py-3 text-[11px] font-bold uppercase tracking-widest">Retry search</button>
          </div>
        )}
        {/* Empty state */}
        {visible?.status === "success" && results.length === 0 && (
          <div className="text-center py-24">
            <p className="text-2xl font-bold uppercase tracking-[0.2em] text-neutral-900 mb-3">No results found</p>
            <p className="text-neutral-500 text-sm mb-8">
              No products matched &ldquo;{query}&rdquo;
            </p>
            <Link href="/shop" className="inline-flex items-center justify-center border border-neutral-900 px-6 py-3 text-[11px] font-bold uppercase tracking-widest hover:bg-neutral-900 hover:text-white transition-colors">
              Browse All Products
            </Link>
          </div>
        )}

        {/* Results grid */}
        {results.length > 0 && (
          <div>
            <p className="text-[10px] text-neutral-400 font-bold uppercase tracking-[0.2em] mb-8">
              {visible?.status === "success" && <>{visible.total} result{visible.total !== 1 ? "s" : ""} for &ldquo;{term}&rdquo;{visible.total > results.length && ` — showing first ${results.length}`}</>}
            </p>
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-6">
              {results.map((product) => (
                 <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
