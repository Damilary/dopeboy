"use client";

import Link from "next/link";
import Image from "next/image";
import { HOMEPAGE_COLLECTIONS } from "@/data/homepage-collections";

export default function CollectionsEditorial() {
  const [featured, ...secondaries] = HOMEPAGE_COLLECTIONS;

  return (
    <section aria-label="Collections" className="py-12 md:py-20 bg-white border-b border-neutral-100">
      <div className="container mx-auto px-4 md:px-8 max-w-[1440px] flex flex-col gap-6 md:gap-10">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="text-xl md:text-3xl font-serif font-medium tracking-tight text-neutral-900 leading-none">Collections.</h2>
            <p className="text-sm md:text-base text-neutral-500 mt-2">The latest edits and seasonal concepts.</p>
          </div>
          <Link href="/shop" className="min-h-6 text-[11px] md:text-xs font-bold uppercase tracking-widest text-neutral-900 border-b border-neutral-900 pb-0.5 hover:text-neutral-500 hover:border-neutral-500 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4">
            Explore All
          </Link>
        </div>

        {/* Editorial Layout */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
          
          {/* Large Featured Card */}
          {featured && (
            <Link href={featured.href} className="group relative w-full aspect-[4/5] md:aspect-auto md:h-[600px] bg-neutral-100 overflow-hidden active:scale-[0.99] transition-transform focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4">
              <Image src={featured.image} alt={featured.alt} fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-85 group-hover:opacity-95 transition-opacity"></div>
              
              <div className="absolute inset-0 p-6 md:p-10 flex flex-col justify-end">
                <p className="text-[10px] md:text-[11px] font-mono text-amber-400 uppercase tracking-[0.2em] mb-2">Featured Edit</p>
                <h3 className="text-2xl md:text-4xl font-serif font-medium text-white mb-3 md:mb-4">{featured.title}</h3>
                <p className="text-[13px] md:text-[15px] text-neutral-300 leading-relaxed mb-6 md:mb-8 max-w-sm">{featured.description}</p>
                
                <div>
                  <span className="inline-flex items-center gap-2 border border-white/40 text-white px-5 py-3 text-[11px] md:text-xs font-bold uppercase tracking-widest hover:bg-white hover:text-black transition-colors">
                    {featured.ctaLabel}
                  </span>
                </div>
              </div>
            </Link>
          )}

          {/* Secondary Cards Grid */}
          <div className="grid grid-cols-2 gap-4 md:gap-6">
            {secondaries.slice(0, 2).map((item) => (
              <Link key={item.title} href={item.href} className="group relative w-full aspect-[3/4] md:h-full bg-neutral-100 overflow-hidden active:scale-[0.98] transition-transform focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4">
                <Image src={item.image} alt={item.alt} fill sizes="(max-width: 768px) 50vw, 25vw" className="object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-85 group-hover:opacity-95 transition-opacity"></div>
                
                <div className="absolute inset-0 p-4 md:p-6 flex flex-col justify-end">
                  <h3 className="text-lg md:text-xl font-serif font-medium text-white mb-1.5 md:mb-2">{item.title}</h3>
                  <span className="text-[10px] md:text-[11px] font-bold uppercase tracking-widest text-neutral-400 group-hover:text-amber-400 transition-colors">
                    {item.ctaLabel}
                  </span>
                </div>
              </Link>
            ))}
          </div>

        </div>
      </div>
    </section>
  );
}
