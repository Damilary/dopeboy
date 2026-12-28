"use client";

import { ShieldCheck, RefreshCw, MessageSquare, Truck } from "lucide-react";
import { HOMEPAGE_TRUST_ITEMS } from "@/data/homepage-trust";
import { cn } from "@/lib/utils";

const ICON_MAP = {
  ShieldCheck: ShieldCheck,
  RefreshCw: RefreshCw,
  MessageSquare: MessageSquare,
  Truck: Truck,
};

export default function TrustBar() {
  return (
    <div className="relative z-20 w-full max-w-[1280px] mx-auto px-4 -mt-8 md:-mt-10 mb-8 md:mb-12 select-none">
      <div className="bg-white/50 backdrop-blur-md rounded-[20px] shadow-[0_12px_40px_rgba(0,0,0,0.04)] border border-white/50 p-5 md:p-6 md:px-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-y-6 lg:gap-y-0 gap-x-6 lg:divide-x lg:divide-neutral-100">
          {HOMEPAGE_TRUST_ITEMS.map((item, index) => {
            const Icon = ICON_MAP[item.iconName];
            return (
              <div 
                key={item.title}
                className={cn(
                  "flex items-center gap-4 text-left",
                  index > 0 ? "lg:pl-6 xl:pl-8" : ""
                )}
              >
                {/* Clean, thin outline Icon (matching standard brand aesthetics) */}
                <div className="shrink-0 text-neutral-800">
                  {Icon && <Icon className="w-6 h-6 stroke-[1.25]" />}
                </div>

                {/* Text Content */}
                <div className="flex flex-col">
                  <h4 className="text-[12px] font-black uppercase tracking-wider text-neutral-900 mb-0.5 leading-snug">
                    {item.title}
                  </h4>
                  <p className="text-[11px] text-neutral-500 leading-normal font-normal">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
