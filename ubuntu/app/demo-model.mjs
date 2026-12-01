export const pages = ["dashboard", "maintenance", "robots", "robot-detail", "parts", "routes", "heatmap", "history", "orders", "notices", "settings"];
export function navigationFromUrl(value) {
  const url = new URL(value, "http://localhost");
  const page = url.searchParams.get("page");
  const robot = url.searchParams.get("robot");
  return { page: pages.includes(page) ? page : "dashboard", robot: /^ROBOT-0[1-4]$/.test(robot || "") ? robot : "ROBOT-01" };
}
export function navigationUrl(value, page, robot) {
  const url = new URL(value, "http://localhost");
  url.searchParams.set("page", pages.includes(page) ? page : "dashboard");
  url.searchParams.set("robot", robot);
  return `${url.pathname}${url.search}${url.hash}`;
}
/** @param {Date|string} value */
export function localStamp(value = new Date()) {
  const parts = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).format(new Date(value));
  return { date: parts.slice(0, 10), time: parts.slice(11, 16), full: parts };
}
export function elapsedMinutes(start, end) {
  if (!/^\d{2}:\d{2}$/.test(start) || !/^\d{2}:\d{2}$/.test(end)) return null;
  const minutes = (value) => Number(value.slice(0, 2)) * 60 + Number(value.slice(3));
  const difference = minutes(end) - minutes(start);
  return difference < 0 ? difference + 1440 : difference;
}
export function createMaintenanceLog({ robot, part, memo, startedAt, endedAt, id }) {
  const start = localStamp(startedAt), end = localStamp(endedAt);
  return { id, type: "정비 완료", robot: robot.name, robotId: robot.id, place: robot.location, detail: `${part.name} 교체${memo.trim() ? ` · ${memo.trim()}` : ""}`, partId: part.id, serialNumber: part.serialNumber, date: end.date, start: start.time, end: end.time, duration: Math.max(0, Math.round((new Date(endedAt) - new Date(startedAt)) / 60000)), status: "완료" };
}
export function filterWorkLogs(logs, { type = "전체 작업", robot = "전체 로봇", status = "전체 상태", query = "", from = "", to = "" } = {}) {
  const term = query.trim().toLocaleLowerCase();
  return logs.filter((row) => (type === "전체 작업" || row.type === type) && (robot === "전체 로봇" || row.robot === robot) && (status === "전체 상태" || row.status === status) && (!from || row.date >= from) && (!to || row.date <= to) && (!term || [row.id, row.robot, row.place, row.detail, row.partId, row.serialNumber].join(" ").toLocaleLowerCase().includes(term)));
}
export function workSummary(rows) {
  const completed = rows.filter((row) => row.status === "완료");
  const durations = completed.map((row) => row.duration ?? elapsedMinutes(row.start, row.end)).filter((value) => value !== null);
  return { total: rows.length, completed: completed.length, active: rows.filter((row) => row.status === "진행 중").length, deferred: rows.filter((row) => ["보류", "취소"].includes(row.status)).length, average: durations.length ? Math.round(durations.reduce((sum, value) => sum + value, 0) / durations.length) : 0 };
}
const paths = [
  [[95,328],[160,315],[220,310],[278,318],[350,345],[423,366],[470,375],[502,366],[575,340],[650,320],[726,319],[810,330],[905,340]],
  [[95,328],[140,320],[200,300],[210,285],[180,255],[140,250],[110,275],[130,301],[200,315],[278,318],[380,350],[502,366],[600,340],[726,319],[820,325],[905,340]],
  [[95,328],[150,310],[201,286],[180,245],[170,205],[280,190],[425,168],[580,140],[761,117],[820,120],[894,164],[910,200],[872,264],[850,300],[873,330],[905,340]],
];
export function sessionPath(session) {
  const hash = [...`${session.robotId}:${session.id}`].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return paths[hash % paths.length];
}
export function sessionMetrics(session) {
  const duration = elapsedMinutes(session.start, session.end) ?? 0;
  const stopped = Math.floor(duration * .07);
  return { duration, stopped, speed: duration > stopped ? (session.distance * 60 / (duration - stopped)).toFixed(1) : "0.0" };
}
export function sessionEvents(session) {
  const { duration } = sessionMetrics(session);
  const start = Number(session.start.slice(0, 2)) * 60 + Number(session.start.slice(3));
  const labels = ["작업 시작", "구역 진입", "이물질 수거", "구역 이동", "이물질 수거", "작업 종료"];
  const icons = ["start", "pin", "debris", "routes", "debris", "stop"];
  return [0, .17, .45, .7, .85, 1].map((fraction, index) => {
    const minutes = start + Math.round(duration * fraction);
    return { label: labels[index], icon: icons[index], time: `${String(Math.floor(minutes / 60) % 24).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}${minutes >= 1440 ? " (+1일)" : ""}` };
  });
}
export function heatmapCells(sessions) {
  const cells = Array(48).fill(0);
  for (const session of sessions) {
    const points = sessionPath(session);
    for (let i = 1; i < points.length; i++) {
      const [x0,y0] = points[i-1], [x1,y1] = points[i];
      const steps = Math.max(1, Math.ceil(Math.hypot(x1-x0, y1-y0) / 10));
      for (let n = 0; n < steps; n++) {
        const x = x0 + (x1-x0)*n/steps, y = y0 + (y1-y0)*n/steps;
        const col = Math.min(7, Math.max(0, Math.floor(x/1000*8))), row = Math.min(5, Math.max(0, Math.floor(y/500*6)));
        cells[row*8+col]++;
      }
    }
  }
  return cells;
}
