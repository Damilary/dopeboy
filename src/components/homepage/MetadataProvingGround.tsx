"use client";

import { useMemo } from "react";
import type { Product } from "@/types/commerce";
import ProductCard from "@/components/product/ProductCard";
import { Sparkles, CheckCircle2, Eye, ShieldCheck, Sparkle } from "lucide-react";

interface MetadataProvingGroundProps {
  initialProducts: Product[];
}

export default function MetadataProvingGround({ initialProducts }: MetadataProvingGroundProps) {
  // Representative catalogue grid (4 to 8 active pieces)
  const displayProducts = useMemo(() => {
    const list = [...initialProducts].filter(
      (p) => p.availability !== "out_of_stock" && Boolean(p.images?.[0]?.url)
    );
    return list.slice(0, 8);
  }, [initialProducts]);

  return (
    <section
      id="metadata-proving-ground"
      aria-labelledby="proving-ground-title"
      className="w-full py-12 md:py-20 bg-neutral-50/80 border-b border-neutral-200/90 overflow-x-clip"
    >
      <div className="container mx-auto w-full max-w-[1440px] px-4 md:px-8 flex flex-col gap-8 md:gap-10">
        {/* ── Editorial Header (Approved Monolith Standard) ── */}
        <header className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6 border-b border-neutral-200/80 pb-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-[3px] bg-neutral-900 text-neutral-100 text-[9px] font-mono font-bold uppercase tracking-[0.2em] mb-3">
              <Sparkles className="w-3 h-3 text-emerald-400" />
              Canonical Standard · Direction 03 Approved
            </div>
            <h1
              id="proving-ground-title"
              className="text-2xl sm:text-3xl md:text-4xl font-serif font-normal tracking-tight uppercase text-neutral-950 leading-none mb-3"
            >
              The Pure Monolith (3-A)
            </h1>
            <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed max-w-xl">
              The canonical product card architecture: 100% unconstrained title horizon, 
              anchored tabular price on the right, and quiet fabrication spec cross-fading 
              into garment silhouette on hover.
            </p>
          </div>

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-[4px] bg-emerald-50 border border-emerald-200/80 text-emerald-900 text-[11px] font-mono font-bold uppercase tracking-wider">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>Storefront Production Standard</span>
          </div>
        </header>

        {/* ── Three Pillars of the 3-A Standard ── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded-[6px] border border-[#E5E0D8] shadow-xs flex flex-col gap-1.5">
            <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-400 font-bold">
              01 · Row 1 Horizon
            </span>
            <h3 className="font-serif text-sm font-semibold text-neutral-950">
              Full-Width Title Breathing Room
            </h3>
            <p className="text-xs text-neutral-500 leading-normal">
              Product title gets 100% full-width horizontal space in Cormorant Garamond serif, eliminating awkward line breaks.
            </p>
          </div>

          <div className="bg-white p-4 rounded-[6px] border border-[#E5E0D8] shadow-xs flex flex-col gap-1.5">
            <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-400 font-bold">
              02 · Row 2 Right
            </span>
            <h3 className="font-serif text-sm font-semibold text-neutral-950">
              Rock-Solid Anchored Price
            </h3>
            <p className="text-xs text-neutral-500 leading-normal">
              Bold tabular numerals anchored on the right edge create a stable visual baseline that never shifts or jitters.
            </p>
          </div>

          <div className="bg-white p-4 rounded-[6px] border border-[#E5E0D8] shadow-xs flex flex-col gap-1.5">
            <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-400 font-bold">
              03 · Row 2 Left
            </span>
            <h3 className="font-serif text-sm font-semibold text-neutral-950">
              Dynamic Hover Cross-Fade
            </h3>
            <p className="text-xs text-neutral-500 leading-normal">
              Quiet micro-spec smoothly glides from fabric weight (e.g. 260 GSM COTTON) to cut (RELAXED SILHOUETTE) on hover.
            </p>
          </div>
        </div>

        {/* ── Live Catalogue Showcase Grid (Pure Monolith 3-A) ── */}
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between pb-2 border-b border-neutral-200">
            <span className="text-xs font-mono font-bold uppercase tracking-widest text-neutral-900">
              Active Catalogue Pieces ({displayProducts.length})
            </span>
            <span className="text-[10px] font-mono text-neutral-500 hidden sm:inline">
              Hover cards to test micro-spec glide · Click quick-add to test shopping trinity
            </span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-x-4 sm:gap-x-5 lg:gap-x-6 gap-y-8 sm:gap-y-10 md:gap-y-12">
            {displayProducts.map((product) => (
              <div key={product.id} className="w-full">
                <ProductCard
                  product={product}
                  metadataVariant="3a-pure"
                  suppressDrawerOpen
                  className="w-full"
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
