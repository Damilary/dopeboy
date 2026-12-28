// src/data/site-announcements.ts
// Centralized announcement data source.
// Update this file to change announcement content without touching component code.
// A future Matrix agent or CMS integration may replace this with an API boundary.

export type Announcement = {
  id: string;
  message: string;
  mobileMessage?: string;
  ctaLabel?: string;
  href?: string;
  type: "campaign" | "service" | "support";
  enabled: boolean;
  priority: number; // lower number = higher priority
  startsAt?: string; // ISO date string — optional start date
  endsAt?: string;   // ISO date string — optional expiry date
};

const ALL_ANNOUNCEMENTS: Announcement[] = [
  {
    id: "ann-new-arrivals-001",
    type: "campaign",
    message: "NEW ARRIVALS — EXPLORE THE LATEST SELECTION",
    mobileMessage: "NEW ARRIVALS",
    ctaLabel: "Shop Now",
    href: "/collection/new-arrivals",
    enabled: true,
    priority: 1,
  },
  {
    id: "ann-weekend-routine-001",
    type: "campaign",
    message: "THE WEEKEND ROUTINE — DISCOVER THE EDIT",
    mobileMessage: "THE WEEKEND ROUTINE",
    ctaLabel: "Explore",
    href: "/collection/weekend-edit",
    enabled: true,
    priority: 2,
  },
  {
    id: "ann-support-001",
    type: "support",
    message: "LOCAL COMMERCE BETA — NO REAL PAYMENT WILL BE COLLECTED",
    mobileMessage: "LOCAL BETA — NO REAL PAYMENTS",
    ctaLabel: "Beta Status",
    href: "/support",
    enabled: true,
    priority: 3,
  },
];

/**
 * Returns active announcements sorted by priority.
 * Filters out disabled items and items outside their active date window.
 */
export function getActiveAnnouncements(): Announcement[] {
  const now = new Date();
  return ALL_ANNOUNCEMENTS.filter((a) => {
    if (!a.enabled) return false;
    if (a.startsAt && new Date(a.startsAt) > now) return false;
    if (a.endsAt && new Date(a.endsAt) < now) return false;
    return true;
  }).sort((a, b) => a.priority - b.priority);
}
