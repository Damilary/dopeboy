/**
 * Defines the content and media for the primary Homepage Hero section.
 * This is the central marketing engine of the storefront.
 */

export interface HomepageHero {
  /** Small uppercase label above the main title (e.g., "NEW ARRIVALS") */
  campaignLabel: string;
  
  /** Massive H1 headline (e.g., "The Weekend Routine.") */
  title: string;
  
  /** 2-3 line supporting copy below headline */
  description: string;
  
  /** Primary conversion action (filled button) */
  primaryCTA: {
    label: string;
    href: string;
  };
  
  /** Secondary exploration action (ghost button) */
  secondaryCTA: {
    label: string;
    href: string;
  };
  
  /** Background media configuration */
  media: {
    type: "image"; // Prepared for future "video" | "interactive" types
    desktop: string;
    mobile: string;
    alt: string;
    desktopPosition?: string;
    mobilePosition?: string;
  };
  
  /** Optional bulleted facts below the CTAs (e.g., "42 Products", "Limited Release") */
  metadata?: string[];
}

/**
 * Governed homepage campaign options. The first entry is the default; keeping
 * the options together makes later campaign selection a data change rather
 * than a component rewrite.
 */
export const HERO_CAMPAIGNS: readonly HomepageHero[] = [
  {
    campaignLabel: "CONCEPT CAMPAIGN",
    title: "The Puffer\nStatement.",
    description: "Metallic volume, a structured high collar, and an after-dark studio finish.",
    primaryCTA: {
      label: "Explore Outerwear",
      href: "/shop?category=outerwear",
    },
    secondaryCTA: {
      label: "View The Collection",
      href: "/shop",
    },
    media: {
      type: "image",
      desktop: "/images/hero-puffer-jacket.jpeg",
      mobile: "/images/hero-puffer-jacket.jpeg",
      alt: "Metallic violet puffer jacket photographed against a dark studio background",
      desktopPosition: "right center",
      mobilePosition: "68% center",
    },
    metadata: [
      "Concept Direction",
      "High-Shine Finish",
      "Studio Series",
    ],
  },
  {
    campaignLabel: "CONCEPT CAMPAIGN",
    title: "The Weekend\nRoutine.",
    description: "High-comfort heavyweight essentials, relaxed denim, and versatile layers for your off-duty wardrobe.",
    primaryCTA: {
      label: "Shop The Collection",
      href: "/collection/weekend-edit",
    },
    secondaryCTA: {
      label: "Explore Editorial",
      href: "/journal",
    },
    media: {
      type: "image",
      desktop: "/images/hero-hoodie.jpeg",
      mobile: "/images/hero-hoodie.jpeg",
      alt: "Grey oversized hoodie photographed against a dark studio background",
      desktopPosition: "right center",
      mobilePosition: "68% center",
    },
    metadata: [
      "Concept Direction",
      "Heavyweight Cotton",
      "Studio Series",
    ],
  },
];

export const ACTIVE_HERO_CAMPAIGN: HomepageHero = HERO_CAMPAIGNS[0];
