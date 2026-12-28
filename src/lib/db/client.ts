import Database from "better-sqlite3";
import path from "path";
import fs from "fs";
import { initSchema } from "./schema";
import { ensureDatabaseSeeded } from "./seed";

const globalForDb = globalThis as unknown as {
  sqliteDb: Database.Database | undefined;
};

const dataDir = path.join(process.cwd(), "data");
if (!process.env.DATABASE_PATH && !fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = process.env.DATABASE_PATH || path.join(dataDir, "dopeboy.db");

function createDatabaseConnection(): Database.Database {
  const instance = new Database(dbPath, {
    timeout: 10000,
  });

  try {
    instance.pragma("busy_timeout = 10000");
    try {
      instance.pragma("journal_mode = WAL");
    } catch {
      // Fallback gracefully if concurrent process or platform locks WAL transition
    }
    instance.pragma("foreign_keys = ON");
    initSchema(instance);
    return instance;
  } catch (error) {
    instance.close();
    throw error;
  }
}

const cached = globalForDb.sqliteDb;
if (cached) initSchema(cached);
export const db = cached ?? createDatabaseConnection();

if (process.env.NODE_ENV !== "production") {
  globalForDb.sqliteDb = db;
}

// Auto seed if empty
try {
  ensureDatabaseSeeded();
} catch (err: unknown) {
  const error = err as { code?: string };
  if (error?.code !== "SQLITE_BUSY") {
    console.error("Database seed check failed");
  }
}

