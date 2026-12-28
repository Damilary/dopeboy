"use client";

import React from "react";
import { usePathname } from "next/navigation";
import TopShell from "@/components/layout/TopShell";
import Footer from "@/components/layout/Footer";
import type { Announcement } from "@/data/site-announcements";

interface StorefrontShellProps {
  announcements: Announcement[];
  children: React.ReactNode;
}

/**
 * StorefrontShell manages global layout chrome.
 * On laboratory proving grounds (/lab/*), the storefront TopShell (announcement bar + site header)
 * and Footer are suppressed to eliminate z-index clipping, fixed-header collisions, and hidden elements.
 */
export default function StorefrontShell({ announcements, children }: StorefrontShellProps) {
  const pathname = usePathname();
  const isLab = pathname?.startsWith("/lab");

  if (isLab) {
    return <main className="flex-1 flex flex-col">{children}</main>;
  }

  return (
    <>
      <TopShell announcements={announcements} />
      <main className="flex-1 flex flex-col">{children}</main>
      <Footer />
    </>
  );
}
