"use client";
import Image from "next/image";

import { useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";

interface ProductGalleryProps {
  images: { id: string; url: string; altText: string }[];
}

export default function ProductGallery({ images }: ProductGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const touchStartX = useRef<number | null>(null);

  if (!images || images.length === 0) {
    return <div className="aspect-[3/4] bg-neutral-100 w-full" />;
  }

  const goTo = (i: number) => setActiveIndex(Math.max(0, Math.min(images.length - 1, i)));
  const prev = () => goTo(activeIndex - 1);
  const next = () => goTo(activeIndex + 1);

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const delta = e.changedTouches[0].clientX - touchStartX.current;
    if (delta < -50) next();
    else if (delta > 50) prev();
    touchStartX.current = null;
  };

  return (
    <>
      <div className="flex flex-col md:flex-row gap-3 md:gap-4">
        {/* Desktop Thumbnails (left rail) */}
        <div className="hidden md:flex flex-col gap-2.5 w-[72px] shrink-0 items-center">
          <div className="flex flex-col gap-2.5 w-full">
            {images.map((img, i) => (
              <button
                key={img.id}
                onClick={() => setActiveIndex(i)}
                className={cn(
                  "relative aspect-[3/4] overflow-hidden border transition-all duration-200 rounded-[8px]",
                  activeIndex === i
                    ? "border-neutral-900 opacity-100"
                    : "border-neutral-200 opacity-60 hover:opacity-100 hover:border-neutral-300"
                )}
                aria-label={`View image ${i + 1}`}
              >
                <Image unoptimized width={1000} height={1000} src={img.url} alt={img.altText} className="object-cover w-full h-full" />
              </button>
            ))}
          </div>
          
          {/* Vertical scroll chevron downward indicator */}
          {images.length > 4 && (
            <button
              onClick={() => goTo((activeIndex + 1) % images.length)}
              className="w-8 h-8 rounded-full border border-neutral-200 flex items-center justify-center hover:bg-neutral-50 text-neutral-600 cursor-pointer mt-1.5 transition-colors"
              aria-label="Scroll thumbnails down"
            >
              <svg className="w-3.5 h-3.5 stroke-[2]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
              </svg>
            </button>
          )}
        </div>

        {/* Main image */}
        <div
          className="flex-1 relative aspect-[3/4] overflow-hidden bg-neutral-100 cursor-zoom-in rounded-[16px] group"
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
          onClick={() => setLightboxOpen(true)}
        >
          <AnimatePresence mode="wait">
            <motion.img
              key={images[activeIndex].url}
              src={images[activeIndex].url}
              alt={images[activeIndex].altText}
              className="absolute inset-0 w-full h-full object-cover"
              initial={{ opacity: 0, scale: 1.03 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            />
          </AnimatePresence>

          {/* Zoom button (polished bottom-right overlay white bubble) */}
          <div className="absolute bottom-4 right-4 bg-white text-neutral-800 w-9 h-9 rounded-full shadow-[0_4px_16px_rgba(0,0,0,0.06)] border border-neutral-100 flex items-center justify-center hover:scale-105 transition-transform pointer-events-none">
            <svg className="w-4 h-4 stroke-[1.75]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.637 10.637zM10.5 7.5v6m3-3h-6" />
            </svg>
          </div>

          {/* Arrow navigation */}
          {images.length > 1 && (
            <>
              <button
                onClick={(e) => { e.stopPropagation(); prev(); }}
                disabled={activeIndex === 0}
                className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/80 backdrop-blur-sm flex items-center justify-center hover:bg-white transition-colors disabled:opacity-30"
                aria-label="Previous image"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); next(); }}
                disabled={activeIndex === images.length - 1}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/80 backdrop-blur-sm flex items-center justify-center hover:bg-white transition-colors disabled:opacity-30"
                aria-label="Next image"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}

          {/* Dot indicators (mobile) */}
          {images.length > 1 && (
            <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-1.5 md:hidden">
              {images.map((_, i) => (
                <button
                  key={i}
                  onClick={(e) => { e.stopPropagation(); setActiveIndex(i); }}
                  className={cn(
                    "h-1.5 rounded-full transition-all duration-300",
                    activeIndex === i ? "bg-white w-5" : "bg-white/50 w-1.5"
                  )}
                  aria-label={`View image ${i + 1}`}
                />
              ))}
            </div>
          )}

          {/* Image counter */}
          <div className="absolute bottom-4 right-4 bg-black/40 text-white text-[10px] font-bold px-2 py-0.5 rounded-full hidden md:block">
            {activeIndex + 1} / {images.length}
          </div>
        </div>
      </div>

      {/* Lightbox */}
      <AnimatePresence>
        {lightboxOpen && (
          <motion.div
            className="fixed inset-0 bg-black z-[100] flex items-center justify-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxOpen(false)}
          >
            <motion.img
              key={images[activeIndex].url}
              src={images[activeIndex].url}
              alt={images[activeIndex].altText}
              className="max-w-full max-h-full object-contain p-4"
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
            />

            {/* Close */}
            <button
              onClick={() => setLightboxOpen(false)}
              className="absolute top-4 right-4 text-white bg-white/10 hover:bg-white/20 p-2 rounded-full transition-colors"
              aria-label="Close lightbox"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Arrows */}
            {images.length > 1 && (
              <>
                <button
                  onClick={(e) => { e.stopPropagation(); prev(); }}
                  disabled={activeIndex === 0}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-white bg-white/10 hover:bg-white/20 p-2 rounded-full transition-colors disabled:opacity-30"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); next(); }}
                  disabled={activeIndex === images.length - 1}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-white bg-white/10 hover:bg-white/20 p-2 rounded-full transition-colors disabled:opacity-30"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
