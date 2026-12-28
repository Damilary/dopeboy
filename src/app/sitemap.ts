import type { MetadataRoute } from "next";
import { getProducts, getCollections } from "@/lib/catalog";

const JOURNAL_SLUGS = [
  "building-a-wardrobe-with-intention",
  "the-quiet-radiance-drop",
  "why-streetwear-grew-up",
  "the-anatomy-of-a-heavyweight-tee",
  "after-hours-editorial-notes",
  "the-case-for-quality-over-quantity",
];

/**
 * Generates dynamic sitemap.xml for public DOPEBOY routes (Item 223).
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // A public hostname is an explicit deployment input. The fallback is the
  // registered local beta URL and must not be mistaken for a production domain.
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://127.0.0.1:4351";
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}`, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${baseUrl}/shop`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${baseUrl}/support`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/journal`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
  ];

  const products = await getProducts();
  const slugs = new Set(products.map((product) => product.slug));
  const productRoutes: MetadataRoute.Sitemap = [...slugs].map((slug) => ({
    url: `${baseUrl}/product/${encodeURIComponent(slug)}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const collectionRoutes: MetadataRoute.Sitemap = (await getCollections()).map((collection) => ({
    url: `${baseUrl}/collection/${encodeURIComponent(collection.slug)}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  const journalRoutes: MetadataRoute.Sitemap = JOURNAL_SLUGS.map((slug) => ({
    url: `${baseUrl}/journal/${slug}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  return [...staticRoutes, ...collectionRoutes, ...productRoutes, ...journalRoutes];
}
