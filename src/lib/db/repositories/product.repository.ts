import { db } from "../client";
import type { PublicProduct, ProductCategory, Collection, ProductAvailability } from "@/types/commerce";

export interface ProductFilters {
  category?: string;
  collection?: string;
  size?: string;
  color?: string;
  minPrice?: number;
  maxPrice?: number;
  availability?: string;
  search?: string;
  searchMode?: "pattern" | "literal";
  sort?: string;
  page?: number;
  limit?: number;
  featured?: boolean;
  newArrival?: boolean;
  bestseller?: boolean;
}

interface RawProductRow {
  id: string;
  slug: string;
  public_name: string;
  public_description: string;
  public_details: string | null;
  category_id: string;
  category_slug: string | null;
  retail_price: number;
  compare_at_price: number | null;
  currency: string;
  availability: string;
  tags_json: string;
  featured: number;
  new_arrival: number;
  bestseller: number;
}

interface RawImageRow {
  id: string;
  product_id: string;
  url: string;
  alt_text: string;
  width: number | null;
  height: number | null;
  display_order: number;
}

interface RawVariantRow {
  id: string;
  product_id: string;
  name: string;
  sku: string;
  price: number | null;
  availability: string;
  options_json: string;
}

export class ProductRepository {
  private mapRowToPublicProduct(
    row: RawProductRow,
    images: RawImageRow[],
    variants: RawVariantRow[],
    collectionSlugs: string[]
  ): PublicProduct {
    return {
      id: row.id,
      slug: row.slug,
      publicName: row.public_name,
      publicDescription: row.public_description,
      publicDetails: row.public_details || undefined,
      category: row.category_slug || row.category_id,
      collections: collectionSlugs,
      images: images.map((img) => ({
        id: img.id,
        url: img.url,
        altText: img.alt_text,
        width: img.width || undefined,
        height: img.height || undefined,
      })),
      variants: variants.map((v) => ({
        id: v.id,
        name: v.name,
        sku: v.sku,
        price: v.price ?? undefined,
        availability: v.availability as ProductAvailability,
        options: JSON.parse(v.options_json || "{}"),
      })),
      retailPrice: row.retail_price,
      compareAtPrice: row.compare_at_price || undefined,
      currency: "NGN",
      availability: row.availability as ProductAvailability,
      tags: JSON.parse(row.tags_json || "[]"),
      featured: row.featured === 1,
      newArrival: row.new_arrival === 1,
      bestseller: row.bestseller === 1,
    };
  }

  private fetchProductRelations(productId: string): {
    images: RawImageRow[];
    variants: RawVariantRow[];
    collectionSlugs: string[];
  } {
    const images = db
      .prepare(`
        SELECT id, product_id, url, alt_text, width, height, display_order
        FROM product_images
        WHERE product_id = ?
        ORDER BY display_order ASC
      `)
      .all(productId) as RawImageRow[];

    const variants = db
      .prepare(`
        SELECT id, product_id, name, sku, price, availability, options_json
        FROM product_variants
        WHERE product_id = ?
      `)
      .all(productId) as RawVariantRow[];

    const collections = db
      .prepare(`
        SELECT c.slug
        FROM product_collections pc
        JOIN collections c ON pc.collection_id = c.id
        WHERE pc.product_id = ?
      `)
      .all(productId) as { slug: string }[];

    return {
      images,
      variants,
      collectionSlugs: collections.map((c) => c.slug),
    };
  }

