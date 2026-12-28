"use client";

/**
 * TopShell — coordinates the announcement bar and site header as a fixed unit.
 *
 * Layout:
 *   [AnnouncementBar] fixed top: 0               z-45
 *   [SiteHeader]      fixed top: announcementH    z-30
 *
 * On scroll past HIDE_THRESHOLD:
 *   — AnnouncementBar slides up off-screen (transform: translateY(-100%))
 *   — SiteHeader top transitions to 0
 *
 * The announcement bar never stacks on top of the header — it lives above it.
 */

import { useState, useEffect } from "react";
import AnnouncementBar from "@/components/layout/AnnouncementBar";
import SiteHeader from "@/components/layout/SiteHeader";
import type { Announcement } from "@/data/site-announcements";

/** px of scroll before the announcement bar slides away */
const HIDE_THRESHOLD = 120;

/** Must match --announcement-height CSS token in globals.css */
export const ANNOUNCEMENT_HEIGHT = 44;

interface TopShellProps {
  announcements: Announcement[];
  forceTransparentUntilScroll?: boolean;
}

export default function TopShell({
  announcements,
  forceTransparentUntilScroll = false,
}: TopShellProps) {
  const [announcementHidden, setAnnouncementHidden] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setAnnouncementHidden(window.scrollY > HIDE_THRESHOLD);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll(); // set initial state
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      {/* Announcement bar — fixed at top of viewport, slides away on scroll */}
      <AnnouncementBar
        announcements={announcements}
        hidden={announcementHidden}
      />

      {/* Site header — fixed below the announcement bar */}
      <SiteHeader
        announcementHeight={announcementHidden ? 0 : ANNOUNCEMENT_HEIGHT}
        forceTransparentUntilScroll={forceTransparentUntilScroll}
      />
    </>
  );
}
