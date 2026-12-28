"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { HOMEPAGE_COLLECTIONS } from "@/data/homepage-collections";

export default function EssentialsSection() {
  return (
    <section 
      aria-label="Editorial Collections" 
      className="pt-6 pb-12 md:pt-8 md:pb-16 bg-white border-b border-neutral-100 overflow-hidden"
    >
      <div className="container mx-auto px-4 md:px-8 max-w-[1440px]">
        
        {/* Visual Line Header matching reference */}
        <header className="flex items-center gap-6 mb-5 md:mb-6">
          <h2 className="text-xs md:text-sm font-black tracking-[0.3em] uppercase text-neutral-600 whitespace-nowrap">
            Collections
          </h2>
          <div className="h-[1px] bg-neutral-300/80 flex-1" />
        </header>

        {/* Mobile: Horizontal Swipe Rail / Desktop: 4-Column Grid based on existing collections */}
        <div className="flex md:grid md:grid-cols-4 gap-5 md:gap-6 overflow-x-auto overflow-y-hidden md:overflow-visible pb-4 md:pb-0 scrollbar-hide touch-pan-x snap-x snap-mandatory">
          {HOMEPAGE_COLLECTIONS.map((item) => (
            <motion.div
              key={item.title}
              whileHover={{ scale: 1.015 }}
              whileTap={{ scale: 0.985 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="w-[260px] md:w-auto shrink-0 snap-start flex flex-col gap-4"
            >
              <Link href={item.href} className="flex flex-col gap-3 group">
                {/* Image Wrap (3:4 ratio matching the portrait inspo) */}
                <div className="relative aspect-[3/4] w-full rounded-[4px] overflow-hidden bg-neutral-50">
                  <Image
                    src={item.image}
                    alt={item.alt}
                    fill
                    sizes="(max-width: 768px) 260px, 25vw"
                    className="object-cover object-center transition-transform duration-700 group-hover:scale-105"
                    loading="lazy"
                  />
                </div>
                
                {/* Label container matching rounded styling */}
                <div className="text-center py-1 pb-2">
                  <span className="text-[12px] md:text-[13px] font-bold uppercase tracking-widest text-neutral-800 transition-colors group-hover:text-neutral-500">
                    {item.title}
                  </span>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>

      </div>
    </section>
  );
}
