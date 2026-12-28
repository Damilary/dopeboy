export interface HomepageCategory {
  label: string;
  href: string;
  image?: string;
  isBlack?: boolean;
  isViewAll?: boolean;
}

export const HOMEPAGE_CATEGORIES: HomepageCategory[] = [
  {
    label: "New In",
    href: "/collection/new-arrivals",
    image: "https://images.unsplash.com/photo-1509631179647-0177331693ae?w=300&auto=format&fit=crop&q=80"
  },
  {
    label: "Streetwear",
    href: "/collection/streetwear",
    image: "https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=300&auto=format&fit=crop&q=80"
  },
  {
    label: "Tops",
    href: "/shop?category=t-shirts",
    image: "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=300&auto=format&fit=crop&q=80"
  },
  {
    label: "Bottoms",
    href: "/shop?category=trousers",
    image: "https://images.unsplash.com/photo-1542272604-787c3835535d?w=300&auto=format&fit=crop&q=80"
  },
  {
    label: "Denim",
    href: "/shop?category=denim",
    image: "https://images.unsplash.com/photo-1576995853123-5a10305d93c0?w=300&auto=format&fit=crop&q=80"
  },
  {
    label: "Accessories",
    href: "/shop?category=accessories",
    image: "https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=300&auto=format&fit=crop&q=80"
  },
  {
    label: "Outerwear",
    href: "/shop?category=outerwear",
    image: "https://images.unsplash.com/photo-1600185365483-26d7a4cc7519?w=300&auto=format&fit=crop&q=80"
  },
  {
    label: "Concept Picks",
    href: "/shop?sort=featured",
    isBlack: true
  },
  {
    label: "View All",
    href: "/shop",
    isViewAll: true
  }
];
