"use client";

import Link from "next/link";
import Image from "next/image";
import { HOMEPAGE_COLLECTIONS } from "@/data/homepage-collections";

export default function CollectionsMinimal() {
  return (
    <section aria-label="Collections" className="py-12 md:py-24 bg-white border-b border-neutral-100">
      <div className="container mx-auto px-4 md:px-8 max-w-[1440px]">
        
        {/* Header */}
        <div className="text-center max-w-2xl mx-auto mb-10 md:mb-16">
          <h2 className="text-[10px] md:text-xs font-bold uppercase tracking-[0.2em] text-neutral-500 mb-3 md:mb-4">Curated Edits</h2>
          <p className="text-2xl md:text-4xl font-serif font-medium tracking-tight text-neutral-900 leading-tight">Seasonal collections and styling concepts.</p>
        </div>

        {/* Studio Frame Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-10 md:gap-x-8 md:gap-y-12">
          
          {HOMEPAGE_COLLECTIONS.map((item, idx) => (
            <Link key={item.title} href={item.href} className="group flex flex-col gap-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4">
              <div className="relative w-full aspect-[3/4] bg-neutral-100 overflow-hidden active:scale-[0.98] transition-transform">
                <Image src={item.image} alt={item.alt} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw" className="object-cover object-center group-hover:scale-105 transition-transform duration-700 ease-out" />
              </div>
              <div>
                {idx === 0 && <p className="text-[10px] uppercase font-bold tracking-widest text-amber-500 mb-1.5">Featured Edit</p>}
                <h3 className="text-sm md:text-base font-bold uppercase tracking-wider text-neutral-900 mb-2 group-hover:text-amber-600 transition-colors">{item.title}</h3>
                <p className="text-[12px] md:text-[13px] text-neutral-500 leading-relaxed mb-3">{item.description}</p>
                <span className="text-[11px] font-semibold uppercase tracking-widest text-neutral-900 border-b border-neutral-900 pb-0.5 group-hover:border-amber-600 transition-colors">
                  {item.ctaLabel}
                </span>
              </div>
            </Link>
          ))}

        </div>
      </div>
    </section>
  );
}
