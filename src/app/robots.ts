import type { MetadataRoute } from "next";

/**
 * Generates robots.txt configuration for DOPEBOY storefront (Item 222).
 * Disallows private API endpoints and sensitive simulation checkout routes.
 */
export default function robots(): MetadataRoute.Robots {
  // A public hostname is an explicit deployment input. The fallback is the
  // registered local beta URL and must not be mistaken for a production domain.
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://127.0.0.1:4351";

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/checkout",
        "/order-confirmation",
        "/admin",
        "/_next/",
      ],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
