"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { HOMEPAGE_COLLECTIONS } from "@/data/homepage-collections";

export default function CollectionsBento() {
  const [largeWide, tall, square1, square2] = HOMEPAGE_COLLECTIONS;

  return (
    <section aria-label="Collections" className="py-10 md:py-16 bg-neutral-50/50 border-b border-neutral-100">
      <div className="container mx-auto px-4 md:px-8 max-w-[1440px] flex flex-col gap-6 md:gap-10">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="text-[10px] md:text-xs font-bold uppercase tracking-[0.2em] text-neutral-500 mb-1">Featured Edits</h2>
            <p className="text-xl md:text-2xl font-serif font-medium tracking-tight text-neutral-900 leading-none">Curated Collections.</p>
          </div>
          <Link href="/shop" className="text-[11px] md:text-xs font-bold uppercase tracking-widest text-neutral-900 hover:text-neutral-500 transition-colors">
            View All Edits
          </Link>
        </div>

        {/* Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6">
          
          {/* Card 1: Large Wide (8 cols) */}
          {largeWide && (
            <Link href={largeWide.href} className="group relative md:col-span-8 aspect-square md:aspect-[16/10] overflow-hidden rounded-xl bg-neutral-100 border border-neutral-200/50 shadow-sm active:scale-[0.99] transition-transform">
              <Image src={largeWide.image} alt={largeWide.alt} fill sizes="(max-width: 768px) 100vw, 66vw" className="object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent opacity-70 group-hover:opacity-90 transition-opacity"></div>
              
              <div className="absolute inset-0 p-5 md:p-8 flex flex-col justify-end">
                <div className="flex justify-between items-end">
                  <div className="max-w-md">
                    <h3 className="text-xl md:text-3xl font-serif font-medium text-white mb-2 md:mb-3">{largeWide.title}</h3>
                    <p className="text-[13px] md:text-[15px] text-neutral-300 leading-relaxed mb-4 md:mb-6">{largeWide.description}</p>
                    <span className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 backdrop-blur-md text-white px-4 md:px-5 py-2.5 md:py-3 rounded-full text-[11px] md:text-xs font-bold uppercase tracking-widest transition-colors border border-white/20">
                      {largeWide.ctaLabel}
                    </span>
                  </div>
                  <div className="w-10 h-10 md:w-12 md:h-12 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-4 group-hover:translate-y-0 shrink-0">
                    <ArrowUpRight className="w-5 h-5 md:w-6 md:h-6" />
                  </div>
                </div>
              </div>
            </Link>
          )}

          {/* Card 2: Tall (4 cols) */}
          {tall && (
            <Link href={tall.href} className="group relative md:col-span-4 aspect-square md:aspect-auto md:h-full overflow-hidden rounded-xl bg-neutral-100 border border-neutral-200/50 shadow-sm active:scale-[0.99] transition-transform">
              <Image src={tall.image} alt={tall.alt} fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent opacity-70 group-hover:opacity-90 transition-opacity"></div>
              
              <div className="absolute inset-0 p-5 md:p-6 flex flex-col justify-end">
                <h3 className="text-lg md:text-xl font-serif font-medium text-white mb-2">{tall.title}</h3>
                <p className="text-[12px] md:text-[13px] text-neutral-300 leading-snug mb-4">{tall.description}</p>
                <span className="text-[11px] font-bold uppercase tracking-widest text-amber-400 group-hover:text-amber-300 transition-colors">
                  {tall.ctaLabel}
                </span>
              </div>
            </Link>
          )}

          {/* Card 3: Square (6 cols) */}
          {square1 && (
            <Link href={square1.href} className="group relative md:col-span-6 aspect-square md:aspect-[4/3] overflow-hidden rounded-xl bg-neutral-100 border border-neutral-200/50 shadow-sm active:scale-[0.99] transition-transform">
              <Image src={square1.image} alt={square1.alt} fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out" />
              <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors"></div>
              
              <div className="absolute inset-x-4 bottom-4 md:inset-x-6 md:bottom-6 bg-white/95 backdrop-blur-md p-4 md:p-5 rounded-lg shadow-lg flex justify-between items-center transform translate-y-2 opacity-90 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
                <div>
                  <h3 className="text-[13px] md:text-[15px] font-bold uppercase tracking-wider text-neutral-900 mb-0.5">{square1.title}</h3>
                  <p className="text-[11px] md:text-xs text-neutral-500">{square1.ctaLabel}</p>
                </div>
                <div className="w-8 h-8 rounded-full bg-neutral-100 flex items-center justify-center text-neutral-900 group-hover:bg-neutral-900 group-hover:text-white transition-colors shrink-0">
                  <ArrowUpRight className="w-4 h-4" />
                </div>
              </div>
            </Link>
          )}

          {/* Card 4: Square (6 cols) */}
          {square2 && (
            <Link href={square2.href} className="group relative md:col-span-6 aspect-square md:aspect-[4/3] overflow-hidden rounded-xl bg-neutral-100 border border-neutral-200/50 shadow-sm active:scale-[0.99] transition-transform">
              <Image src={square2.image} alt={square2.alt} fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out" />
              <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors"></div>
              
              <div className="absolute inset-x-4 bottom-4 md:inset-x-6 md:bottom-6 bg-neutral-900/95 backdrop-blur-md p-4 md:p-5 rounded-lg shadow-lg flex justify-between items-center transform translate-y-2 opacity-90 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
                <div>
                  <h3 className="text-[13px] md:text-[15px] font-bold uppercase tracking-wider text-white mb-0.5">{square2.title}</h3>
                  <p className="text-[11px] md:text-xs text-neutral-400">{square2.ctaLabel}</p>
                </div>
                <div className="w-8 h-8 rounded-full bg-neutral-800 flex items-center justify-center text-white group-hover:bg-white group-hover:text-neutral-900 transition-colors shrink-0">
                  <ArrowUpRight className="w-4 h-4" />
                </div>
              </div>
            </Link>
          )}

        </div>
      </div>
    </section>
  );
}
