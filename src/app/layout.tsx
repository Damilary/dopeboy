import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import StorefrontShell from "@/components/layout/StorefrontShell";
import { CartProvider } from "@/lib/cart/cartStore";
import { getActiveAnnouncements } from "@/data/site-announcements";

const montserrat = localFont({
  src: "../../node_modules/@fontsource-variable/montserrat/files/montserrat-latin-wght-normal.woff2",
  variable: "--font-montserrat",
  display: "swap",
  weight: "100 900",
});

const cormorant = localFont({
  src: "../../node_modules/@fontsource-variable/cormorant-garamond/files/cormorant-garamond-latin-wght-normal.woff2",
  variable: "--font-cormorant",
  display: "swap",
  weight: "300 700",
});

export const metadata: Metadata = {
  title: { default: "DOPEBOY", template: "%s | DOPEBOY" },
  description:
    "Local functional beta for a premium fashion-commerce concept with a seeded catalogue and simulated checkout.",
  keywords: ["fashion", "streetwear", "premium", "Nigeria", "clothing", "dopeboy"],
  openGraph: {
    type: "website",
    locale: "en_NG",
    siteName: "DOPEBOY",
    title: "DOPEBOY — Fashion Commerce Concept",
    description:
      "Local functional beta with a seeded catalogue and simulated checkout. No real payment or fulfilment is active.",
    images: [
      {
        url: "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=1200&q=85&auto=format&fit=crop",
        width: 1200,
        height: 630,
        alt: "DOPEBOY fashion-commerce concept",
      },
    ],
  },
  robots: { index: false, follow: false },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const announcements = getActiveAnnouncements();

  return (
    <html lang="en" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className={`${montserrat.variable} ${cormorant.variable} antialiased min-h-screen flex flex-col bg-[#FAFAF9] text-[#0C0A09]`}
      >
        <CartProvider>
          {/* StorefrontShell conditionally renders TopShell & Footer on storefront routes, suppressing them on /lab/* routes */}
          <StorefrontShell announcements={announcements}>
            {children}
          </StorefrontShell>
        </CartProvider>
      </body>
    </html>
  );
}
