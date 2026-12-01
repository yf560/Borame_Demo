import assert from "node:assert/strict";
import test from "node:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openDatabase, migrate, seed, backupDatabase } from "../db/sqlite.mjs";
test("SQLite migration is repeatable, seed preserves existing data, backup restores rows", async () => {
  const folder = mkdtempSync(join(tmpdir(), "boramae-db-test-"));
  const db = openDatabase(join(folder, "test.sqlite"));
  try {
    migrate(db); migrate(db); seed(db);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM robots").get().n, 4);
    assert.throws(() => seed(db), /existing tenant/);
    assert.throws(() => db.prepare("INSERT INTO users (id, tenant_id, name) VALUES ('bad', 'missing', 'bad')").run(), /FOREIGN KEY/);
    const filename = await backupDatabase(db, join(folder, "backup.sqlite"));
    const restored = openDatabase(filename);
    try { assert.equal(restored.prepare("SELECT COUNT(*) AS n FROM robots").get().n, 4); } finally { restored.close(); }
  } finally { db.close(); rmSync(folder, { recursive: true, force: true }); }
});
