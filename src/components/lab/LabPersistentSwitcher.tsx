"use client";

import React from "react";
import { Eye, SlidersHorizontal } from "lucide-react";
import { useLabMode } from "@/components/lab/LabModeContext";
import { cn } from "@/lib/utils";

/**
 * LabPersistentSwitcher — Global floating capsule providing instant zero-reload
 * switching between Customer View (Staging Twin) and Lab Inspector across all /lab/* routes.
 *
 * Docked at bottom-left (z-50) ensuring 100% physical separation from the MiniCart
 * launcher docked at bottom-right (z-40). Strict Zero-Arrow Law compliance.
 */
export default function LabPersistentSwitcher() {
  const { mode, setMode } = useLabMode();

  return (
    <aside
      aria-label="Proving Ground View Switcher"
      className="fixed bottom-6 left-6 md:bottom-8 md:left-8 z-50 select-none pointer-events-auto"
    >
      <div className="flex items-center gap-1 bg-neutral-950/92 text-white p-1 rounded-full border border-neutral-800/90 shadow-[0_16px_40px_rgba(0,0,0,0.35)] backdrop-blur-xl">
        {/* Customer View Button */}
        <button
          type="button"
          onClick={() => setMode("customer")}
          aria-pressed={mode === "customer"}
          className={cn(
            "flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] font-mono uppercase tracking-wider transition-all duration-200 cursor-pointer min-h-[36px]",
            mode === "customer"
              ? "bg-white text-neutral-950 font-bold shadow-sm"
              : "text-neutral-400 hover:text-white hover:bg-neutral-900/60"
          )}
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Customer View</span>
        </button>

        {/* Lab Inspector Button */}
        <button
          type="button"
          onClick={() => setMode("lab")}
          aria-pressed={mode === "lab"}
          className={cn(
            "flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] font-mono uppercase tracking-wider transition-all duration-200 cursor-pointer min-h-[36px]",
            mode === "lab"
              ? "bg-white text-neutral-950 font-bold shadow-sm"
              : "text-neutral-400 hover:text-white hover:bg-neutral-900/60"
          )}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Lab Inspector</span>
        </button>
      </div>
    </aside>
  );
}
