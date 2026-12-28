import { db } from "./client";
import { initSchema } from "./schema";
import { CATEGORIES, COLLECTIONS, PRODUCTS } from "../catalog/data";
import { INTERNAL_PRODUCT_METADATA } from "../catalog/internal-data";

export function seedDatabase(): void {
  initSchema(db);

  // Wrap seeding in a transaction for atomicity and speed
  const seedTx = db.transaction(() => {
    // 1. Seed Categories
    const insertCategory = db.prepare(`
      INSERT OR REPLACE INTO categories (id, slug, name, description)
      VALUES (?, ?, ?, ?)
    `);
    for (const cat of CATEGORIES) {
      insertCategory.run(cat.id, cat.slug, cat.name, cat.description || null);
    }

    // 2. Seed Collections
    const insertCollection = db.prepare(`
      INSERT OR REPLACE INTO collections (id, slug, name, description, featured_image_json)
      VALUES (?, ?, ?, ?, ?)
    `);
    for (const col of COLLECTIONS) {
      const featImgJson = col.featuredImage ? JSON.stringify(col.featuredImage) : null;
      insertCollection.run(col.id, col.slug, col.name, col.description || null, featImgJson);
    }

    // 3. Seed Products, Product Images, Product Variants, Product Collections
    const insertProduct = db.prepare(`
      INSERT OR REPLACE INTO products (
        id, slug, public_name, public_description, public_details,
        category_id, retail_price, compare_at_price, currency, availability,
        tags_json, featured, new_arrival, bestseller,
        vendor_id, vendor_cost, source_reference, margin, ingestion_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertImage = db.prepare(`
      INSERT OR REPLACE INTO product_images (
        id, product_id, url, alt_text, width, height, display_order
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const insertVariant = db.prepare(`
      INSERT OR REPLACE INTO product_variants (
        id, product_id, name, sku, price, availability, options_json
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    const insertProductCollection = db.prepare(`
      INSERT OR REPLACE INTO product_collections (product_id, collection_id)
      VALUES (?, ?)
    `);

    // Build Category and Collection slug-to-id lookups
    const categorySlugToIdMap = new Map<string, string>();
    for (const cat of CATEGORIES) {
      categorySlugToIdMap.set(cat.slug, cat.id);
    }

    const collectionSlugToIdMap = new Map<string, string>();
    for (const col of COLLECTIONS) {
      collectionSlugToIdMap.set(col.slug, col.id);
    }

    for (const product of PRODUCTS) {
      const categoryId = categorySlugToIdMap.get(product.category) || product.category;
      const internal = INTERNAL_PRODUCT_METADATA[product.id];

      insertProduct.run(
        product.id,
        product.slug,
        product.publicName,
        product.publicDescription,
        product.publicDetails || null,
        categoryId,
        product.retailPrice,
        product.compareAtPrice || null,
        product.currency || "NGN",
        product.availability,
        JSON.stringify(product.tags || []),
        product.featured ? 1 : 0,
        product.newArrival ? 1 : 0,
        product.bestseller ? 1 : 0,
        internal?.vendorId || null,
        internal?.vendorCost || null,
        internal?.sourceReference || null,
        internal?.margin || null,
        internal?.ingestionStatus || "active"
      );

      // Images
      if (product.images && product.images.length > 0) {
        product.images.forEach((img, idx) => {
          insertImage.run(
            img.id,
            product.id,
            img.url,
            img.altText,
            img.width || null,
            img.height || null,
            idx
          );
        });
      }

      // Variants
      if (product.variants && product.variants.length > 0) {
        for (const v of product.variants) {
          insertVariant.run(
            v.id,
            product.id,
            v.name,
            v.sku,
            v.price || null,
            v.availability,
            JSON.stringify(v.options || {})
          );
        }
      }

      // Collections
      if (product.collections && product.collections.length > 0) {
        for (const colSlug of product.collections) {
          const colId = collectionSlugToIdMap.get(colSlug) || colSlug;
          insertProductCollection.run(product.id, colId);
        }
      }
    }
  });

  seedTx();
}

export function ensureDatabaseSeeded(): void {
  const countRow = db.prepare("SELECT COUNT(*) as count FROM products").get() as { count: number };
  if (!countRow || countRow.count === 0) {
    seedDatabase();
  }
}

// Allow CLI execution if called directly
if (require.main === module) {
  console.log("Seeding database...");
  seedDatabase();
  console.log("Database successfully seeded.");
}
