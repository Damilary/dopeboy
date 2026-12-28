"use client";

import React from "react";
import Link from "next/link";
import { 
  Sliders, 
  Layers, 
  Sparkles, 
  CheckCircle2, 
  ExternalLink, 
  BookOpen 
} from "lucide-react";
import LabNavigation from "@/components/lab/LabNavigation";
import TopShell from "@/components/layout/TopShell";
import Footer from "@/components/layout/Footer";
import { useLabMode } from "@/components/lab/LabModeContext";
import type { Announcement } from "@/data/site-announcements";

interface LibraryEntry {
  id: string;
  title: string;
  category: string;
  statusBadge: string;
  statusVariant: "promoted" | "active";
  href: string;
  productionFile: string;
  summary: string;
  breakthroughs: string[];
  icon: React.ElementType;
}

const LIBRARY_ENTRIES: LibraryEntry[] = [
  {
    id: "scroll-proving-ground",
    title: "Considered Selection Sticky Horizon Bar",
    category: "Section 03 Merchandising Architecture",
    statusBadge: "Promoted to Homepage (Stage 3)",
    statusVariant: "promoted",
    href: "/lab/scroll",
    productionFile: "src/components/homepage/HomepageMerchandising.tsx",
    summary:
      "2-scroll downward latch, dedicated 1px magnetic bottom snap detent sentinel, 24px top headroom clearance, and peripheral emerald pulse indicator.",
    breakthroughs: [
      "Dedicated 1px absolute bottom sentinel with zero top freezing trap",
      "Native scroll-latch hook intercepting downward wheel events into peripheral tab pulsing",
      "Full WCAG 2.2 touch-target compliance with zero arrow glyphs",
    ],
    icon: Sliders,
  },
  {
    id: "metadata-studio",
    title: "Pure Monolith Fabrication Hierarchy",
    category: "Product Evaluation Architecture",
    statusBadge: "Promoted to Storefront (Direction 3-A)",
    statusVariant: "promoted",
    href: "/lab/metadata",
    productionFile: "src/components/product/ProductCard.tsx",
    summary:
      "Dual-metric fabrication hierarchy prioritizing genuine textile craft (GSM weight + fabric specification) over commercial noise.",
    breakthroughs: [
      "Direction 03 Pure Monolith layout matching high-fashion European luxury standards",
      "Unified single-line tabular price and fabrication pairing",
      "Seamless integration across catalogue grids and quick action drawers",
    ],
    icon: Layers,
  },
  {
    id: "editorial-moment",
    title: "The Monolith Split Asymmetric Diptych",
    category: "Section 04 Editorial Product Moment",
    statusBadge: "Active Proving Ground (Stage 4)",
    statusVariant: "active",
    href: "/lab/editorial-moment",
    productionFile: "src/components/homepage/EditorialProductMoment.tsx",
    summary:
      "58/42 asymmetric split pairing full-bleed environmental lookbook photography with a tactile garment dossier and inline MiniCart bridge.",
    breakthroughs: [
      "Breaks Section 03 grid cadence with immersive editorial diptych scale",
      "Inline size selection pills with direct zero-redirect add-to-cart conversion",
      "Zero-Arrow Law typography and smooth responsive stack for mobile devices",
    ],
    icon: Sparkles,
  },
];

interface LabLibraryViewProps {
  announcements?: Announcement[];
}

