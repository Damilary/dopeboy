"use client";

import { useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { HOMEPAGE_CATEGORIES } from "@/data/homepage-categories";

export default function CategoryCards() {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollTrack = (direction: "left" | "right") => {
    if (scrollRef.current) {
      const scrollAmount = 300;
      scrollRef.current.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth",
      });
    }
  };

  return (
    <section aria-label="Shop by Category" className="py-6 sm:py-10 md:py-12 border-b border-neutral-100 bg-white">
      <div className="container mx-auto px-4 md:px-8 max-w-[1440px] flex flex-col gap-4 md:gap-8">
        
        {/* Header */}
        <div className="flex justify-between items-end">
          <div>
            <span className="text-[10px] sm:text-[11px] uppercase tracking-[0.25em] text-neutral-400 font-semibold block mb-0.5 sm:mb-1">Collections</span>
            <h2 className="text-lg sm:text-xl md:text-2xl font-serif font-medium tracking-tight text-neutral-900">Shop by Category</h2>
          </div>
          
          <div className="flex items-center gap-3">
            {/* Navigation arrows for desktop */}
            <div className="hidden sm:flex items-center gap-1.5">
              <button onClick={() => scrollTrack("left")} className="w-8 h-8 rounded-full border border-neutral-200 flex items-center justify-center text-neutral-600 hover:bg-neutral-900 hover:text-white transition-all cursor-pointer active:scale-95" aria-label="Previous">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button onClick={() => scrollTrack("right")} className="w-8 h-8 rounded-full border border-neutral-200 flex items-center justify-center text-neutral-600 hover:bg-neutral-900 hover:text-white transition-all cursor-pointer active:scale-95" aria-label="Next">
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <Link href="/shop" className="flex items-center gap-1.5 text-[11px] sm:text-xs uppercase font-semibold tracking-widest text-neutral-900 hover:opacity-60 transition-opacity">
              Explore All 
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Horizontal Card Track */}
        <div className="-mx-4 px-4 md:mx-0 md:px-0">
          <div ref={scrollRef} className="flex gap-3 sm:gap-4 md:gap-5 overflow-x-auto pb-4 pt-1 scrollbar-hide snap-x snap-mandatory scroll-smooth touch-pan-x">
            
            {HOMEPAGE_CATEGORIES.map((cat, idx) => {
              // Format index as 01, 02...
              const numStr = String(idx + 1).padStart(2, "0");

              if (cat.isBlack) {
                return (
                  <Link key={cat.label} href={cat.href} className="snap-start shrink-0 group relative w-[148px] sm:w-48 md:w-56 aspect-[3/4] rounded-md overflow-hidden bg-neutral-950 p-4 sm:p-5 flex flex-col justify-between border border-neutral-800 shadow-md active:scale-[0.98] transition-transform">
                    <div className="flex justify-between items-start">
                      <span className="text-[8px] sm:text-[9px] font-mono uppercase tracking-widest text-amber-400 border border-amber-400/30 px-1.5 py-0.5 rounded bg-amber-400/10">Curated</span>
                      <ArrowRight className="w-4 h-4 text-neutral-500 group-hover:text-white transition-colors" />
                    </div>
                    <div>
                      <h3 className="text-sm sm:text-base font-serif font-medium text-white mb-0.5 sm:mb-1 group-hover:text-amber-200 transition-colors">{cat.label}</h3>
                      <p className="text-[10px] sm:text-[11px] text-neutral-400 leading-snug">Exclusive seasonal edits &amp; limited drops.</p>
                    </div>
                  </Link>
                );
              }

              if (cat.isViewAll) return null; // We already have a view all link in the header

              return (
                <Link key={cat.label} href={cat.href} className="snap-start shrink-0 group relative w-[148px] sm:w-48 md:w-56 aspect-[3/4] rounded-md overflow-hidden bg-neutral-100 border border-neutral-200/60 shadow-sm active:scale-[0.98] transition-transform">
                  {cat.image && (
                    <Image src={cat.image} alt={cat.label} fill sizes="(max-width: 640px) 148px, (max-width: 768px) 192px, 224px" className="object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-85 group-hover:opacity-95 transition-opacity"></div>
                  <div className="absolute bottom-0 left-0 p-3 sm:p-4 text-white">
                    <p className="text-[9px] sm:text-[10px] font-mono text-neutral-300 mb-0.5 tracking-widest">{numStr}</p>
                    <h3 className="text-xs sm:text-sm font-semibold tracking-wider uppercase">{cat.label}</h3>
                  </div>
                </Link>
              );
            })}

          </div>
        </div>

      </div>
    </section>
  );
}
