export interface HomepageTrustItem {
  iconName: "ShieldCheck" | "RefreshCw" | "MessageSquare" | "Truck";
  title: string;
  description: string;
}

export const HOMEPAGE_TRUST_ITEMS: HomepageTrustItem[] = [
  {
    iconName: "ShieldCheck",
    title: "Local Beta",
    description: "Browse a concept catalogue in a local functional beta.",
  },
  {
    iconName: "RefreshCw",
    title: "Simulated Checkout",
    description: "The checkout is a local simulation; no real payment is collected.",
  },
  {
    iconName: "MessageSquare",
    title: "Seeded Product Data",
    description: "Products, prices, stock states, and badges are illustrative beta data.",
  },
  {
    iconName: "Truck",
    title: "No Fulfilment",
    description: "Delivery, exchanges, and customer support are not operational yet.",
  },
];
