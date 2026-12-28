"use client";

import { useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { motion } from "framer-motion";
import { HOMEPAGE_CATEGORIES } from "@/data/homepage-categories";
import { cn } from "@/lib/utils";

export default function CategoryDiscovery() {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: "left" | "right") => {
    if (scrollRef.current) {
      const scrollAmount = 280; // Approximate width of 3 circles + gaps
      scrollRef.current.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth",
      });
    }
  };

  return (
    <section 
      aria-label="Shop by Category" 
      className="pt-10 pb-4 bg-white border-b border-neutral-100 overflow-hidden"
    >
      <div className="container mx-auto px-4 md:px-8 max-w-[1440px] flex flex-col gap-6">
        
        {/* Left-Aligned Header with Right Navigation Arrows */}
        <header className="flex justify-between items-center border-b border-neutral-100 pb-5">
          <h2 className="text-base md:text-lg font-serif font-bold tracking-[0.2em] uppercase text-neutral-800 leading-none">
            Shop by Category
          </h2>

          {/* Navigation Arrows */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => scroll("left")}
              className="w-8 h-8 rounded-full border border-neutral-200 flex items-center justify-center text-neutral-500 hover:text-neutral-900 hover:border-neutral-400 transition-all cursor-pointer active:scale-90"
              aria-label="Previous categories"
            >
              <ChevronLeft className="w-4 h-4 stroke-[2]" />
            </button>
            <button
              onClick={() => scroll("right")}
              className="w-8 h-8 rounded-full border border-neutral-200 flex items-center justify-center text-neutral-500 hover:text-neutral-900 hover:border-neutral-400 transition-all cursor-pointer active:scale-90"
              aria-label="Next categories"
            >
              <ChevronRight className="w-4 h-4 stroke-[2]" />
            </button>
          </div>
        </header>

        {/* Circular Categories Swipe Rail */}
        <div 
          ref={scrollRef}
          className="flex gap-6 md:gap-8 overflow-x-auto overflow-y-hidden pt-4 pb-6 scrollbar-hide touch-pan-x snap-x snap-mandatory justify-start w-full scroll-smooth"
        >
          {HOMEPAGE_CATEGORIES.map((cat) => (
            <motion.div
              key={cat.label}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              className="snap-start shrink-0 flex flex-col items-center gap-3"
            >
              <Link href={cat.href} className="flex flex-col items-center gap-3 group select-none">
                {/* Circle Wrapper */}
                <div className={cn(
                  "relative w-20 h-20 md:w-24 md:h-24 rounded-full overflow-hidden border flex items-center justify-center transition-all duration-300",
                  cat.isBlack 
                    ? "bg-neutral-950 text-white border-neutral-950" 
                    : cat.isViewAll
                    ? "bg-white border-neutral-200 hover:border-neutral-900"
                    : "bg-neutral-50 border-neutral-200 hover:border-neutral-400"
                )}>
                  {cat.image ? (
                    <Image
                      src={cat.image}
                      alt={cat.label}
                      fill
                      sizes="(max-width: 768px) 80px, 96px"
                      className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                  ) : cat.isBlack ? (
                    // Solid dark circle styling for the emphasized category item
                    <span className="font-serif text-[12px] md:text-[14px] tracking-[0.25em] uppercase pl-1 text-white select-none">
                      {cat.label}
                    </span>
                  ) : (
                    // Circular View All Button (instead of image/badge)
                    <div className="flex items-center justify-center text-neutral-600 group-hover:text-neutral-900 group-hover:scale-110 transition-all duration-300">
                      <ArrowRight className="w-5 h-5 md:w-6 md:h-6 stroke-[1.25]" />
                    </div>
                  )}
                </div>

                {/* Circle Label */}
                <span className="text-[11px] md:text-xs font-bold uppercase tracking-wider text-neutral-800 group-hover:text-neutral-500 transition-colors">
                  {cat.label}
                </span>
              </Link>
            </motion.div>
          ))}
        </div>

      </div>
    </section>
  );
}
