export type HomepageMerchandisingMode = {
  value: "featured" | "new-arrivals" | "best-sellers" | "restocked";
  label: string;
  enabled: boolean;
  query: {
    featured?: boolean;
    newArrival?: boolean;
    bestseller?: boolean;
    restocked?: boolean;
    sort?: string;
  };
  viewAllHref: string;
};

export type HomepageMerchandisingSection = {
  id: string;
  eyebrow?: string;
  title: string;
  description?: string;
  modes: HomepageMerchandisingMode[];
  defaultMode: HomepageMerchandisingMode["value"];
  productLimit: {
    mobile: number;
    tablet: number;
    desktop: number;
  };
  viewAll: {
    label: string;
    href: string;
  };
};

// Data Contract defining the public homepage configuration
export const HOMEPAGE_MERCHANDISING: HomepageMerchandisingSection = {
  id: "homepage-merchandising-01",
  eyebrow: "The Selection",
  title: "Featured Now",
  description: "A considered selection from the latest Dopeboy catalogue.",
  defaultMode: "featured",
  productLimit: {
    mobile: 4,
    tablet: 6,
    desktop: 8,
  },
  viewAll: {
    label: "View All Products",
    href: "/shop",
  },
  modes: [
    {
      value: "featured",
      label: "Featured",
      enabled: true,
      // The server already supplies the curated homepage union. Do not apply a
      // second flag filter when the concept catalogue has no `featured` rows.
      query: {},
      viewAllHref: "/shop",
    },
    {
      value: "new-arrivals",
      label: "New In",
      enabled: true,
      query: { newArrival: true },
      viewAllHref: "/collection/new-arrivals",
    },
    {
      value: "best-sellers",
      label: "Concept Picks",
      enabled: true,
      query: { bestseller: true },
      viewAllHref: "/shop",
    },
    // Omitted 'Restocked' for now as it may lack backend support, satisfying the "no empty tabs" rule.
  ],
};
