import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import Database from "better-sqlite3";
import { initSchema, INIT_SCHEMA_SQL, ORDER_PRESERVATION_TRIGGER_SQL } from "../src/lib/db/schema.ts";

const expected = ORDER_PRESERVATION_TRIGGER_SQL.replace(" IF NOT EXISTS", "").replace(/;$/, "");
const open = () => new Database(":memory:");
const trigger = db => db.prepare("SELECT sql FROM sqlite_master WHERE type='trigger' AND name='altri_order_delete_preservation_guard'").get()?.sql;
const snapshot = db => Object.fromEntries(["orders", "order_items", "payment_records", "customers"].map(table => [table, db.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all()]));
const insert = db => db.exec(`
  INSERT INTO customers(id,email) VALUES ('sentinel','sentinel@example.test');
  INSERT INTO orders(id,order_number,customer_id,customer_email,shipping_address_json,subtotal,total,order_access_token_hash)
    VALUES ('o','n','c','fixture@example.test','{}',123,123,'token');
  INSERT INTO order_items(id,order_id,product_id,variant_id,product_name,variant_sku,quantity,unit_price,total_price)
    VALUES ('i','o','p','v','historical','sku',1,123,123);
  INSERT INTO payment_records(id,order_id,reference,amount_in_kobo) VALUES ('pay','o','ref',12300);
`);
const check = (name, fn) => { fn(); console.log(`PASS ${name}`); };