  public findAll(filters: ProductFilters = {}): { products: PublicProduct[]; total: number } {
    let baseSql = `
      FROM products p
      LEFT JOIN categories cat ON p.category_id = cat.id
      WHERE 1=1
    `;
    const params: (string | number)[] = [];

    if (filters.category) {
      baseSql += ` AND (cat.slug = ? OR p.category_id = ?)`;
      params.push(filters.category, filters.category);
    }

    if (filters.collection) {
      baseSql += ` AND p.id IN (
        SELECT pc.product_id
        FROM product_collections pc
        JOIN collections col ON pc.collection_id = col.id
        WHERE col.slug = ? OR col.id = ?
      )`;
      params.push(filters.collection, filters.collection);
    }

    if (filters.size) {
      baseSql += ` AND p.id IN (
        SELECT product_id
        FROM product_variants
        WHERE json_extract(options_json, '$.size') = ?
      )`;
      params.push(filters.size);
    }

    if (filters.color) {
      baseSql += ` AND p.id IN (
        SELECT product_id
        FROM product_variants
        WHERE json_extract(options_json, '$.color') LIKE ?
      )`;
      params.push(`%${filters.color}%`);
    }

    if (filters.minPrice !== undefined) {
      baseSql += ` AND p.retail_price >= ?`;
      params.push(filters.minPrice);
    }

    if (filters.maxPrice !== undefined) {
      baseSql += ` AND p.retail_price <= ?`;
      params.push(filters.maxPrice);
    }

    if (filters.availability) {
      baseSql += ` AND p.availability = ?`;
      params.push(filters.availability);
    }

    if (filters.search) {
      // Only literal mode introduces an ESCAPE clause; default LIKE retains
      // its existing wildcard and backslash semantics for other callers.
      const escapeClause = filters.searchMode === "literal" ? " ESCAPE '\\'" : "";
      // Only valid JSON arrays participate in literal tag matching. A malformed
      // tag field on an unrelated legacy row must not break the count query.
      const tagPredicate = filters.searchMode === "literal"
        ? `EXISTS (
          SELECT 1 FROM json_each(CASE WHEN json_valid(p.tags_json) THEN
            CASE WHEN json_type(p.tags_json) = 'array' THEN p.tags_json ELSE '[]' END
            ELSE '[]' END) search_tag
          WHERE search_tag.type = 'text' AND search_tag.value LIKE ?${escapeClause}
        )`
        : "p.tags_json LIKE ?";
      baseSql += ` AND (
        p.public_name LIKE ?${escapeClause} OR p.public_description LIKE ?${escapeClause} OR ${tagPredicate} OR cat.slug LIKE ?${escapeClause} OR EXISTS (
          SELECT 1 FROM product_collections search_pc
          JOIN collections search_col ON search_col.id = search_pc.collection_id
          WHERE search_pc.product_id = p.id AND search_col.slug LIKE ?${escapeClause}
        )
      )`;
      const search = filters.searchMode === "literal"
        ? filters.search.replace(/[\\%_]/g, "\\$&")
        : filters.search;
      const searchPattern = `%${search}%`;
      params.push(searchPattern, searchPattern, searchPattern, searchPattern, searchPattern);
    }

    if (filters.featured !== undefined) {
      baseSql += ` AND p.featured = ?`;
      params.push(filters.featured ? 1 : 0);
    }

    if (filters.newArrival !== undefined) {
      baseSql += ` AND p.new_arrival = ?`;
      params.push(filters.newArrival ? 1 : 0);
    }

    if (filters.bestseller !== undefined) {
      baseSql += ` AND p.bestseller = ?`;
      params.push(filters.bestseller ? 1 : 0);
    }


    // Total Count
    const countSql = `SELECT COUNT(DISTINCT p.id) as total ${baseSql}`;
    const countRow = db.prepare(countSql).get(...params) as { total: number };
    const total = countRow ? countRow.total : 0;

    // Sorting
    let orderBySql = " ORDER BY p.created_at DESC";
    if (filters.sort === "price_asc") {
      orderBySql = " ORDER BY p.retail_price ASC";
    } else if (filters.sort === "price_desc") {
      orderBySql = " ORDER BY p.retail_price DESC";
    } else if (filters.sort === "bestselling") {
      orderBySql = " ORDER BY p.bestseller DESC, p.created_at DESC";
    } else if (filters.sort === "newest") {
      orderBySql = " ORDER BY p.new_arrival DESC, p.created_at DESC";
    }

    // Pagination
    const page = Math.max(1, filters.page || 1);
    const limit = Math.max(1, Math.min(100, filters.limit || 12));
    const offset = (page - 1) * limit;

    const selectSql = `
      SELECT DISTINCT
        p.id, p.slug, p.public_name, p.public_description, p.public_details,
        p.category_id, cat.slug as category_slug, p.retail_price, p.compare_at_price,
        p.currency, p.availability, p.tags_json, p.featured, p.new_arrival, p.bestseller
      ${baseSql}
      ${orderBySql}
      LIMIT ? OFFSET ?
    `;

    const productRows = db.prepare(selectSql).all(...params, limit, offset) as RawProductRow[];

    const products: PublicProduct[] = productRows.map((row) => {
      const { images, variants, collectionSlugs } = this.fetchProductRelations(row.id);
      return this.mapRowToPublicProduct(row, images, variants, collectionSlugs);
    });

    return { products, total };
  }

