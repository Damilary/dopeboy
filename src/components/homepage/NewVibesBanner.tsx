"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";

export default function NewVibesBanner() {
  return (
    <section 
      aria-label="New Season Campaign" 
      className="w-full flex flex-col md:flex-row min-h-[100dvh] md:h-screen overflow-hidden bg-white border-b border-neutral-100"
    >
      {/* Left Column: Text and conversion button (Balanced mobile split) */}
      <div className="flex-1 bg-[#F0EDE9] p-6 sm:p-10 md:p-16 lg:p-24 flex flex-col justify-center items-start gap-3 sm:gap-4 md:gap-6 min-h-[48dvh] md:h-full">
        <span className="text-[10px] md:text-xs font-bold uppercase tracking-[0.25em] text-neutral-500 leading-none">
          New Season
        </span>
        
        {/* Luxury Serif font heading matching the reference typography */}
        <h3 className="text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-serif font-light tracking-wide uppercase text-neutral-900 leading-none my-1 select-none">
          New Vibes
        </h3>
        
        <p className="text-xs md:text-sm text-neutral-600 font-medium tracking-wide leading-relaxed max-w-sm">
          Discover everything new and now.
        </p>
        
        {/* Clean, minimalist flat rectangular action button matching reference */}
        <motion.div
          whileHover={{ scale: 1.025 }}
          whileTap={{ scale: 0.975 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="mt-2 w-full sm:w-auto"
        >
          <Link
            href="/collection/new-arrivals"
            className="inline-flex items-center justify-center min-h-[48px] px-8 bg-neutral-950 hover:bg-neutral-800 text-white text-[11px] font-black uppercase tracking-[0.2em] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-neutral-950 focus-visible:outline-offset-4 cursor-pointer w-full sm:w-auto text-center"
          >
            Explore Collection
          </Link>
        </motion.div>
      </div>

      {/* Right Column: Visual Portrait Image with Brand Protection */}
      <div 
        className="relative w-full h-[52dvh] md:h-full md:w-[50%] shrink-0 overflow-hidden bg-neutral-100 select-none"
        onContextMenu={(e) => e.preventDefault()}
      >
        <Image
          src="https://images.unsplash.com/photo-1503919545889-aef636e10ad4?w=1200&auto=format&fit=crop&q=80"
          alt="Male model looking profile-right in dark jacket on light grey studio background"
          fill
          priority
          draggable={false}
          sizes="(max-width: 768px) 100vw, 50vw"
          className="object-cover object-center transition-transform duration-700 hover:scale-105 pointer-events-none select-none"
        />
      </div>
    </section>
  );
}