if (process.argv[2] === "--owned-child") {
  const mode = process.argv[3];
  const dbPath = resolve(process.argv[4]);
  if (!process.send || !basename(dirname(dbPath)).startsWith("altri-preservation-synthetic-") || basename(dbPath) !== "source.db") {
    throw new Error("Owned subprocess fixture required");
  }
  const db = new Database(dbPath, { fileMustExist: true });
  if (mode === "restart") {
    initSchema(db);
    assert.equal(trigger(db), expected);
    assert.throws(() => db.exec("DELETE FROM orders WHERE id='o'"), /ORDER_PRESERVATION_REQUIRED/);
    process.send({ stage: "restart", trigger: trigger(db), rows: snapshot(db) });
    db.close();
    process.disconnect();
  } else if (mode === "precommit" || mode === "committed") {
    assert.equal(trigger(db), expected);
    db.exec("BEGIN IMMEDIATE; UPDATE customers SET first_name='transaction-marker' WHERE id='sentinel'; INSERT INTO customers(id,email,created_at,updated_at) VALUES ('transaction-row','transaction@example.test','2000-01-01','2000-01-02')");
    assert.equal(db.inTransaction, true);
    if (mode === "committed") {
      db.exec("COMMIT");
      assert.equal(db.inTransaction, false);
    }
    process.send({ stage: mode, inTransaction: db.inTransaction });
    // Wait for the parent to terminate this owned PID before an application acknowledgement.
    setInterval(() => {}, 1000);
  } else {
    db.close();
    throw new Error("Unknown owned subprocess mode");
  }
} else {
for (const [table, declaration, index] of [
  ["orders", "  customer_email TEXT NOT NULL,\n"],
  ["order_items", "  quantity INTEGER NOT NULL,\n"],
  ["payment_records", "  gateway_response TEXT,\n"],
  ["orders", "  payment_reference TEXT,\n", "CREATE INDEX IF NOT EXISTS idx_orders_reference ON orders(payment_reference);\n"],
]) check(`missing required ${table} column rejects without partial initialization`, () => {
  const db = open();
  try {
    let withoutToken = INIT_SCHEMA_SQL.replace("  order_access_token_hash TEXT,\n", "");
    if (index) {
      assert.equal(withoutToken.split(index).length, 2);
      withoutToken = withoutToken.replace(index, "");
    }
    const start = withoutToken.indexOf(`CREATE TABLE IF NOT EXISTS ${table} (`);
    const end = withoutToken.indexOf("\n);", start);
    const original = withoutToken.slice(start, end);
    assert.equal(original.split(declaration).length, 2);
    db.exec(withoutToken.slice(0, start) + original.replace(declaration, "") + withoutToken.slice(end));
    db.exec("INSERT INTO customers(id,email) VALUES ('sentinel','sentinel@example.test')");
    const schema = () => db.prepare("SELECT type,name,tbl_name,sql FROM sqlite_master ORDER BY type,name").all();
    const before = { schema: schema(), rows: snapshot(db), guard: trigger(db) };
    assert.equal(before.guard, undefined);
    assert.throws(() => initSchema(db), /^Error: ORDER_SCHEMA_INCOMPATIBLE$/);
    assert.equal(db.inTransaction, false);
    assert.deepEqual({ schema: schema(), rows: snapshot(db), guard: trigger(db) }, before);
    assert.equal(db.pragma("table_info(orders)").some(column => column.name === "order_access_token_hash"), false);
    assert.deepEqual(db.pragma("foreign_key_check"), []);
    assert.equal(db.pragma("integrity_check", { simple: true }), "ok");
  } finally { db.close(); }
});

check("additional harmless order columns remain compatible", () => {
  const db = open();
  try {
    db.exec(INIT_SCHEMA_SQL);
    db.exec("ALTER TABLE orders ADD COLUMN fixture_extra TEXT");
    initSchema(db);
    assert.equal(trigger(db), expected);
    assert.equal(db.pragma("table_info(orders)").some(column => column.name === "fixture_extra"), true);
    assert.equal(db.pragma("integrity_check", { simple: true }), "ok");
  } finally { db.close(); }
});

for (const foreignKeys of ["OFF", "ON"]) check(`direct DELETE denied with foreign_keys ${foreignKeys}`, () => {
  const db = open();
  try {
    db.pragma(`foreign_keys = ${foreignKeys}`);
    initSchema(db); insert(db);
    const before = snapshot(db);
    assert.equal(trigger(db), expected);
    assert.throws(() => db.prepare("DELETE FROM orders WHERE id = ?").run("o"), /ORDER_PRESERVATION_REQUIRED/);
    assert.deepEqual(snapshot(db), before);
    assert.deepEqual(db.pragma("foreign_key_check"), []);
    initSchema(db);
    assert.equal(trigger(db), expected);
    assert.deepEqual(snapshot(db), before);
  } finally { db.close(); }
});

check("same-name drift aborts initializer without partial changes", () => {
  const db = open();
  try {
    initSchema(db); insert(db);
    db.exec("DROP TRIGGER altri_order_delete_preservation_guard; CREATE TRIGGER altri_order_delete_preservation_guard BEFORE DELETE ON orders BEGIN SELECT 1; END;");
    const before = snapshot(db), sql = trigger(db);
    assert.throws(() => initSchema(db), /ORDER_PRESERVATION_GUARD_CONFLICT/);
    assert.equal(trigger(db), sql);
    assert.deepEqual(snapshot(db), before);
  } finally { db.close(); }
});

check("native deferred foreign-key COMMIT rejection rolls back real initializer", () => {
  const db = open();
  try {
    db.pragma("foreign_keys = ON");
    db.exec(INIT_SCHEMA_SQL.replace("  order_access_token_hash TEXT,\n", ""));
    db.exec(`
      CREATE TABLE fixture_parent(id INTEGER PRIMARY KEY);
      CREATE TABLE fixture_child(id INTEGER PRIMARY KEY, parent_id INTEGER REFERENCES fixture_parent(id) DEFERRABLE INITIALLY DEFERRED);
      INSERT INTO fixture_parent(id) VALUES (1);
      INSERT INTO fixture_child(id, parent_id) VALUES (1, 1);
      INSERT INTO orders(id,order_number,customer_id,customer_email,shipping_address_json,subtotal,total)
        VALUES ('o','n','c','fixture@example.test','{}',123,123);
    `);
    const schema = () => db.prepare("SELECT type,name,tbl_name,sql FROM sqlite_master ORDER BY type,name").all();
    const fixture = () => ({ parents: db.prepare("SELECT * FROM fixture_parent ORDER BY id").all(), children: db.prepare("SELECT * FROM fixture_child ORDER BY id").all() });
    const before = { schema: schema(), rows: snapshot(db), fixture: fixture(), guard: trigger(db) };
    assert.equal(before.guard, undefined);
    assert.equal(db.pragma("table_info(orders)").some(column => column.name === "order_access_token_hash"), false);
    let injected = false;
    let guardRead = false;
    const wrapped = new Proxy(db, {
      get(target, property) {
        if (property === "exec") return sql => {
          const result = target.exec(sql);
          if (sql === ORDER_PRESERVATION_TRIGGER_SQL) {
            assert.equal(target.inTransaction, true);
            target.exec("INSERT INTO fixture_child(id,parent_id) VALUES (2,999)");
            assert.equal(target.pragma("foreign_key_check").length, 1);
            injected = true;
          }
          return result;
        };
        if (property === "prepare") return sql => {
          const statement = target.prepare(sql);
          if (!sql.includes("SELECT sql FROM sqlite_master WHERE type = 'trigger'")) return statement;
          return new Proxy(statement, { get(stmt, key) {
            if (key === "get") return (...args) => { const result = stmt.get(...args); guardRead = true; return result; };
            const value = Reflect.get(stmt, key, stmt);
            return typeof value === "function" ? value.bind(stmt) : value;
          } });
        };
        const value = Reflect.get(target, property, target);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
    let commitError;
    assert.throws(() => initSchema(wrapped), error => {
      commitError = error;
      return error.code === "SQLITE_CONSTRAINT_FOREIGNKEY" && /FOREIGN KEY constraint failed/.test(error.message);
    });
    assert.equal(injected, true);
    assert.equal(guardRead, true);
    assert.equal(db.inTransaction, false);
    console.log(`OBSERVED outer COMMIT error ${commitError.code}: ${commitError.message}; initializer guard read completed`);
    assert.deepEqual({ schema: schema(), rows: snapshot(db), fixture: fixture(), guard: trigger(db) }, before);
    assert.deepEqual(db.pragma("foreign_key_check"), []);
    assert.equal(db.pragma("integrity_check", { simple: true }), "ok");
    initSchema(db);
    assert.equal(db.inTransaction, false);
    assert.equal(trigger(db), expected);
    assert.equal(db.pragma("table_info(orders)").some(column => column.name === "order_access_token_hash"), true);
    const afterRows = snapshot(db);
    assert.equal(afterRows.orders[0].order_access_token_hash, null);
    delete afterRows.orders[0].order_access_token_hash;
    assert.deepEqual(afterRows, before.rows);
    assert.deepEqual(fixture(), before.fixture);
    assert.deepEqual(db.pragma("foreign_key_check"), []);
    assert.equal(db.pragma("integrity_check", { simple: true }), "ok");
  } finally { db.close(); }
});

for (const conflict of [false, true]) check(`legacy token-column upgrade ${conflict ? "rolls back on conflict" : "preserves rows"}`, () => {
  const db = open();
  try {
    db.pragma("foreign_keys = ON");
    db.exec(INIT_SCHEMA_SQL.replace("  order_access_token_hash TEXT,\n", ""));
    db.exec(`INSERT INTO orders(id,order_number,customer_id,customer_email,shipping_address_json,subtotal,total)
      VALUES ('o','n','c','fixture@example.test','{}',123,123);
      INSERT INTO order_items(id,order_id,product_id,variant_id,product_name,variant_sku,quantity,unit_price,total_price)
      VALUES ('i','o','p','v','historical','sku',1,123,123);
      INSERT INTO payment_records(id,order_id,reference,amount_in_kobo) VALUES ('pay','o','ref',12300);`);
    if (conflict) db.exec("CREATE TRIGGER altri_order_delete_preservation_guard BEFORE DELETE ON orders BEGIN SELECT 1; END;");
    const before = snapshot(db);
    if (conflict) {
      assert.throws(() => initSchema(db), /ORDER_PRESERVATION_GUARD_CONFLICT/);
      assert.equal(db.pragma("table_info(orders)").some(column => column.name === "order_access_token_hash"), false);
      assert.deepEqual(snapshot(db), before);
    } else {
      initSchema(db);
      const after = snapshot(db);
      assert.equal(after.orders[0].order_access_token_hash, null);
      delete after.orders[0].order_access_token_hash;
      assert.deepEqual(after, before);
      assert.equal(trigger(db), expected);
      assert.deepEqual(db.pragma("foreign_key_check"), []);
      assert.equal(db.pragma("integrity_check", { simple: true }), "ok");
    }
  } finally { db.close(); }
});

check("statement ABORT preserves prior caller write until explicit rollback", () => {
  const db = open();
  try {
    initSchema(db); insert(db);
    const before = snapshot(db);
    db.exec("BEGIN; UPDATE customers SET first_name='caller' WHERE id='sentinel'");
    assert.throws(() => db.exec("DELETE FROM orders WHERE id='o'"), /ORDER_PRESERVATION_REQUIRED/);
    assert.equal(db.inTransaction, true);
    assert.equal(db.prepare("SELECT first_name FROM customers WHERE id='sentinel'").get().first_name, "caller");
    db.exec("ROLLBACK");
    assert.deepEqual(snapshot(db), before);
  } finally { db.close(); }
});

for (const recursive of ["OFF", "ON"]) check(`REPLACE diagnostic recursive_triggers ${recursive}`, () => {
  const db = open();
  try {
    initSchema(db); insert(db);
    db.pragma(`recursive_triggers = ${recursive}`);
    const replace = () => db.exec("INSERT OR REPLACE INTO orders(id,order_number,customer_id,customer_email,shipping_address_json,subtotal,total) VALUES ('o','replacement','c','x@example.test','{}',1,1)");
    if (recursive === "ON") assert.throws(replace, /ORDER_PRESERVATION_REQUIRED/);
    else {
      replace();
      assert.equal(db.prepare("SELECT order_number FROM orders WHERE id='o'").get().order_number, "replacement");
      console.log("LIMIT: REPLACE bypasses this direct DELETE guard with recursive_triggers OFF; no general raw-SQL preservation claim.");
    }
  } finally { db.close(); }
});

const fixtureDir = mkdtempSync(join(tmpdir(), "altri-preservation-synthetic-"));
const source = new Database(join(fixtureDir, "source.db"));
try {
  initSchema(source); insert(source);
  const before = snapshot(source);
  for (const foreignKeys of ["OFF", "ON"]) {
    const other = new Database(join(fixtureDir, "source.db"));
    try {
      other.pragma(`foreign_keys = ${foreignKeys}`);
      assert.equal(trigger(other), expected);
      assert.throws(() => other.exec("DELETE FROM orders WHERE id='o'"), /ORDER_PRESERVATION_REQUIRED/);
      assert.deepEqual(snapshot(other), before);
    } finally { other.close(); }
  }
  await source.backup(join(fixtureDir, "backup.db"));
  const backup = new Database(join(fixtureDir, "backup.db"), { readonly: true });
  try {
    assert.equal(trigger(backup), expected);
    assert.deepEqual(snapshot(backup), before);
    assert.equal(backup.pragma("integrity_check", { simple: true }), "ok");
  } finally { backup.close(); }
  console.log("PASS separate connections and coherent synthetic backup reopen");
  console.log(`Retained owned synthetic fixtures: ${fixtureDir}`);
  console.log("SAFE RESUME LIMIT: verify actual source/target and current writes before any restore; this test grants no restore or serving authority.");
} finally { source.close(); }

const childEnv = Object.fromEntries(["PATH", "SYSTEMROOT", "WINDIR", "TEMP", "TMP", "COMSPEC", "PATHEXT"]
  .filter(key => process.env[key] !== undefined).map(key => [key, process.env[key]]));
childEnv.DATABASE_PATH = ":memory:";
async function runOwnedChild(mode, stopAfterStage) {
  const child = spawn(process.execPath, [fileURLToPath(import.meta.url), "--owned-child", mode, join(fixtureDir, "source.db")], {
    env: childEnv, stdio: ["ignore", "pipe", "pipe", "ipc"], windowsHide: true,
  });
  let stderr = "";
  child.stderr.setEncoding("utf8");
  child.stderr.on("data", chunk => { stderr += chunk; });
  child.stdout.resume();
  return await new Promise((resolveChild, rejectChild) => {
    let message;
    let timeoutHit = false;
    const timeout = setTimeout(() => {
      timeoutHit = true;
      child.kill();
      rejectChild(new Error(`Owned child ${mode} timed out; termination requested for its PID`));
    }, 15000);
    child.once("error", error => { clearTimeout(timeout); rejectChild(error); });
    child.on("message", value => {
      if (message) return;
      message = value;
      if (stopAfterStage) child.kill();
    });
    child.once("close", (code, signal) => {
      clearTimeout(timeout);
      if (timeoutHit || !message || (!stopAfterStage && code !== 0)) {
        rejectChild(new Error(`Owned child ${mode} failed: timeout=${timeoutHit} exit=${code} signal=${signal} ${stderr}`));
      } else resolveChild(message);
    });
  });
}

const fixturePath = join(fixtureDir, "source.db");
const inspect = () => {
  const db = new Database(fixturePath, { readonly: true, fileMustExist: true });
  try {
    assert.equal(trigger(db), expected);
    assert.equal(db.pragma("integrity_check", { simple: true }), "ok");
    return snapshot(db);
  } finally { db.close(); }
};
const beforeCrash = inspect();
const restart = await runOwnedChild("restart", false);
assert.equal(restart.stage, "restart");
assert.equal(restart.trigger, expected);
assert.deepEqual(restart.rows, beforeCrash);
console.log("PASS owned subprocess restart revalidates exact persisted guard and rows");

const interrupted = await runOwnedChild("precommit", true);
assert.deepEqual(interrupted, { stage: "precommit", inTransaction: true });
const afterInterrupted = inspect();
assert.deepEqual(afterInterrupted, beforeCrash);
console.log("PASS owned precommit interruption classified from reopened source state");

const committed = await runOwnedChild("committed", true);
assert.deepEqual(committed, { stage: "committed", inTransaction: false });
const afterCommitted = inspect();
const expectedCommitted = structuredClone(beforeCrash);
expectedCommitted.customers[0].first_name = "transaction-marker";
expectedCommitted.customers.push({ id: "transaction-row", email: "transaction@example.test", first_name: null, last_name: null, phone: null, created_at: "2000-01-01", updated_at: "2000-01-02" });
assert.deepEqual(afterCommitted, expectedCommitted);
console.log("PASS owned committed-before-ack interruption classified from reopened source state");
console.log("LIMIT: these controlled interruption fixtures do not establish generic unknown-commit or production restore safety.");
}
