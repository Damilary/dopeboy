import type Database from "better-sqlite3";

export const INIT_SCHEMA_SQL = `
-- Additive, retained operation history. No TTL or destructive down migration.
CREATE TABLE IF NOT EXISTS commerce_operations (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  intent_key TEXT NOT NULL,
  payload_version INTEGER NOT NULL CHECK(payload_version > 0),
  payload_digest TEXT NOT NULL CHECK(length(payload_digest) = 64),
  state TEXT NOT NULL CHECK(state IN ('claimed', 'completed')) DEFAULT 'claimed',
  result_id TEXT,
  revision INTEGER NOT NULL DEFAULT 0 CHECK(revision >= 0),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(store_id, actor_id, intent_key),
  CHECK((state = 'claimed' AND result_id IS NULL) OR (state = 'completed' AND result_id IS NOT NULL))
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT
);

CREATE TABLE IF NOT EXISTS collections (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  featured_image_json TEXT
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  public_name TEXT NOT NULL,
  public_description TEXT NOT NULL,
  public_details TEXT,
  category_id TEXT NOT NULL,
  retail_price INTEGER NOT NULL,
  compare_at_price INTEGER,
  currency TEXT NOT NULL DEFAULT 'NGN',
  availability TEXT NOT NULL DEFAULT 'in_stock',
  tags_json TEXT NOT NULL DEFAULT '[]',
  featured INTEGER NOT NULL DEFAULT 0,
  new_arrival INTEGER NOT NULL DEFAULT 0,
  bestseller INTEGER NOT NULL DEFAULT 0,
  vendor_id TEXT,
  vendor_cost INTEGER,
  source_reference TEXT,
  margin INTEGER,
  ingestion_status TEXT DEFAULT 'active',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS product_images (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL,
  url TEXT NOT NULL,
  alt_text TEXT NOT NULL,
  width INTEGER,
  height INTEGER,
  display_order INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS product_variants (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL,
  name TEXT NOT NULL,
  sku TEXT UNIQUE NOT NULL,
  price INTEGER,
  availability TEXT NOT NULL DEFAULT 'in_stock',
  options_json TEXT NOT NULL DEFAULT '{}',
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS product_collections (
  product_id TEXT NOT NULL,
  collection_id TEXT NOT NULL,
  PRIMARY KEY (product_id, collection_id),
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (collection_id) REFERENCES collections(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS carts (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS cart_items (
  id TEXT PRIMARY KEY,
  cart_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  variant_id TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (cart_id) REFERENCES carts(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE CASCADE,
  UNIQUE(cart_id, variant_id)
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  order_number TEXT UNIQUE NOT NULL,
  cart_id TEXT,
  customer_id TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_first_name TEXT,
  customer_last_name TEXT,
  customer_phone TEXT,
  shipping_address_json TEXT NOT NULL,
  subtotal INTEGER NOT NULL,
  total INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'NGN',
  status TEXT NOT NULL DEFAULT 'pending',
  payment_status TEXT NOT NULL DEFAULT 'pending',
  payment_reference TEXT,
  order_access_token_hash TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  variant_id TEXT NOT NULL,
  product_name TEXT NOT NULL,
  variant_sku TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  unit_price INTEGER NOT NULL,
  total_price INTEGER NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS payment_records (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL,
  reference TEXT UNIQUE NOT NULL,
  amount_in_kobo INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'NGN',
  status TEXT NOT NULL DEFAULT 'pending',
  gateway_response TEXT,
  paid_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS customers (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  first_name TEXT,
  last_name TEXT,
  phone TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS customer_addresses (
  id TEXT PRIMARY KEY,
  customer_id TEXT NOT NULL,
  address_line1 TEXT NOT NULL,
  address_line2 TEXT,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  postal_code TEXT,
  country TEXT NOT NULL DEFAULT 'Nigeria',
  is_default INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS inventory_reservations (
  id TEXT PRIMARY KEY,
  variant_id TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  cart_id TEXT,
  order_id TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS restock_subscriptions (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL,
  variant_id TEXT,
  email TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS preorders (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL,
  variant_id TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  deposit_amount INTEGER NOT NULL DEFAULT 0,
  estimated_shipping_date TEXT,
  status TEXT NOT NULL DEFAULT 'reserved',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS checkout_channel_requests (
  id TEXT PRIMARY KEY,
  store TEXT NOT NULL CHECK (store IN ('dopeboy', 'altri')),
  owner_hash TEXT NOT NULL,
  intent TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('whatsapp', 'paystack')),
  lines TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK (amount >= 0),
  checkout_url TEXT,
  payment_callback_url TEXT,
  whatsapp_message TEXT,
  UNIQUE (store, owner_hash, intent)
);

CREATE TABLE IF NOT EXISTS checkout_test_quotes (
  request_id TEXT PRIMARY KEY REFERENCES checkout_channel_requests(id),
  id TEXT NOT NULL UNIQUE,
  delivery TEXT NOT NULL,
  terms TEXT NOT NULL,
  delivery_minor INTEGER NOT NULL CHECK (delivery_minor >= 0),
  issued_at TEXT NOT NULL DEFAULT (datetime('now')),
  accepted_at TEXT
);

CREATE TABLE IF NOT EXISTS checkout_test_orders (
  id TEXT PRIMARY KEY,
  quote_id TEXT NOT NULL UNIQUE REFERENCES checkout_test_quotes(id),
  total_minor INTEGER NOT NULL CHECK (total_minor >= 0),
  booked_at TEXT NOT NULL DEFAULT (datetime('now')),
  paid_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_slug ON products(slug);
CREATE INDEX IF NOT EXISTS idx_variants_product ON product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_variants_sku ON product_variants(sku);
CREATE INDEX IF NOT EXISTS idx_images_product ON product_images(product_id);
CREATE INDEX IF NOT EXISTS idx_product_collections_collection_id ON product_collections(collection_id);
CREATE INDEX IF NOT EXISTS idx_cart_items_cart ON cart_items(cart_id);
CREATE INDEX IF NOT EXISTS idx_orders_number ON orders(order_number);
CREATE INDEX IF NOT EXISTS idx_orders_reference ON orders(payment_reference);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_payment_records_reference ON payment_records(reference);
CREATE INDEX IF NOT EXISTS idx_payment_records_order_id ON payment_records(order_id);
CREATE INDEX IF NOT EXISTS idx_customers_email ON customers(email);
CREATE INDEX IF NOT EXISTS idx_customer_addresses_customer_id ON customer_addresses(customer_id);
CREATE INDEX IF NOT EXISTS idx_inventory_reservations_variant ON inventory_reservations(variant_id);
CREATE INDEX IF NOT EXISTS idx_inventory_reservations_cart ON inventory_reservations(cart_id);
CREATE INDEX IF NOT EXISTS idx_restock_subscriptions_product ON restock_subscriptions(product_id);
CREATE INDEX IF NOT EXISTS idx_preorders_product ON preorders(product_id);
`;


