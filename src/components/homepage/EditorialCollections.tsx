"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { HOMEPAGE_COLLECTIONS } from "@/data/homepage-collections";

export default function EditorialCollections() {
  const handleCollectionClick = (name: string) => {
    // Analytics stub: collection_card_click
    console.log("Analytics: collection_card_click", {
      collection_name: name,
      homepage: true,
    });
  };

  return (
    <section 
      aria-label="Editorial collections"
      className="py-16 md:py-24 bg-white border-b border-neutral-100"
    >
      <div className="container mx-auto px-4 md:px-8 max-w-[1440px]">
        {/* Section Header */}
        <header className="mb-10 md:mb-12">
          <p className="text-[10px] md:text-xs font-black tracking-[0.25em] uppercase text-neutral-400 mb-3">
            Merchandising Edits
          </p>
          <h2 className="text-2xl md:text-4xl font-bold tracking-tighter uppercase leading-none">
            Curated Collections
          </h2>
        </header>

        {/* 2-Column Desktop Grid / 1-Column Mobile Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
          {HOMEPAGE_COLLECTIONS.map((col) => (
            <div 
              key={col.title}
              className="relative w-full aspect-[16/10] overflow-hidden group bg-neutral-100"
            >
              {/* Landscape Background Image */}
              <div className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-[1.03]">
                <Image
                  src={col.image}
                  alt={col.alt}
                  fill
                  loading="lazy"
                  className="object-cover object-center"
                  sizes="(max-width: 768px) 100vw, 50vw"
                />
              </div>

              {/* Editorial Gradient Overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/5 transition-colors duration-300 group-hover:from-black/90 group-hover:via-black/40" />

              {/* Card Content Lockup */}
              <div className="absolute inset-0 p-6 md:p-8 flex flex-col justify-end text-white">
                <div className="flex flex-col md:flex-row items-end justify-between gap-4 w-full">
                  {/* Left Lockup: Title & Description */}
                  <div className="flex flex-col items-start text-left max-w-[340px]">
                    <h3 className="text-xl md:text-2xl font-bold tracking-tight uppercase leading-tight mb-2">
                      {col.title}
                    </h3>
                    <p className="text-[12px] md:text-xs text-white/70 leading-relaxed font-normal">
                      {col.description}
                    </p>
                  </div>

                  {/* Right Lockup: CTA Button */}
                  <Link
                    href={col.href}
                    onClick={() => handleCollectionClick(col.title)}
                    className="shrink-0 flex items-center justify-center min-h-[44px] px-6 bg-white text-black text-[11px] font-bold tracking-[0.1em] uppercase hover:bg-neutral-100 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-white focus-visible:outline-offset-4 rounded-sm cursor-pointer active:scale-[0.98]"
                  >
                    <span>{col.ctaLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
