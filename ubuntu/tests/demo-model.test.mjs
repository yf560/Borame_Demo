import assert from "node:assert/strict";
import test from "node:test";
import { createMaintenanceLog, filterWorkLogs, workSummary, elapsedMinutes, sessionEvents, sessionMetrics, sessionPath, heatmapCells, navigationFromUrl, navigationUrl } from "../app/demo-model.mjs";
const robot = { id: "ROBOT-02", name: "보라매 2호기", location: "격납고 B" };
const part = { id: "ARD-R4W-001", name: "아두이노 UNO R4 WiFi", serialNumber: "BRM-ARD-R4W-2605-001" };
test("completion produces one consistent history record used by summaries and filtering", () => {
  const record = createMaintenanceLog({ robot, part, memo: "동작 확인", startedAt: "2026-12-01T23:50:00Z", endedAt: "2026-12-02T00:05:00Z", id: "TASK-test" });
  assert.equal(record.date, "2026-12-02"); assert.equal(record.start, "08:50"); assert.equal(record.end, "09:05");
  assert.equal(record.serialNumber, part.serialNumber);
  assert.equal(workSummary([record]).average, 15);
  assert.equal(filterWorkLogs([record], { query: part.serialNumber, robot: robot.name, from: "2026-12-02", to: "2026-12-02" }).length, 1);
  assert.equal(filterWorkLogs([record], { status: "보류" }).length, 0);
  assert.equal(filterWorkLogs([record], { query: "없는부품" }).length, 0);
  assert.deepEqual(workSummary([]), { total: 0, completed: 0, active: 0, deferred: 0, average: 0 });
});
test("session durations and ordered timeline respect session and overnight bounds", () => {
  const session = { id: "S1", robotId: robot.id, start: "23:50", end: "00:30", distance: 4 };
  assert.equal(elapsedMinutes(session.start, session.end), 40);
  assert.equal(sessionMetrics(session).duration, 40);
  const events = sessionEvents(session);
  assert.equal(events[0].time, "23:50"); assert.equal(events.at(-1).time, "00:30 (+1일)");
  assert.equal(elapsedMinutes("진행 중", "-"), null);
});
test("heatmap samples the same path as route view, empty filter is empty and duplicates add visits", () => {
  const a = { id: "S1", robotId: robot.id }, b = { id: "S2", robotId: robot.id };
  assert.notDeepEqual(sessionPath(a), sessionPath(b));
  const counts = heatmapCells([a]);
  assert.equal(counts.length, 48); assert.ok(counts.some(n => n > 0)); assert.ok(counts.some(n => n === 0));
  assert.deepEqual(heatmapCells([]), Array(48).fill(0));
  assert.deepEqual(heatmapCells([a,a]), counts.map(n => n*2));
  assert.notDeepEqual(counts, heatmapCells([b]));
});
test("navigation restores valid page and robot, rejects unknown URL values", () => {
  assert.deepEqual(navigationFromUrl(navigationUrl("https://site.test/", "robot-detail", robot.id)), { page: "robot-detail", robot: robot.id });
  assert.deepEqual(navigationFromUrl("/?page=unknown&robot=bad"), { page: "dashboard", robot: "ROBOT-01" });
});
