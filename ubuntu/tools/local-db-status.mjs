import { DatabaseSync } from "node:sqlite";
import { resolve } from "node:path";
const filename = resolve(process.env.DATABASE_PATH || "./data/boramae.sqlite");
const db = new DatabaseSync(filename, { readOnly: true });
try {
  const counts = {};
  for (const table of ["tenants","users","robots","part_catalog","part_instances","maintenance_logs","robot_session_logs","audit_logs"]) counts[table] = db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n;
  const integrity = db.prepare("PRAGMA integrity_check").get().integrity_check;
  const foreignKeyErrors = db.prepare("PRAGMA foreign_key_check").all().length;
  const distanceErrors = db.prepare("SELECT r.id FROM robots r JOIN robot_session_logs s ON s.robot_id=r.id GROUP BY r.id HAVING SUM(s.driving_distance_km) > r.accumulated_distance_km + 0.0001").all();
  const invalidSessions = db.prepare("SELECT id FROM robot_session_logs WHERE driving_distance_km < 0 OR coverage_rate_percent < 0 OR coverage_rate_percent > 100 OR collected_weight_grams < 0 OR julianday(ended_at) < julianday(started_at) OR json_valid(path_data_json) = 0").all();
  console.log(JSON.stringify({ filename, integrity, foreignKeyErrors, distanceErrors, invalidSessions, counts, robots: db.prepare("SELECT id,name,accumulated_distance_km FROM robots ORDER BY id").all() }, null, 2));
  if (integrity !== "ok" || foreignKeyErrors || distanceErrors.length || invalidSessions.length) process.exitCode = 1;
} finally { db.close(); }