  public findBySlug(slug: string): PublicProduct | null {
    const row = db
      .prepare(`
        SELECT
          p.id, p.slug, p.public_name, p.public_description, p.public_details,
          p.category_id, cat.slug as category_slug, p.retail_price, p.compare_at_price,
          p.currency, p.availability, p.tags_json, p.featured, p.new_arrival, p.bestseller
        FROM products p
        LEFT JOIN categories cat ON p.category_id = cat.id
        WHERE p.slug = ?
      `)
      .get(slug) as RawProductRow | undefined;

    if (!row) return null;

    const { images, variants, collectionSlugs } = this.fetchProductRelations(row.id);
    return this.mapRowToPublicProduct(row, images, variants, collectionSlugs);
  }

  public findById(id: string): PublicProduct | null {
    const row = db
      .prepare(`
        SELECT
          p.id, p.slug, p.public_name, p.public_description, p.public_details,
          p.category_id, cat.slug as category_slug, p.retail_price, p.compare_at_price,
          p.currency, p.availability, p.tags_json, p.featured, p.new_arrival, p.bestseller
        FROM products p
        LEFT JOIN categories cat ON p.category_id = cat.id
        WHERE p.id = ?
      `)
      .get(id) as RawProductRow | undefined;

    if (!row) return null;

    const { images, variants, collectionSlugs } = this.fetchProductRelations(row.id);
    return this.mapRowToPublicProduct(row, images, variants, collectionSlugs);
  }

  public findAllCategories(): (ProductCategory & { productCount: number })[] {
    const rows = db
      .prepare(`
        SELECT
          c.id, c.slug, c.name, c.description,
          COUNT(p.id) as product_count
        FROM categories c
        LEFT JOIN products p ON c.id = p.category_id
        GROUP BY c.id
        ORDER BY c.name ASC
      `)
      .all() as { id: string; slug: string; name: string; description: string | null; product_count: number }[];

    return rows.map((r) => ({
      id: r.id,
      slug: r.slug,
      name: r.name,
      description: r.description || undefined,
      productCount: r.product_count,
    }));
  }

  public findAllCollections(): (Collection & { productCount: number })[] {
    const rows = db
      .prepare(`
        SELECT
          col.id, col.slug, col.name, col.description, col.featured_image_json,
          COUNT(pc.product_id) as product_count
        FROM collections col
        LEFT JOIN product_collections pc ON col.id = pc.collection_id
        GROUP BY col.id
        ORDER BY col.name ASC
      `)
      .all() as { id: string; slug: string; name: string; description: string | null; featured_image_json: string | null; product_count: number }[];

    return rows.map((r) => ({
      id: r.id,
      slug: r.slug,
      name: r.name,
      description: r.description || undefined,
      featuredImage: r.featured_image_json ? JSON.parse(r.featured_image_json) : undefined,
      productCount: r.product_count,
    }));
  }
}
