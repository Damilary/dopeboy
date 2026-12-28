"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { HOMEPAGE_CATEGORIES } from "@/data/homepage-categories";

export default function CategoryPills() {
  return (
    <section aria-label="Shop by Category" className="py-6 sm:py-10 bg-neutral-50/50 border-b border-neutral-100">
      <div className="container mx-auto px-4 md:px-8 max-w-[1440px]">
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 md:gap-8">
          
          {/* Header */}
          <div className="shrink-0">
            <h2 className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.2em] text-neutral-500 mb-2">Shop Categories</h2>
            <p className="text-lg sm:text-xl font-serif font-medium tracking-tight text-neutral-900 leading-none">Find your next piece.</p>
          </div>

          {/* Pill Container */}
          <div className="flex flex-wrap gap-2 sm:gap-3">
            
            {HOMEPAGE_CATEGORIES.map((cat) => {
              if (cat.isBlack) {
                return (
                  <Link key={cat.label} href={cat.href} className="group flex min-h-10 items-center justify-between px-3 sm:px-4 py-2 sm:py-2.5 rounded-full border border-neutral-900 bg-neutral-900 transition-colors shadow-sm active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">
                    <span className="text-[11px] sm:text-xs font-bold uppercase tracking-widest text-white">{cat.label}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-amber-400 ml-3 group-hover:translate-x-0.5 transition-transform" />
                  </Link>
                );
              }

              if (cat.isViewAll) return null;

              return (
                <Link key={cat.label} href={cat.href} className="group flex min-h-10 items-center justify-between px-3 sm:px-4 py-2 sm:py-2.5 rounded-full border border-neutral-200 bg-white hover:bg-neutral-900 hover:border-neutral-900 transition-colors shadow-sm active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">
                  <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-widest text-neutral-800 group-hover:text-white transition-colors">{cat.label}</span>
                  <div className="w-1.5 h-1.5 rounded-full bg-neutral-300 group-hover:bg-amber-400 ml-3 transition-colors"></div>
                </Link>
              );
            })}
            
            {/* View All Pill */}
            <Link href="/shop" className="group flex min-h-10 items-center justify-between px-3 sm:px-4 py-2 sm:py-2.5 rounded-full border border-transparent hover:bg-neutral-100 transition-colors active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">
              <span className="text-[11px] sm:text-xs font-bold uppercase tracking-widest text-neutral-900 underline underline-offset-4 decoration-neutral-300 group-hover:decoration-neutral-900 transition-colors">View All</span>
            </Link>

          </div>
        </div>
      </div>
    </section>
  );
}
