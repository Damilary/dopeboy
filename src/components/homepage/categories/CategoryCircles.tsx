"use client";

import Link from "next/link";
import Image from "next/image";
import { HOMEPAGE_CATEGORIES } from "@/data/homepage-categories";

export default function CategoryCircles() {
  return (
    <section aria-label="Shop by Category" className="py-6 sm:py-8 md:py-10 bg-white border-b border-neutral-100">
      <div className="container mx-auto px-4 md:px-8 max-w-[1440px]">
        
        {/* Header */}
        <div className="flex items-center justify-between mb-4 sm:mb-6 md:mb-8">
          <div className="flex items-center gap-2 sm:gap-3">
            <h2 className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.2em] sm:tracking-[0.25em] text-neutral-900">Categories</h2>
            <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-neutral-300" />
            <span className="text-[11px] text-neutral-400 font-normal">Scroll to explore</span>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/shop" className="min-h-6 text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-neutral-500 hover:text-neutral-900 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4">View All</Link>
          </div>
        </div>

        {/* Refined Circle Track */}
        <div className="-mx-4 px-4 md:mx-0 md:px-0">
          <div className="flex items-start gap-4 sm:gap-6 md:gap-7 overflow-x-auto pb-3 pt-1 scrollbar-hide snap-x scroll-smooth touch-pan-x">
            
            {HOMEPAGE_CATEGORIES.map((cat) => {
              if (cat.isBlack) {
                return (
                  <Link key={cat.label} href={cat.href} className="snap-start group flex flex-col items-center gap-2 shrink-0 active:scale-95 transition-transform focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4">
                    <div className="relative p-0.5 sm:p-1 rounded-full border border-neutral-900 ring-2 ring-neutral-900/10">
                      <div className="w-[72px] h-[72px] sm:w-20 sm:h-20 md:w-22 md:h-22 rounded-full bg-neutral-900 text-white flex flex-col items-center justify-center p-1.5 text-center group-hover:bg-black transition-colors">
                        <span className="text-[8px] uppercase tracking-widest text-amber-400 font-mono">Special</span>
                        <span className="text-[9px] sm:text-[10px] uppercase font-bold tracking-wider leading-tight">Concept Picks</span>
                      </div>
                    </div>
                    <span className="text-[11px] md:text-xs font-bold tracking-wide text-neutral-900 text-center">Curated</span>
                  </Link>
                );
              }

              if (cat.isViewAll) return null;

              return (
                <Link key={cat.label} href={cat.href} className="snap-start group flex flex-col items-center gap-2 shrink-0 active:scale-95 transition-transform focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4">
                  <div className="relative p-0.5 sm:p-1 rounded-full border border-neutral-200 group-hover:border-neutral-900 transition-colors duration-300 shadow-sm">
                    <div className="w-[72px] h-[72px] sm:w-20 sm:h-20 md:w-[88px] md:h-[88px] rounded-full overflow-hidden bg-neutral-100">
                      {cat.image && (
                        <Image src={cat.image} alt={cat.label} fill sizes="(max-width: 640px) 72px, (max-width: 768px) 80px, 88px" className="object-cover group-hover:scale-110 transition-transform duration-500" />
                      )}
                    </div>
                  </div>
                  <span className="text-[11px] md:text-xs font-medium tracking-wide text-neutral-800 group-hover:text-black transition-colors text-center">{cat.label}</span>
                </Link>
              );
            })}

          </div>
        </div>

      </div>
    </section>
  );
}