export default function LabLibraryView({ announcements = [] }: LabLibraryViewProps) {
  const { mode } = useLabMode();
  const isCustomer = mode === "customer";

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-neutral-900 flex flex-col font-sans selection:bg-[#FDE68A] selection:text-neutral-950">
      {/* ── Top Navigation Chrome Layer (Dual-Plane) ── */}
      {isCustomer ? (
        <TopShell
          announcements={announcements}
          forceTransparentUntilScroll={false}
        />
      ) : (
        <LabNavigation activeTab="library" />
      )}

      {/* ── Main Content ── */}
      <main className="container mx-auto max-w-[1440px] px-4 md:px-8 py-10 sm:py-14 flex-1">
        {/* Editorial Heading */}
        <div className="max-w-3xl mb-12">
          <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-[0.2em] text-neutral-500 mb-2">
            <BookOpen className="w-4 h-4" />
            <span>
              {isCustomer ? "Atelier Archives & Innovations" : "Design System & Architecture Archives"}
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-serif font-normal tracking-tight uppercase leading-tight text-neutral-950">
            {isCustomer ? "Design Milestones & Proven Systems" : "Proving Grounds Library"}
          </h1>
          <p className="mt-4 text-sm sm:text-base text-neutral-600 font-normal leading-relaxed">
            {isCustomer
              ? "A curated record of graduated architectural systems, proven interactions, and verified fabrication standards that define the Dopeboy shopping experience."
              : "A permanent catalogue of graduated laboratory workstreams, proven UX patterns, and production-promoted milestones. Active exploration is focused on in-flight sections while proven concepts remain interactive here."}
          </p>
        </div>

        {/* Catalog Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
          {LIBRARY_ENTRIES.map((entry) => {
            const Icon = entry.icon;
            const isPromoted = entry.statusVariant === "promoted";

            return (
              <div
                key={entry.id}
                className="bg-white rounded-[10px] border border-[#E5E0D8] shadow-xs p-6 sm:p-7 flex flex-col justify-between hover:shadow-md transition-shadow"
              >
                <div>
                  {/* Category & Status Badge */}
                  <div className="flex items-start justify-between gap-3 mb-4">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-[0.18em] text-neutral-500">
                      {entry.category}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider ${
                        isPromoted
                          ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                          : "bg-neutral-950 text-white"
                      }`}
                    >
                      {isPromoted && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
                      <span>{entry.statusBadge}</span>
                    </span>
                  </div>

                  {/* Icon & Title */}
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-[6px] bg-[#FAF8F5] border border-[#E5E0D8] flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5 text-neutral-900" />
                    </div>
                    <h2 className="text-lg font-serif font-bold text-neutral-950 tracking-tight leading-snug">
                      {entry.title}
                    </h2>
                  </div>

                  {/* Summary */}
                  <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed mb-5">
                    {entry.summary}
                  </p>

                  {/* Breakthroughs List */}
                  <div className="border-t border-[#E5E0D8]/60 pt-4 mb-5">
                    <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-neutral-400 mb-2.5">
                      Key Breakthroughs
                    </p>
                    <ul className="space-y-1.5 text-xs text-neutral-700 font-normal">
                      {entry.breakthroughs.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="text-neutral-400 font-mono text-[10px] select-none shrink-0">•</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Production Target (Only shown in Lab Inspector mode to eliminate noise in customer mode) */}
                  {!isCustomer && (
                    <div className="bg-[#FAF8F5] rounded-[6px] p-2.5 border border-[#E5E0D8]/80 mb-6 font-mono text-[10px] text-neutral-500 truncate">
                      <span className="font-bold text-neutral-700">Source: </span>
                      <span title={entry.productionFile}>{entry.productionFile}</span>
                    </div>
                  )}
                </div>

                {/* Interactive Action Button (100% Zero-Arrow Law compliant) */}
                <div className={isCustomer ? "mt-4" : ""}>
                  <Link
                    href={entry.href}
                    className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-[6px] bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-mono font-bold uppercase tracking-widest transition-all cursor-pointer shadow-xs hover:shadow-sm"
                  >
                    <span>{isCustomer ? "Explore System" : "Launch Proving Ground"}</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* ── Footer Layer ── */}
      {isCustomer ? (
        <Footer />
      ) : (
        <footer className="border-t border-[#E5E0D8] bg-white py-4 px-4 text-center font-mono text-[11px] text-neutral-400">
          Dopeboy Commerce Proving Ground Framework · Port 4352 Active · Worktree Isolated
        </footer>
      )}
    </div>
  );
}
