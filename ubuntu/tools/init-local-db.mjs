import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { openDatabase, migrate } from "../db/sqlite.mjs";
import { sessionPath } from "../app/demo-model.mjs";
import { arduinoPartQr, arduinoPartSerial } from "../app/part-scan.mjs";

export function initializeLocalDemo(db) {
  migrate(db);
  db.exec("BEGIN IMMEDIATE");
  try {
    if (db.prepare("SELECT COUNT(*) AS n FROM tenants").get().n) throw new Error("Local initialization refused: database already contains tenant data.");
    db.exec(readFileSync(new URL("../db/seed.sql", import.meta.url), "utf8"));
    const robotData = [
      ["ROBOT-01", 41.2, [78,62,80,85,85,91]],
      ["ROBOT-02", 28.7, [53,7,34,69,88,55]],
      ["ROBOT-03", 24.4, [71,42,62,78,74,83]],
      ["ROBOT-04", 63.8, [91,85,89,96,90,93]],
    ];
    const codes = ["MOT-001", "TRK-001", "BAT-001", "CMP-001", "CAM-001", "WIR-001"];
    const lives = [5000,2000,null,10000,10000,null];
    for (const [robotId, distance, health] of robotData) {
      db.prepare("UPDATE robots SET accumulated_distance_km = ? WHERE id = ?").run(distance, robotId);
      for (let index = 0; index < codes.length; index++) {
        const code = codes[index];
        const existing = db.prepare("SELECT id FROM part_instances WHERE robot_id = ? AND part_code = ?").get(robotId, code);
        const id = existing?.id ?? `LOCAL-${robotId}-${code}`;
        if (!existing) db.prepare("INSERT INTO part_instances (id,tenant_id,part_code,robot_id,status,installed_at) VALUES (?,'TENANT-DEMO',?,?,'in_use','2026-05-01')").run(id, code, robotId);
        const hours = lives[index] ? Math.round(lives[index]*(1-health[index]/100)) : 0;
        db.prepare("UPDATE part_instances SET accumulated_distance_km=?, accumulated_operating_hours=?, notes=? WHERE id=?").run(distance, hours, lives[index] ? `로컬 예시 · 시간 기준 잔여 ${health[index]}%` : "로컬 예시 · 상태 점검 필요, 잔여 수명 미확정", id);
      }
    }
    db.prepare("INSERT INTO part_catalog (code,name,category,icon_key,lifetime_unit,replacement_policy,warning_symptoms,unit_price_krw) VALUES ('ARD-R4W-001','아두이노 UNO R4 WiFi','제어/컴퓨팅','compute','condition','condition_based','전원·통신·동작 상태 점검',45000)").run();
    db.prepare("INSERT INTO part_instances (id,tenant_id,part_code,qr_serial,status,notes) VALUES ('LOCAL-ARD-001','TENANT-DEMO','ARD-R4W-001',?,'in_stock',?)").run(arduinoPartSerial, `로컬 QR 시연 재고 · payload=${arduinoPartQr}`);
    for (const [robotId] of robotData) {
      const part = db.prepare("SELECT id FROM part_instances WHERE robot_id=? AND part_code='MOT-001'").get(robotId);
      db.prepare("INSERT INTO maintenance_logs (id,tenant_id,robot_id,part_instance_id,performed_by_user_id,maintenance_type,description,performed_at) VALUES (?,'TENANT-DEMO',?,?,'USER-OP-001','inspection','로컬 예시: 구동 모터 외관·소음 점검','2026-05-20T09:00:00+09:00')").run(`LOCAL-MAINT-${robotId}`, robotId, part.id);
    }
    const sessions = [
      ["ROBOT-01","2026-05-20","제1활주로",12.5,92,2300,"10:15","11:02"],
      ["ROBOT-02","2026-05-20","격납고 B",8.7,88,1800,"08:45","09:32"],
      ["ROBOT-03","2026-05-20","충전 스테이션 1",15.3,95,3100,"07:10","08:30"],
      ["ROBOT-04","2026-05-20","제2활주로",6.2,62,700,"05:20","05:48"],
      ["ROBOT-01","2026-05-19","제1활주로",11.8,90,2100,"16:30","17:20"],
      ["ROBOT-02","2026-05-19","격납고 B",5.4,54,900,"13:10","13:41"],
      ["ROBOT-03","2026-05-18","제2활주로",9.1,81,1200,"09:05","09:52"],
      ["ROBOT-04","2026-05-18","제1활주로",10.4,86,1700,"07:20","08:10"],
    ];
    sessions.forEach(([robotId,date,zone,distance,coverage,grams,start,end], index) => {
      const id = `LOCAL-SESS-${String(index+1).padStart(3,"0")}`;
      const path = sessionPath({ id, robotId }).map(([x,y]) => ({ x,y,z:0,is_cleaning:true }));
      db.prepare("INSERT INTO robot_session_logs (id,tenant_id,robot_id,status,zone,driving_distance_km,coverage_rate_percent,collected_weight_grams,path_data_json,started_at,ended_at) VALUES (?,'TENANT-DEMO',?,'completed',?,?,?,?,?,?,?)").run(id,robotId,zone,distance,coverage,grams,JSON.stringify(path),`${date}T${start}:00+09:00`,`${date}T${end}:00+09:00`);
    });
    db.prepare("INSERT INTO audit_logs (id,tenant_id,actor_user_id,entity_type,entity_id,action,metadata_json) VALUES ('LOCAL-INIT','TENANT-DEMO','USER-ADMIN-001','database','local-demo','initialize',?)").run(JSON.stringify({ source:"local fixture", realData:false }));
    db.exec("COMMIT");
  } catch (error) { db.exec("ROLLBACK"); throw error; }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const db = openDatabase();
  try { initializeLocalDemo(db); console.log("Local demo DB initialized. No upload or server connection performed."); }
  finally { db.close(); }
}
