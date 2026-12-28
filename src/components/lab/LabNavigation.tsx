"use client";

import React from "react";
import Link from "next/link";
import { Home, Sparkles, ShoppingBag, Layers, BookOpen, Smartphone } from "lucide-react";
import { cn } from "@/lib/utils";

export type LabTabId = "staging-twin" | "mobile" | "mini-cart" | "editorial-moment" | "library" | "scroll" | "metadata";

interface LabNavigationProps {
  activeTab: LabTabId;
}

export default function LabNavigation({ activeTab }: LabNavigationProps) {
  const tabs = [
    {
      id: "staging-twin" as const,
      label: "Staging Twin",
      href: "/lab",
      icon: Sparkles,
      description: "Full-Site Customer Mirror & In-Context Sequence",
    },
    {
      id: "mobile" as const,
      label: "Mobile Lab",
      href: "/lab/mobile",
      icon: Smartphone,
      description: "Interactive 2-Axis Resizing Simulator",
    },
    {
      id: "mini-cart" as const,
      label: "Shopping Trinity",
      href: "/lab/mini-cart",
      icon: ShoppingBag,
      description: "Mini-Cart, Toast & Floating Launcher",
    },
    {
      id: "editorial-moment" as const,
      label: "Editorial Moment",
      href: "/lab/editorial-moment",
      icon: Layers,
      description: "Section 04 Candidate Deep Workbench",
    },
    {
      id: "library" as const,
      label: "Lab Library",
      href: "/lab/library",
      icon: BookOpen,
      description: "Graduated Proving Grounds & Promoted Milestones",
    },
  ];

  return (
    <header className="sticky top-0 z-50 bg-[#FAF8F5]/98 text-neutral-900 backdrop-blur-xl border-b border-[#E5E0D8] px-4 md:px-8 py-3 select-none">
      <div className="container mx-auto max-w-[1440px] flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Brand & Storefront Return (100% Zero-Arrow Law compliant using Home icon) */}
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex items-center gap-1.5 text-xs font-mono font-bold uppercase tracking-widest text-neutral-500 hover:text-neutral-950 transition-colors"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Storefront</span>
          </Link>

          <span className="text-neutral-300">/</span>

          <div className="flex items-center gap-1.5">
            <span className="text-xs font-mono font-black uppercase tracking-wider text-neutral-950">
              DOPEBOY LAB
            </span>
          </div>
        </div>

        {/* Central Unified Lab Tabs */}
        <nav
          aria-label="Laboratory Workstreams"
          className="flex items-center gap-1 bg-white p-1 rounded-full border border-[#E5E0D8] shadow-xs overflow-x-auto max-w-full"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id || (tab.id === "library" && (activeTab === "scroll" || activeTab === "metadata"));

            return (
              <Link
                key={tab.id}
                href={tab.href}
                className={cn(
                  "px-3 py-1.5 rounded-full text-[11px] font-mono font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 whitespace-nowrap",
                  isActive
                    ? "bg-neutral-950 text-white shadow-xs"
                    : "text-neutral-600 hover:text-neutral-950 hover:bg-neutral-100/60"
                )}
              >
                <Icon className={cn("w-3.5 h-3.5", isActive ? "text-white" : "text-neutral-500")} />
                <span>{tab.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Port & Environment Telemetry */}
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-500 bg-white border border-[#E5E0D8] px-2.5 py-1 rounded-[4px] shadow-xs hidden sm:inline-flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
            Port 4352 Active
          </span>
        </div>
      </div>
    </header>
  );
}
