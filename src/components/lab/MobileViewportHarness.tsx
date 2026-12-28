"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import { 
  Smartphone, 
  Tablet, 
  Monitor, 
  RotateCw, 
  Sparkles, 
  Layers, 
  SlidersHorizontal,
  Maximize2,
  ShieldCheck,
  Check
} from "lucide-react";
import LabNavigation from "@/components/lab/LabNavigation";
import { cn } from "@/lib/utils";

// ── Canonical Device Presets ──────────────────────────────────────────────────

export interface DevicePreset {
  id: string;
  name: string;
  shortName: string;
  width: number;
  height: number;
  category: "mobile" | "tablet" | "desktop";
  description: string;
}

export const DEVICE_PRESETS: DevicePreset[] = [
  {
    id: "compact-360",
    name: "Compact 360",
    shortName: "360px",
    width: 360,
    height: 800,
    category: "mobile",
    description: "Samsung Galaxy & Compact Android (9:20)",
  },
  {
    id: "iphone-393",
    name: "iPhone Pro 393",
    shortName: "393px",
    width: 393,
    height: 852,
    category: "mobile",
    description: "iPhone 15 / 16 Pro Baseline (9:19.5)",
  },
  {
    id: "pro-max-430",
    name: "Pro Max 430",
    shortName: "430px",
    width: 430,
    height: 932,
    category: "mobile",
    description: "iPhone 15 / 16 Pro Max & Plus (9:19.5)",
  },
  {
    id: "tablet-768",
    name: "Tablet 768",
    shortName: "768px",
    width: 768,
    height: 1024,
    category: "tablet",
    description: "iPad Mini & Portrait Tablet (3:4)",
  },
  {
    id: "desktop-1440",
    name: "Desktop 1440",
    shortName: "1440px",
    width: 1440,
    height: 900,
    category: "desktop",
    description: "Desktop Reference Baseline",
  },
];

const MAGNETIC_SNAP_THRESHOLD = 12;

