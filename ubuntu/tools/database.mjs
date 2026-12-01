import { openDatabase, migrate, seed, backupDatabase } from "../db/sqlite.mjs";
const command = process.argv[2];
if (!["migrate", "seed", "backup"].includes(command)) throw new Error("Usage: node tools/database.mjs migrate|seed|backup [new-backup-path]");
const db = openDatabase();
try {
  if (command === "migrate") migrate(db);
  if (command === "seed") seed(db);
  if (command === "backup") console.log(await backupDatabase(db, process.argv[3] || `./backups/boramae-${new Date().toISOString().replaceAll(":", "-")}.sqlite`));
  console.log(`Database ${command} complete.`);
} finally { db.close(); }
