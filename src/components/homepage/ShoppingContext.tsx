"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PRODUCTS } from "@/lib/catalog/data";

export default function ShoppingContext() {
  const newArrivalsCount = PRODUCTS.filter((p) => p.collections?.includes("new-arrivals")).length || PRODUCTS.length;

  useEffect(() => {
    // Analytics stub: shopping_context_view
    console.log("Analytics: shopping_context_view", {
      new_arrivals_count: newArrivalsCount,
      homepage: true,
    });
  }, [newArrivalsCount]);

  return (
    <section 
      aria-label="Store activity status"
      className="py-6 border-b border-neutral-100 bg-white"
    >
      <div className="container mx-auto px-4 md:px-8 max-w-[1440px]">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 py-2">
          {/* Metadata Row */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-center sm:text-left justify-center sm:justify-start">
            <span className="inline-flex items-center gap-1.5 text-[10px] md:text-xs font-black tracking-[0.2em] uppercase text-neutral-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Now Trending
            </span>
            <span className="text-[12px] md:text-sm text-neutral-500 font-medium">
              {newArrivalsCount} New Arrivals
            </span>
            <span className="hidden md:inline text-[12px] text-neutral-300">|</span>
            <span className="text-[12px] md:text-sm text-neutral-400">
              Updated Today
            </span>
          </div>

          {/* View All Conversion Action */}
          <Link
            href="/shop"
            className="group flex items-center gap-1.5 text-[11px] md:text-[12px] font-bold tracking-[0.12em] uppercase text-neutral-900 hover:text-neutral-600 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-neutral-950 focus-visible:outline-offset-4 rounded-sm"
          >
            <span>View All Products</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      </div>
    </section>
  );
}
