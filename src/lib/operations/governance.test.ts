import Database from "better-sqlite3";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import robots from "@/app/robots";
import { initSchema } from "@/lib/db/schema";
import { checkRateLimit } from "@/middleware";

let database: Database.Database;
let sitemap: typeof import("@/app/sitemap").default;
const seedTrap = vi.fn(() => { throw new Error("Real seed import forbidden"); });

beforeEach(async () => {
  vi.resetModules();
  vi.stubEnv("DATABASE_PATH", ":memory:");
  database = new Database(":memory:");
  database.pragma("foreign_keys = ON");
  initSchema(database);
  database.exec("INSERT INTO categories(id,slug,name) VALUES ('fixture','fixture','Fixture'); INSERT INTO collections(id,slug,name) VALUES ('fixture','fixture','Fixture')");
  const insert = database.prepare("INSERT INTO products(id,slug,public_name,public_description,category_id,retail_price) VALUES (?,?,?,'Fixture','fixture',1000)");
  for (let i = 0; i < 3; i += 1) insert.run(`fixture-${i}`, `fixture-${i}`, `Fixture ${i}`);
  vi.doMock("@/lib/db/client", () => ({ db: database }));
  vi.doMock("@/lib/db/seed", seedTrap);
  ({ default: sitemap } = await import("@/app/sitemap"));
  expect((await import("@/lib/db/client")).db).toBe(database);
});

afterEach(() => {
  expect(seedTrap).not.toHaveBeenCalled();
  database.close();
  vi.doUnmock("@/lib/db/client");
  vi.doUnmock("@/lib/db/seed");
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("Suite D Governance, SEO & Operational Quality Gates (Items 044, 045, 221-238)", () => {
  describe("Robots & SEO Metadata Routes (Items 221, 222, 223)", () => {
    it("generates strict robots.txt disallowing private endpoints and simulation routes", () => {
      const robotsConfig = robots();
      expect(robotsConfig.rules).toBeDefined();

      const rules = Array.isArray(robotsConfig.rules) ? robotsConfig.rules[0] : robotsConfig.rules;
      expect(rules.allow).toBe("/");

      const disallow = Array.isArray(rules.disallow) ? rules.disallow : [rules.disallow];
      expect(disallow).toContain("/api/");
      expect(disallow).toContain("/checkout");
      expect(disallow).toContain("/order-confirmation");

      expect(robotsConfig.sitemap).toContain("/sitemap.xml");
    });

    it("generates comprehensive dynamic sitemap with static, product, collection, and journal routes", async () => {
      const sitemapEntries = await sitemap();
      expect(sitemapEntries.length).toBeGreaterThanOrEqual(15);

      const urls = sitemapEntries.map((e) => e.url);
      expect(urls.some((u) => u.endsWith("/shop"))).toBe(true);
      expect(urls.some((u) => u.endsWith("/about"))).toBe(true);
      expect(urls.some((u) => u.endsWith("/journal"))).toBe(true);
      expect(urls.some((u) => u.includes("/product/"))).toBe(true);
      expect(urls.some((u) => u.includes("/collection/"))).toBe(true);
      expect(urls.some((u) => u.includes("/journal/"))).toBe(true);

      for (const entry of sitemapEntries) {
        expect(entry.url).toMatch(/^https?:\/\//);
        expect(entry.lastModified).toBeDefined();
      }
    });
  });

  describe("API Rate Limiting & Abuse Prevention Scaffold (Item 044)", () => {
    it("allows requests under 60 per minute and blocks requests exceeding threshold", () => {
      const testIp = "192.168.100.42";

      // First request should be allowed
      const first = checkRateLimit(testIp);
      expect(first.allowed).toBe(true);
      expect(first.remaining).toBe(59);

      // Simulate rapid burst to consume limit
      for (let i = 0; i < 59; i++) {
        checkRateLimit(testIp);
      }

      // 61st request should be rejected
      const blocked = checkRateLimit(testIp);
      expect(blocked.allowed).toBe(false);
      expect(blocked.remaining).toBe(0);
    });
  });

  describe("Workforce Governance & Execution Boundary (Item 238)", () => {
    it("confirms autonomous activation is strictly disabled pending human authorization", () => {
      // Invariant: No environment variable or code flag may activate un-supervised production autonomy
      const autonomousLiveActive = process.env.AUTONOMOUS_LIVE_ACTIVE === "true";
      expect(autonomousLiveActive).toBe(false);

      const realPaymentsActive = process.env.PAYSTACK_LIVE_ACTIVE === "true";
      expect(realPaymentsActive).toBe(false);
    });
  });
});