export default function MobileViewportHarness() {
  // Dimensions & Configuration State
  const [width, setWidth] = useState<number>(393);
  const [height, setHeight] = useState<number>(852);
  const [zoom, setZoom] = useState<number>(0.85);
  const [isBezel, setIsBezel] = useState<boolean>(true);
  const [activePresetId, setActivePresetId] = useState<string>("iphone-393");
  const [isDragging, setIsDragging] = useState<"width" | "height" | null>(null);
  const [previewRoute, setPreviewRoute] = useState<string>("/");
  const [isLoadingIframe, setIsLoadingIframe] = useState<boolean>(true);

  // Drag tracking refs
  const dragStartRef = useRef<{
    startX: number;
    startY: number;
    startWidth: number;
    startHeight: number;
  }>({ startX: 0, startY: 0, startWidth: 393, startHeight: 852 });

  // Handle Preset Selection
  const handleSelectPreset = (preset: DevicePreset) => {
    setWidth(preset.width);
    setHeight(preset.height);
    setActivePresetId(preset.id);
  };

  // Rotate 90°
  const handleRotate = () => {
    setWidth((prevW) => {
      setHeight(prevW);
      return height;
    });
    setActivePresetId("custom");
  };

  // Drag Width Handler (Right Handle)
  const handlePointerDownWidth = (e: React.PointerEvent) => {
    e.preventDefault();
    setIsDragging("width");
    dragStartRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startWidth: width,
      startHeight: height,
    };
  };

  // Drag Height Handler (Bottom Handle)
  const handlePointerDownHeight = (e: React.PointerEvent) => {
    e.preventDefault();
    setIsDragging("height");
    dragStartRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startWidth: width,
      startHeight: height,
    };
  };

  // Window PointerMove & PointerUp Listeners
  useEffect(() => {
    if (!isDragging) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (isDragging === "width") {
        const deltaX = (e.clientX - dragStartRef.current.startX) / zoom;
        let newWidth = Math.round(dragStartRef.current.startWidth + deltaX);
        newWidth = Math.max(320, Math.min(1440, newWidth));

        // Magnetic Snapping Check
        let matchedPreset: string = "custom";
        for (const p of DEVICE_PRESETS) {
          if (Math.abs(newWidth - p.width) <= MAGNETIC_SNAP_THRESHOLD) {
            newWidth = p.width;
            matchedPreset = p.id;
            break;
          }
        }

        setWidth(newWidth);
        setActivePresetId(matchedPreset);
      } else if (isDragging === "height") {
        const deltaY = (e.clientY - dragStartRef.current.startY) / zoom;
        let newHeight = Math.round(dragStartRef.current.startHeight + deltaY);
        newHeight = Math.max(500, Math.min(1100, newHeight));

        // Magnetic Snapping Check
        for (const p of DEVICE_PRESETS) {
          if (Math.abs(newHeight - p.height) <= MAGNETIC_SNAP_THRESHOLD) {
            newHeight = p.height;
            break;
          }
        }

        setHeight(newHeight);
        setActivePresetId("custom");
      }
    };

    const handlePointerUp = () => {
      setIsDragging(null);
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };
  }, [isDragging, zoom]);

  // Determine active Tailwind breakpoint label
  const breakpointLabel =
    width < 640 ? "mobile (<640px)" : width < 1024 ? "tablet (640-1024px)" : "desktop (≥1024px)";

  return (
    <div className="min-h-screen bg-[#F5F2EB] text-neutral-900 flex flex-col font-sans select-none overflow-x-hidden">
      {/* ── Universal Lab Header ── */}
      <LabNavigation activeTab="mobile" />

      {/* ── Native Mobile Detection Banner ── */}
      <div className="md:hidden bg-neutral-950 text-white px-4 py-2 border-b border-neutral-800 flex items-center justify-between text-xs font-mono">
        <span className="text-neutral-400">Mobile screen:</span>
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="text-white hover:text-emerald-400 font-bold underline transition-colors"
          >
            Direct Homepage ↗
          </Link>
          <Link
            href="/lab"
            className="text-neutral-300 hover:text-white underline transition-colors"
          >
            Staging Twin ↗
          </Link>
        </div>
      </div>

      {/* ── Mobile Lab Control Ribbon (Presets, Scale, Bezel & Readout) ── */}
      <section className="sticky top-[57px] z-40 bg-[#FAF8F5]/98 border-b border-[#E5E0D8] backdrop-blur-md px-4 md:px-8 py-2.5 shadow-xs">
        <div className="container mx-auto max-w-[1600px] flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
          {/* Group 1: Device Preset Snap Buttons */}
          <div className="flex items-center gap-1 bg-white p-1 rounded-full border border-[#E5E0D8] shadow-xs overflow-x-auto">
            {DEVICE_PRESETS.map((preset) => {
              const isActive = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset)}
                  title={preset.description}
                  className={cn(
                    "px-3 py-1.5 rounded-full text-[11px] font-mono font-bold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap",
                    isActive
                      ? "bg-neutral-950 text-white shadow-xs"
                      : "text-neutral-600 hover:text-neutral-950 hover:bg-neutral-100"
                  )}
                >
                  {preset.name}
                </button>
              );
            })}
          </div>

          {/* Group 2: Quick Tools (Rotate, Bezel Toggle, Zoom Selector) */}
          <div className="flex items-center gap-3">
            {/* Rotate Button */}
            <button
              type="button"
              onClick={handleRotate}
              title="Rotate Screen 90°"
              className="p-1.5 rounded-[6px] bg-white hover:bg-neutral-100 text-neutral-800 border border-[#E5E0D8] transition-colors cursor-pointer flex items-center gap-1.5 text-[11px] font-mono"
            >
              <RotateCw className="w-3.5 h-3.5 text-neutral-700" />
              <span className="hidden sm:inline">Rotate</span>
            </button>

            {/* Route Selector (Preview Main Homepage, Staging Twin, or Shop) */}
            <div className="flex items-center bg-white rounded-[6px] border border-[#E5E0D8] p-0.5 text-[11px] font-mono">
              <span className="px-2 text-neutral-400 font-bold">Route:</span>
              {[
                { label: "Homepage", path: "/" },
                { label: "Staging Twin", path: "/lab" },
                { label: "Shop", path: "/shop" },
              ].map((r) => (
                <button
                  key={r.path}
                  type="button"
                  onClick={() => {
                    if (previewRoute !== r.path) {
                      setIsLoadingIframe(true);
                      setPreviewRoute(r.path);
                    }
                  }}
                  className={cn(
                    "px-2 py-1 rounded-[4px] cursor-pointer transition-colors whitespace-nowrap",
                    previewRoute === r.path ? "bg-neutral-950 text-white font-bold" : "text-neutral-600 hover:text-black"
                  )}
                >
                  {r.label}
                </button>
              ))}
            </div>

            {/* Open Direct Fullscreen Button */}
            <a
              href={previewRoute}
              target="_blank"
              rel="noopener noreferrer"
              title="Open current preview route in standalone window"
              className="p-1.5 rounded-[6px] bg-white hover:bg-neutral-100 text-neutral-800 border border-[#E5E0D8] transition-colors cursor-pointer flex items-center gap-1.5 text-[11px] font-mono whitespace-nowrap"
            >
              <Maximize2 className="w-3.5 h-3.5 text-neutral-700" />
              <span className="hidden sm:inline">Open Fullscreen</span>
            </a>

            {/* Bezel Toggle */}
            <button
              type="button"
              onClick={() => setIsBezel(!isBezel)}
              title="Toggle Device Hardware Casing"
              className={cn(
                "px-2.5 py-1.5 rounded-[6px] border text-[11px] font-mono font-bold uppercase transition-all cursor-pointer flex items-center gap-1.5",
                isBezel
                  ? "bg-neutral-950 text-white border-neutral-900 shadow-xs"
                  : "bg-white text-neutral-600 border-[#E5E0D8] hover:text-neutral-950"
              )}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>{isBezel ? "Bezel: On" : "Bezel: Off"}</span>
            </button>

            {/* Zoom Selector */}
            <div className="flex items-center bg-white rounded-[6px] border border-[#E5E0D8] p-0.5 text-[11px] font-mono">
              <span className="px-2 text-neutral-400 font-bold">Zoom:</span>
              {[
                { label: "100%", value: 1 },
                { label: "85%", value: 0.85 },
                { label: "75%", value: 0.75 },
              ].map((z) => (
                <button
                  key={z.label}
                  type="button"
                  onClick={() => setZoom(z.value)}
                  className={cn(
                    "px-2 py-1 rounded-[4px] cursor-pointer transition-colors",
                    zoom === z.value ? "bg-neutral-950 text-white font-bold" : "text-neutral-600 hover:text-black"
                  )}
                >
                  {z.label}
                </button>
              ))}
            </div>

            {/* Telemetry Readout */}
            <div className="hidden lg:flex items-center gap-2 bg-white px-3 py-1.5 rounded-[6px] border border-[#E5E0D8] text-[11px] font-mono text-neutral-600">
              <span className="font-bold text-neutral-950 tabular-nums">
                {width} × {height}px
              </span>
              <span className="text-neutral-300">|</span>
              <span className="text-emerald-700 font-bold uppercase">{breakpointLabel}</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── Main Proving Ground Viewport Canvas ── */}
      <main className="flex-1 flex flex-col items-center justify-start p-6 md:p-10 overflow-auto relative">
        {/* Scale Wrapper Container */}
        <div
          style={{
            transform: `scale(${zoom})`,
            transformOrigin: "top center",
            transition: isDragging ? "none" : "transform 0.2s ease-out",
          }}
          className="relative flex flex-col items-center"
        >
          {/* ── Physical Device Chassis / Bezel Frame ── */}
          <div
            style={{
              width: isBezel ? width + 28 : width,
              height: isBezel ? height + 28 : height,
            }}
            className={cn(
              "relative transition-all duration-150 flex items-center justify-center",
              isBezel
                ? "bg-[#18181B] rounded-[48px] p-3.5 shadow-[0_30px_90px_rgba(0,0,0,0.35)] border border-neutral-700/80 ring-1 ring-white/10"
                : "border border-[#D5D0C5] shadow-lg rounded-[12px] overflow-hidden"
            )}
          >
            {/* Dynamic Island / Top Camera Notch (Only in Bezel Mode) */}
            {isBezel && width < 600 && (
              <div className="absolute top-5 left-1/2 -translate-x-1/2 w-[112px] h-[28px] bg-black rounded-full z-30 flex items-center justify-end pr-2.5 shadow-xs pointer-events-none">
                <span className="w-2.5 h-2.5 rounded-full bg-[#1A1A1A] border border-[#333]" />
              </div>
            )}

            {/* Mobile OS Status Bar (Simulated Glanceable Header) */}
            {isBezel && width < 600 && (
              <div className="absolute top-4 left-9 right-9 flex items-center justify-between text-[11px] font-sans font-bold text-neutral-950 z-20 pointer-events-none select-none mix-blend-difference text-white">
                <span>9:41</span>
                <div className="flex items-center gap-1.5">
                  <span className="text-[9px] font-mono">5G</span>
                  <div className="w-5 h-2.5 border border-white rounded-[3px] p-0.5 flex items-center">
                    <div className="h-full w-full bg-white rounded-[1px]" />
                  </div>
                </div>
              </div>
            )}

            {/* The Actual Isolated Viewport Screen Frame */}
            <div
              style={{ width, height }}
              className="relative bg-white overflow-hidden rounded-[36px] shadow-inner"
            >
              {/* Iframe Loading Skeleton */}
              {isLoadingIframe && (
                <div className="absolute inset-0 bg-[#FAF8F5] z-10 flex flex-col items-center justify-center gap-2 select-none">
                  <div className="w-6 h-6 rounded-full border-2 border-neutral-300 border-t-neutral-950 animate-spin" />
                  <span className="font-mono text-[10px] uppercase tracking-widest text-neutral-500">
                    Loading {previewRoute === "/" ? "Homepage" : previewRoute}...
                  </span>
                </div>
              )}

              {/* Live Storefront Homepage Iframe */}
              <iframe
                key={previewRoute}
                src={previewRoute}
                title="Mobile Customer Experience Preview"
                onLoad={() => setIsLoadingIframe(false)}
                style={{ width, height }}
                className={cn(
                  "w-full h-full border-0 select-none",
                  isDragging ? "pointer-events-none" : "pointer-events-auto"
                )}
              />

              {/* iOS Home Indicator Pill (Only in Bezel Mode) */}
              {isBezel && width < 600 && (
                <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-[124px] h-[4px] bg-black/40 rounded-full z-30 pointer-events-none" />
              )}
            </div>

            {/* ── 2-Axis Interactive Drag Handles ── */}

            {/* 1. Right Handle (Width Resizing Delta X) */}
            <div
              onPointerDown={handlePointerDownWidth}
              title="Drag horizontally to resize viewport width (snaps to 360, 393, 430, 768, 1440)"
              className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-16 bg-neutral-950 hover:bg-neutral-800 text-white rounded-full flex items-center justify-center cursor-ew-resize shadow-md transition-transform hover:scale-110 active:scale-95 z-40 border border-neutral-700"
            >
              <div className="flex flex-col gap-1 items-center">
                <span className="w-1 h-1 rounded-full bg-white" />
                <span className="w-1 h-1 rounded-full bg-white" />
                <span className="w-1 h-1 rounded-full bg-white" />
              </div>
            </div>

            {/* 2. Bottom Handle (Height Resizing Delta Y) */}
            <div
              onPointerDown={handlePointerDownHeight}
              title="Drag vertically to resize viewport height"
              className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-16 h-6 bg-neutral-950 hover:bg-neutral-800 text-white rounded-full flex items-center justify-center cursor-ns-resize shadow-md transition-transform hover:scale-110 active:scale-95 z-40 border border-neutral-700"
            >
              <div className="flex gap-1 items-center">
                <span className="w-1 h-1 rounded-full bg-white" />
                <span className="w-1 h-1 rounded-full bg-white" />
                <span className="w-1 h-1 rounded-full bg-white" />
              </div>
            </div>
          </div>

          {/* Active Dimension Badge Floating Below Device */}
          <div className="mt-6 flex items-center gap-3 text-xs font-mono text-neutral-500">
            <span>
              Width: <strong className="text-neutral-950">{width}px</strong>
            </span>
            <span>·</span>
            <span>
              Height: <strong className="text-neutral-950">{height}px</strong>
            </span>
            <span>·</span>
            <span className="uppercase text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full font-bold">
              {activePresetId !== "custom"
                ? DEVICE_PRESETS.find((p) => p.id === activePresetId)?.name
                : "Custom Scale"}
            </span>
          </div>
        </div>
      </main>
    </div>
  );
}
