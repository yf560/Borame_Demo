import assert from "node:assert/strict";
import test from "node:test";
import { openDatabase, migrate } from "../db/sqlite.mjs";
import { initializeLocalDemo } from "../tools/init-local-db.mjs";
test("local fixtures include robots, full installed parts, QR stock and histories without overwriting existing data", () => {
  const db = openDatabase(":memory:");
  try {
    initializeLocalDemo(db);
    for (const [table,count] of [["tenants",1],["users",2],["robots",4],["part_catalog",7],["part_instances",25],["maintenance_logs",4],["robot_session_logs",8],["audit_logs",1]]) assert.equal(db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n,count,table);
    assert.equal(db.prepare("SELECT accumulated_distance_km AS km FROM robots WHERE id='ROBOT-01'").get().km,41.2);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM part_instances WHERE qr_serial IS NOT NULL").get().n,1);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM part_instances WHERE robot_id='ROBOT-04'").get().n,6);
    assert.throws(() => db.prepare("INSERT INTO part_instances (id,tenant_id,part_code,qr_serial,status) VALUES ('DUP','TENANT-DEMO','ARD-R4W-001','BRM-ARD-R4W-2605-001','in_stock')").run(),/UNIQUE/);
    assert.equal(db.prepare("SELECT accumulated_distance_km AS km FROM robots WHERE id='ROBOT-03'").get().km,24.4);
    assert.equal(db.prepare("PRAGMA integrity_check").get().integrity_check,"ok");
    assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(),[]);
    assert.deepEqual(db.prepare("SELECT r.id FROM robots r JOIN robot_session_logs s ON s.robot_id=r.id GROUP BY r.id HAVING SUM(s.driving_distance_km) > r.accumulated_distance_km + 0.0001").all(),[],"robot accumulated distance must include its recorded sessions");
    assert.throws(() => initializeLocalDemo(db),/already contains/);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM robots").get().n,4);
  } finally { db.close(); }
});
test("failed fixture initialization rolls back all inserted business data", () => {
  const db = openDatabase(":memory:");
  try {
    migrate(db);
    db.exec("CREATE TRIGGER fail_fixture BEFORE INSERT ON part_instances BEGIN SELECT RAISE(ABORT,'forced fixture error'); END");
    assert.throws(() => initializeLocalDemo(db), /forced fixture error/);
    for (const table of ["tenants","users","robots","part_catalog","part_instances"]) assert.equal(db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n,0,table);
    db.exec("DROP TRIGGER fail_fixture");
    initializeLocalDemo(db);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM robots").get().n,4);
  } finally { db.close(); }
});
