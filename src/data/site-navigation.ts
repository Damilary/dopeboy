// src/data/site-navigation.ts
// Centralized navigation data source for desktop and mobile nav.
// Changing product categories or collections only requires editing this file.

export type NavLink = {
  label: string;
  href: string;
};

export type NavGroup = {
  heading: string;
  links: NavLink[];
};

export type NavEditorialCard = {
  label: string;
  sub: string;
  href: string;
};

export type NavItem = {
  label: string;
  href: string; // direct link destination for the label itself
  groups?: NavGroup[];
  editorial?: NavEditorialCard;
};

// ── Desktop Primary Navigation ──────────────────────────────────────────────
export const DESKTOP_NAV: NavItem[] = [
  {
    label: "New In",
    href: "/collection/new-arrivals",
  },
  {
    label: "Shop",
    href: "/shop",
    groups: [
      {
        heading: "Quick Links",
        links: [
          { label: "Shop All", href: "/shop" },
          { label: "New Arrivals", href: "/collection/new-arrivals" },
          { label: "Featured Picks", href: "/shop?sort=featured" },
          { label: "Streetwear", href: "/collection/streetwear" },
        ],
      },
      {
        heading: "Categories",
        links: [
          { label: "T-Shirts", href: "/shop?category=t-shirts" },
          { label: "Polos", href: "/shop?category=polos" },
          { label: "Shirts", href: "/shop?category=shirts" },
          { label: "Denim", href: "/shop?category=denim" },
          { label: "Trousers", href: "/shop?category=trousers" },
          { label: "Joggers", href: "/shop?category=joggers" },
          { label: "Shorts", href: "/shop?category=shorts" },
          { label: "Knitwear", href: "/shop?category=knitwear" },
          { label: "Outerwear", href: "/shop?category=outerwear" },
          { label: "Accessories", href: "/shop?category=accessories" },
        ],
      },
    ],
    editorial: {
      label: "The Weekend Routine",
      sub: "Explore the current edit",
      href: "/collection/weekend-edit",
    },
  },
  {
    label: "Collections",
    href: "/collection",
    groups: [
      {
        heading: "Featured Edits",
        links: [
          { label: "The Weekend Routine", href: "/collection/weekend-edit" },
          { label: "After Dark", href: "/collection/after-dark" },
          { label: "Everyday Essentials", href: "/collection/essentials" },
          { label: "Streetwear", href: "/collection/streetwear" },
        ],
      },
      {
        heading: "Discover",
        links: [
          { label: "All Collections", href: "/shop" },
          { label: "New Arrivals", href: "/collection/new-arrivals" },
          { label: "Featured Picks", href: "/shop?sort=featured" },
        ],
      },
    ],
  },
  {
    label: "Blog",
    href: "/journal",
  },
];

// ── Mobile Drawer Navigation Sections ───────────────────────────────────────
export type MobileNavSection = {
  heading?: string;
  links: NavLink[];
};

export const MOBILE_NAV_SECTIONS: MobileNavSection[] = [
  {
    heading: undefined, // Primary — no heading
    links: [
      { label: "New In", href: "/collection/new-arrivals" },
      { label: "Shop", href: "/shop" },
      { label: "Collections", href: "/shop" },
      { label: "Blog", href: "/journal" },
    ],
  },
  {
    heading: "Shop Categories",
    links: [
      { label: "T-Shirts", href: "/shop?category=t-shirts" },
      { label: "Polos", href: "/shop?category=polos" },
      { label: "Shirts", href: "/shop?category=shirts" },
      { label: "Denim", href: "/shop?category=denim" },
      { label: "Trousers", href: "/shop?category=trousers" },
      { label: "Joggers", href: "/shop?category=joggers" },
      { label: "Shorts", href: "/shop?category=shorts" },
      { label: "Knitwear", href: "/shop?category=knitwear" },
      { label: "Outerwear", href: "/shop?category=outerwear" },
      { label: "Accessories", href: "/shop?category=accessories" },
    ],
  },
  {
    heading: "Discover",
    links: [
      { label: "New Arrivals", href: "/collection/new-arrivals" },
      { label: "Featured Picks", href: "/shop?sort=featured" },
      { label: "The Weekend Routine", href: "/collection/weekend-edit" },
      { label: "After Dark", href: "/collection/after-dark" },
    ],
  },
  {
    heading: "Information",
    links: [
      { label: "About", href: "/about" },
      { label: "Support", href: "/support" },
    ],
  },
];
