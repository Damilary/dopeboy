"use client";

import React from "react";
import TopShell from "@/components/layout/TopShell";
import Footer from "@/components/layout/Footer";
import LabNavigation, { LabTabId } from "@/components/lab/LabNavigation";
import type { Announcement } from "@/data/site-announcements";
import { Sparkles } from "lucide-react";
import { useLabMode } from "@/components/lab/LabModeContext";

interface LabChromeControllerProps {
  announcements: Announcement[];
  children: React.ReactNode;
  activeTab?: LabTabId;
}

/**
 * LabChromeController — Dual-plane chrome coordinator for in-context proving grounds.
 *
 * Reads mode ("customer" | "lab") from the global LabModeContext:
 * 1. Customer View (Staging Twin):
 *    Mounts authentic Dopeboy TopShell (AnnouncementBar + SiteHeader with mega-menu, search,
 *    centered wordmark, and cart bag) and authentic Footer. Header starts transparent over the
 *    hero and blurs solid white past 60px scroll. Section 03 docks flush under the 72px header.
 *
 * 2. Lab Inspector:
 *    Mounts LabNavigation (tabs: Staging Twin, Shopping Trinity, Editorial Moment, Lab Library)
 *    and the whisper-quiet in-context telemetry ribbon with direct anchor jumping to Section 04 candidate.
 *
 * Note: The persistent mode switcher capsule is mounted globally by src/app/lab/layout.tsx
 * at bottom-left (z-50) to guarantee continuous availability across all /lab/* routes.
 */
export default function LabChromeController({
  announcements,
  children,
  activeTab = "staging-twin",
}: LabChromeControllerProps) {
  const { mode } = useLabMode();

  return (
    <div className="min-h-screen bg-white flex flex-col font-sans selection:bg-[#FDE68A] selection:text-neutral-950 relative">
      {/* ── Top Navigation Chrome Layer ── */}
      {mode === "customer" ? (
        /* Authentic Dopeboy TopShell (AnnouncementBar + SiteHeader) */
        <TopShell
          announcements={announcements}
          forceTransparentUntilScroll={true}
        />
      ) : (
        /* Lab Inspector Navigation + Sequence Telemetry Ribbon */
        <>
          <LabNavigation activeTab={activeTab} />

          {/* ── In-Context Sequence Telemetry Ribbon (Whisper-Quiet Lab Graded) ── */}
          <div className="sticky top-[57px] z-40 bg-neutral-950/95 text-white backdrop-blur-md border-b border-neutral-800 px-4 md:px-8 py-2.5">
            <div className="container mx-auto max-w-[1440px] flex items-center justify-between gap-3 text-xs font-mono">
              <div className="flex items-center gap-2.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="font-bold uppercase tracking-wider text-white">
                  {activeTab === "editorial-moment"
                    ? "Editorial Moment: Section 04 Workbench"
                    : "Staging Twin: Full Homepage Flow"}
                </span>
                <span className="text-neutral-500 hidden sm:inline">|</span>
                <span className="text-neutral-400 hidden sm:inline">
                  Candidate Under Evaluation: Section 04 Monolith Split
                </span>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href="#editorial-product-moment"
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white text-neutral-950 hover:bg-neutral-200 text-[11px] font-mono font-bold uppercase tracking-wider transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3 h-3 text-neutral-950" />
                  <span>Jump to Section 04</span>
                </a>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ── Full In-Context Homepage Flow ── */}
      <main className="flex-1 flex flex-col">{children}</main>

      {/* ── Authentic Footer (Only in Customer Mode for complete production fidelity) ── */}
      {mode === "customer" && <Footer />}
    </div>
  );
}
