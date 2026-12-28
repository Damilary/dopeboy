export interface HomepageCollection {
  title: string;
  description: string;
  ctaLabel: string;
  href: string;
  image: string;
  alt: string;
}

export const HOMEPAGE_COLLECTIONS: HomepageCollection[] = [
  {
    title: "Weekend Routine",
    description: "High-comfort heavyweight essentials, relaxed denim, and versatile layers for your off-duty wardrobe.",
    ctaLabel: "Shop The Edit",
    href: "/collection/weekend-edit",
    image: "https://images.unsplash.com/photo-1549298916-b41d501d3772?w=900&q=85&auto=format&fit=crop",
    alt: "Dopeboy footwear and folded essential wear layout",
  },
  {
    title: "After Dark",
    description: "Evening-ready silhouettes designed for fluid movement and confident low-light styling.",
    ctaLabel: "Explore Collection",
    href: "/collection/after-dark",
    image: "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?w=900&q=85&auto=format&fit=crop",
    alt: "Editorial black garment structure in dark lighting",
  },
  {
    title: "Everyday Essentials",
    description: "Heavyweight premium cotton t-shirts and fleece crafted for daily utility and longevity.",
    ctaLabel: "Explore Essentials",
    href: "/shop?category=t-shirts",
    image: "https://images.unsplash.com/photo-1509281373149-e957c6296406?w=900&q=85&auto=format&fit=crop",
    alt: "Minimalist stacked premium cotton basic shirts",
  },
  {
    title: "Street Uniform",
    description: "Oversized hoodies, heavy joggers, and drop-shoulder silhouettes designed for relaxed posture.",
    ctaLabel: "View Uniforms",
    href: "/collection/streetwear",
    image: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=900&q=85&auto=format&fit=crop",
    alt: "Dopeboy streetwear uniform hoodies and joggers on concrete background",
  },
];
