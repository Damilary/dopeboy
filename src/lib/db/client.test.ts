import { afterEach, describe, expect, it, vi } from "vitest";
import Database from "better-sqlite3";
import { initSchema, ORDER_PRESERVATION_TRIGGER_SQL } from "./schema";

const seed = vi.hoisted(() => vi.fn());
vi.mock("./seed", () => ({ ensureDatabaseSeeded: seed }));

describe("database query logging", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    vi.resetModules();
    Reflect.deleteProperty(globalThis, "sqliteDb");
    seed.mockClear();
    vi.doUnmock("./schema");
    vi.doUnmock("better-sqlite3");
  });

  it("initializes a cached handle before exporting and reuses it", async () => {
    const cached = new Database(":memory:");
    Reflect.set(globalThis, "sqliteDb", cached);
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("DATABASE_PATH", ":memory:");
    const { db } = await import("./client");
    expect(db).toBe(cached);
    expect(cached.prepare("SELECT sql FROM sqlite_master WHERE name = ?").get("altri_order_delete_preservation_guard")).toBeDefined();
    expect(seed).toHaveBeenCalledOnce();
    cached.close();
  });

  it("revalidates an already-ready cached handle before seeding without opening another", async () => {
    const cached = new Database(":memory:");
    initSchema(cached);
    const expected = ORDER_PRESERVATION_TRIGGER_SQL.replace(" IF NOT EXISTS", "").replace(/;$/, "");
    const readTrigger = () => (cached.prepare("SELECT sql FROM sqlite_master WHERE type='trigger' AND name=?")
      .get("altri_order_delete_preservation_guard") as { sql: string }).sql;
    expect(readTrigger()).toBe(expected);
    const events: string[] = [];
    const verify = vi.fn((handle: Database.Database) => {
      expect(handle).toBe(cached);
      events.push("init");
      initSchema(handle);
      expect(readTrigger()).toBe(expected);
    });
    const newConnection = vi.fn(() => { throw new Error("Unexpected database constructor"); });
    vi.doMock("./schema", () => ({ initSchema: verify }));
    vi.doMock("better-sqlite3", () => ({ default: newConnection }));
    seed.mockImplementation(() => { events.push("seed"); expect(readTrigger()).toBe(expected); });
    Reflect.set(globalThis, "sqliteDb", cached);
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("DATABASE_PATH", ":memory:");
    try {
      const { db } = await import("./client");
      expect(db).toBe(cached);
      expect(verify).toHaveBeenCalledOnce();
      expect(newConnection).not.toHaveBeenCalled();
      expect(seed).toHaveBeenCalledOnce();
      expect(events).toEqual(["init", "seed"]);
      expect(readTrigger()).toBe(expected);
    } finally {
      cached.close();
      seed.mockReset();
    }
  });

  it("rejects a cached conflicting trigger without closing or seeding it", async () => {
    const cached = new Database(":memory:");
    initSchema(cached);
    cached.exec("DROP TRIGGER altri_order_delete_preservation_guard; CREATE TRIGGER altri_order_delete_preservation_guard BEFORE DELETE ON orders BEGIN SELECT 1; END;");
    Reflect.set(globalThis, "sqliteDb", cached);
    vi.stubEnv("DATABASE_PATH", ":memory:");
    await expect(import("./client")).rejects.toThrow("ORDER_PRESERVATION_GUARD_CONFLICT");
    expect(seed).not.toHaveBeenCalled();
    expect(cached.open).toBe(true);
    expect(cached.prepare("SELECT 1 AS n").get()).toEqual({ n: 1 });
    cached.close();
  });

  it("rejects busy initialization and closes the newly owned handle", async () => {
    let opened: Database.Database | undefined;
    vi.stubEnv("DATABASE_PATH", ":memory:");
    vi.doMock("better-sqlite3", () => ({ default: new Proxy(Database, {
      construct(target, _args, newTarget) {
        const instance = Reflect.construct(target, [":memory:"], newTarget) as Database.Database;
        opened = instance;
        return instance;
      },
    }) }));
    vi.doMock("./schema", () => ({ initSchema: () => { throw Object.assign(new Error("busy"), { code: "SQLITE_BUSY" }); } }));
    await expect(import("./client")).rejects.toThrow("busy");
    expect(opened?.open).toBe(false);
    expect(seed).not.toHaveBeenCalled();
    expect(Reflect.get(globalThis, "sqliteDb")).toBeUndefined();
  });

  it("does not write SQL or bound values to development logs", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("DATABASE_PATH", ":memory:");
    Reflect.deleteProperty(globalThis, "sqliteDb");
    const log = vi.spyOn(console, "log");

    const { db } = await import("./client");
    db.prepare("SELECT ?").get("buyer@example.test");

    expect(log).not.toHaveBeenCalled();
    db.close();
  });
});