export const ORDER_PRESERVATION_TRIGGER_SQL = `CREATE TRIGGER IF NOT EXISTS altri_order_delete_preservation_guard
BEFORE DELETE ON orders BEGIN SELECT RAISE(ABORT, 'ORDER_PRESERVATION_REQUIRED'); END;`;
const STORED_ORDER_PRESERVATION_TRIGGER_SQL = ORDER_PRESERVATION_TRIGGER_SQL
  .replace(" IF NOT EXISTS", "")
  .replace(/;$/, "");

// Columns consumed by the current order and payment repositories. This checks
// presence only; it does not certify constraints, types, defaults or history.
const REQUIRED_ORDER_COLUMNS = {
  orders: ["id", "order_number", "cart_id", "customer_id", "customer_email", "customer_first_name", "customer_last_name", "customer_phone", "shipping_address_json", "subtotal", "total", "currency", "status", "payment_status", "payment_reference", "order_access_token_hash", "created_at", "updated_at"],
  order_items: ["id", "order_id", "product_id", "variant_id", "product_name", "variant_sku", "quantity", "unit_price", "total_price"],
  payment_records: ["id", "order_id", "reference", "amount_in_kobo", "currency", "status", "gateway_response", "paid_at", "created_at", "updated_at"],
} as const;

export function initSchema(database: Database.Database): void {
  database.transaction(() => {
    const validateColumns = (allowMissingToken: boolean) => {
      for (const [table, required] of Object.entries(REQUIRED_ORDER_COLUMNS)) {
        const columns = database.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
        if (allowMissingToken && columns.length === 0) continue;
        const names = new Set(columns.map((column) => column.name.toLowerCase()));
        if (required.some((name) => !(allowMissingToken && table === "orders" && name === "order_access_token_hash") && !names.has(name))) {
          throw new Error("ORDER_SCHEMA_INCOMPATIBLE");
        }
      }
    };
    // Check existing tables before CREATE INDEX can fail with a SQLite detail.
    validateColumns(true);
    database.exec(INIT_SCHEMA_SQL);

    // The beta database may predate the access-token column. Keep the local
    // SQLite upgrade additive so existing catalogue/order evidence is retained.
    const orderColumns = database
      .prepare("PRAGMA table_info(orders)")
      .all() as { name: string }[];
    if (!orderColumns.some((column) => column.name.toLowerCase() === "order_access_token_hash")) {
      database.exec("ALTER TABLE orders ADD COLUMN order_access_token_hash TEXT");
    }
    validateColumns(false);
    const checkoutColumns = database.prepare("PRAGMA table_info(checkout_channel_requests)").all() as { name: string }[];
    if (!checkoutColumns.some(column => column.name === "payment_callback_url")) {
      database.exec("ALTER TABLE checkout_channel_requests ADD COLUMN payment_callback_url TEXT");
    }
    if (!checkoutColumns.some(column => column.name === "whatsapp_message")) {
      database.exec("ALTER TABLE checkout_channel_requests ADD COLUMN whatsapp_message TEXT");
    }
    database.exec(ORDER_PRESERVATION_TRIGGER_SQL);
    const trigger = database.prepare("SELECT sql FROM sqlite_master WHERE type = 'trigger' AND name = ?")
      .get("altri_order_delete_preservation_guard") as { sql: string } | undefined;
    if (trigger?.sql !== STORED_ORDER_PRESERVATION_TRIGGER_SQL) {
      throw new Error("ORDER_PRESERVATION_GUARD_CONFLICT");
    }
  }).immediate();
}
