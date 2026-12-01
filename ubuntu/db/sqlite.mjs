import { DatabaseSync, backup } from "node:sqlite";
import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const migrationDirectory = fileURLToPath(new URL("../drizzle/", import.meta.url));
export function openDatabase(filename = process.env.DATABASE_PATH || "./data/boramae.sqlite") {
  if (filename !== ":memory:") mkdirSync(dirname(resolve(filename)), { recursive: true, mode: 0o700 });
  const db = new DatabaseSync(filename);
  db.exec("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;");
  return db;
}
export function migrate(db) {
  db.exec("CREATE TABLE IF NOT EXISTS _boramae_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)");
  for (const name of readdirSync(migrationDirectory).filter((name) => name.endsWith(".sql")).sort()) {
    db.exec("BEGIN IMMEDIATE");
    try {
      if (!db.prepare("SELECT name FROM _boramae_migrations WHERE name = ?").get(name)) {
        db.exec(readFileSync(resolve(migrationDirectory, name), "utf8"));
        db.prepare("INSERT INTO _boramae_migrations (name) VALUES (?)").run(name);
      }
      db.exec("COMMIT");
    } catch (error) { db.exec("ROLLBACK"); throw error; }
  }
}
export function seed(db) {
  db.exec("BEGIN IMMEDIATE");
  try {
    if (db.prepare("SELECT COUNT(*) AS count FROM tenants").get().count > 0) throw new Error("Seed refused: existing tenant data must be preserved.");
    db.exec(readFileSync(new URL("./seed.sql", import.meta.url), "utf8"));
    db.exec("COMMIT");
  } catch (error) { db.exec("ROLLBACK"); throw error; }
}
export async function backupDatabase(db, destination) {
  const filename = resolve(destination);
  mkdirSync(dirname(filename), { recursive: true, mode: 0o700 });
  await backup(db, filename);
  return filename;
}
