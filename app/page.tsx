"use client";

import { useEffect, useState } from "react";
import LoginScreen from "./login-screen";
import OrderManagement from "./order-management";
import QrScanner from "./qr-scanner";
import { localStamp, createMaintenanceLog, filterWorkLogs, workSummary, navigationFromUrl, navigationUrl, sessionPath, sessionMetrics, sessionEvents, heatmapCells } from "./demo-model.mjs";

type Page = "dashboard" | "maintenance" | "robots" | "robot-detail" | "parts" | "routes" | "heatmap" | "history" | "orders" | "notices" | "settings";
type Robot = { id: string; name: string; status: string; location: string; battery: number; distance: number; health: number };
type PartIconKey = "motor" | "track" | "battery" | "compute" | "camera" | "wiring";
type Part = { id: string; serialNumber: string; name: string; type: string; health: number; state: string; due: string; iconKey: PartIconKey; qrSerial: string | null };
type Session = { id: string; robotId: string; date: string; zone: string; status: string; distance: number; coverage: number; weight: number; start: string; end: string };
type WorkLog = { id: string; type: string; robot: string; robotId?: string; place: string; detail: string; start: string; end: string; status: string; date?: string; duration?: number; partId?: string; serialNumber?: string };
type RobotActivity = { title: string; detail: string; time: string; icon: string; tone: "good" | "warn" | "danger" | "active" };

const demoScannedPart: Part = { id: "ARD-R4W-001", serialNumber: "BRM-ARD-R4W-2605-001", name: "아두이노 UNO R4 WiFi", type: "제어/컴퓨팅", health: 100, state: "신규 부품", due: "상태 점검", iconKey: "compute", qrSerial: "BRM-ARD-R4W-2605-001" };

const mockRobots: Robot[] = [
  { id: "ROBOT-01", name: "보라매 1호기", status: "청소중", location: "제1활주로 · 구역 A-1", battery: 82, distance: 41.2, health: 78 },
  { id: "ROBOT-02", name: "보라매 2호기", status: "정비 필요", location: "격납고 B", battery: 45, distance: 28.7, health: 7 },
  { id: "ROBOT-03", name: "보라매 3호기", status: "충전중", location: "충전 스테이션 1", battery: 21, distance: 15.3, health: 62 },
  { id: "ROBOT-04", name: "보라매 4호기", status: "대기중", location: "제2활주로 · 구역 B-2", battery: 97, distance: 63.8, health: 91 },
];
const mockPartCatalog: Record<string, Omit<Part, "serialNumber" | "health" | "state" | "due" | "qrSerial">> = {
  motor: { id: "MOT-001", name: "구동 모터", type: "구동계", iconKey: "motor" },
  track: { id: "TRK-001", name: "타이어 · 구동 트랙", type: "구동계/소모품", iconKey: "track" },
  battery: { id: "BAT-001", name: "4S LiFePO4 배터리팩", type: "전원", iconKey: "battery" },
  compute: { id: "CMP-001", name: "Jetson Orin Nano", type: "제어/컴퓨팅", iconKey: "compute" },
  camera: { id: "CAM-001", name: "전방 카메라 모듈", type: "인지센서", iconKey: "camera" },
  wiring: { id: "WIR-001", name: "배선 · 커넥터 하네스", type: "전장", iconKey: "wiring" },
};
const makePart = (key: string, serialNumber: string, health: number, state: string, due: string): Part => ({
  ...mockPartCatalog[key], serialNumber, health, state, due, qrSerial: serialNumber,
});
const mockRobotParts: Record<string, Part[]> = {
  "ROBOT-01": [makePart("motor", "BRM-R01-MOT-2605-001", 78, "사용중", "5,000 h"), makePart("track", "BRM-R01-TRK-2605-001", 62, "사용중", "2,000 h"), makePart("battery", "BRM-R01-BAT-2605-001", 80, "사용중", "제조사 기준 확인"), makePart("compute", "BRM-R01-CMP-2605-001", 85, "사용중", "10,000 h"), makePart("camera", "BRM-R01-CAM-2605-001", 85, "사용중", "10,000 h"), makePart("wiring", "BRM-R01-WIR-2605-001", 91, "사용중", "상태 점검")],
  "ROBOT-02": [makePart("track", "BRM-R02-TRK-2605-001", 7, "교체 임박", "즉시 점검"), makePart("battery", "BRM-R02-BAT-2605-001", 34, "점검 필요", "제조사 기준 확인"), makePart("motor", "BRM-R02-MOT-2605-001", 53, "사용중", "5,000 h"), makePart("camera", "BRM-R02-CAM-2605-001", 88, "사용중", "10,000 h"), makePart("compute", "BRM-R02-CMP-2605-001", 69, "사용중", "10,000 h"), makePart("wiring", "BRM-R02-WIR-2605-001", 55, "사용중", "상태 점검")],
  "ROBOT-03": [makePart("battery", "BRM-R03-BAT-2605-001", 62, "사용중", "제조사 기준 확인"), makePart("compute", "BRM-R03-CMP-2605-001", 78, "사용중", "10,000 h"), makePart("wiring", "BRM-R03-WIR-2605-001", 83, "사용중", "상태 점검"), makePart("camera", "BRM-R03-CAM-2605-001", 74, "사용중", "10,000 h"), makePart("motor", "BRM-R03-MOT-2605-001", 71, "사용중", "5,000 h"), makePart("track", "BRM-R03-TRK-2605-001", 42, "점검 필요", "2,000 h")],
  "ROBOT-04": [makePart("motor", "BRM-R04-MOT-2605-001", 91, "사용중", "5,000 h"), makePart("track", "BRM-R04-TRK-2605-001", 85, "사용중", "2,000 h"), makePart("compute", "BRM-R04-CMP-2605-001", 96, "사용중", "10,000 h"), makePart("wiring", "BRM-R04-WIR-2605-001", 93, "사용중", "상태 점검"), makePart("battery", "BRM-R04-BAT-2605-001", 89, "사용중", "제조사 기준 확인"), makePart("camera", "BRM-R04-CAM-2605-001", 90, "사용중", "10,000 h")],
};
const mockSessions: Session[] = [
  ["004", "ROBOT-01", "2026-05-20", "제1활주로", "정상", 12.5, 92, 2.3, "10:15", "11:02"], ["003", "ROBOT-02", "2026-05-20", "격납고 B", "이물질 수거 완료", 8.7, 88, 1.8, "08:45", "09:32"], ["002", "ROBOT-03", "2026-05-20", "충전 스테이션 1", "정상", 15.3, 95, 3.1, "07:10", "08:30"], ["001", "ROBOT-04", "2026-05-20", "제2활주로", "수동 종료", 6.2, 62, .7, "05:20", "05:48"], ["010", "ROBOT-01", "2026-05-19", "제1활주로", "정상", 11.8, 90, 2.1, "16:30", "17:20"], ["009", "ROBOT-02", "2026-05-19", "격납고 B", "정비 필요", 5.4, 54, .9, "13:10", "13:41"], ["006", "ROBOT-03", "2026-05-18", "제2활주로", "정상", 9.1, 81, 1.2, "09:05", "09:52"], ["004", "ROBOT-04", "2026-05-18", "제1활주로", "정상", 10.4, 86, 1.7, "07:20", "08:10"],
].map(([n, robotId, date, zone, status, distance, coverage, weight, start, end]) => ({ id: `SESS-${date}-${n}`, robotId: robotId as string, date: date as string, zone: zone as string, status: status as string, distance: distance as number, coverage: coverage as number, weight: weight as number, start: start as string, end: end as string }));
const workSeed: WorkLog[] = [
  { id: "", type: "부품 수거", robot: "보라매 1호기", place: "제1활주로", detail: "구동 트랙 상태 확인", start: "10:15", end: "10:52", status: "완료" }, { id: "", type: "정비 지원", robot: "보라매 2호기", place: "격납고 B", detail: "배터리 교체 지원", start: "09:22", end: "10:05", status: "완료" }, { id: "", type: "부품 배송", robot: "보라매 3호기", place: "충전 스테이션", detail: "전방 카메라 모듈 배송", start: "08:45", end: "09:15", status: "완료" }, { id: "", type: "정비 지원", robot: "보라매 1호기", place: "격납고 A", detail: "구동 모터 교체 지원", start: "08:10", end: "진행 중", status: "진행 중" }, { id: "", type: "부품 수거", robot: "보라매 4호기", place: "제2활주로", detail: "배선 · 커넥터 하네스 점검", start: "07:30", end: "-", status: "보류" },
];
const mockWorkLogs: WorkLog[] = Array.from({ length: 28 }, (_, i) => {
  const row = workSeed[i % workSeed.length];
  const robot = mockRobots.find((robot) => robot.name === row.robot)!;
  const key = ["track", "battery", "camera", "motor", "wiring"][i % workSeed.length];
  const part = mockRobotParts[robot.id].find((part) => part.iconKey === key)!;
  return { ...row, id: `TASK-202605${20 - Math.floor(i / 5)}-${String(28 - i).padStart(3, "0")}`, date: `2026-05-${20 - Math.floor(i / 5)}`, robotId: robot.id, partId: part.id, serialNumber: part.serialNumber };
});
const mockNotices = [{ id: "NOTICE-001", title: "버그 수정 안내", date: "2026-05-20", category: "시스템 업데이트", body: "로봇 목록 필터와 내 작업 기록 페이지 이동 오류를 수정했습니다. 정비 화면의 선택 상태도 안정적으로 유지됩니다." }];
const mockRobotActivities: Record<string, RobotActivity[]> = {
  "ROBOT-01": [
    { title: "청소 작업 시작", detail: "제1활주로 구역 A-1에서 작업을 시작했습니다.", time: "10:30", icon: "●", tone: "good" },
    { title: "이물질 수거 완료", detail: "총 2.3kg의 이물질을 수거했습니다.", time: "10:15", icon: "▣", tone: "active" },
    { title: "구역 이동", detail: "구역 A-1에서 A-2로 이동했습니다.", time: "05-19 16:42", icon: "⌁", tone: "active" },
    { title: "정기 점검 완료", detail: "모터와 구동 트랙 상태를 확인했습니다.", time: "05-19", icon: "⌕", tone: "good" },
  ],
  "ROBOT-02": [
    { title: "정비 필요 알림", detail: "타이어 · 구동 트랙 잔여 수명이 7%입니다.", time: "14:25", icon: "!", tone: "danger" },
    { title: "정비 구역 이동", detail: "격납고 B 정비 구역에 대기 중입니다.", time: "13:58", icon: "⌁", tone: "warn" },
    { title: "배터리 교체 지원", detail: "배터리 교체 작업이 등록되었습니다.", time: "10:05", icon: "ϟ", tone: "active" },
    { title: "주행 세션 종료", detail: "세션 SESS-20260520-003을 종료했습니다.", time: "09:32", icon: "■", tone: "good" },
  ],
  "ROBOT-03": [
    { title: "충전 시작", detail: "충전 스테이션 1에서 충전을 시작했습니다.", time: "08:45", icon: "ϟ", tone: "warn" },
    { title: "청소 작업 종료", detail: "커버리지 95%로 작업을 완료했습니다.", time: "08:30", icon: "■", tone: "good" },
    { title: "이물질 수거 완료", detail: "총 3.1kg의 이물질을 수거했습니다.", time: "08:12", icon: "▣", tone: "active" },
    { title: "정기 점검 완료", detail: "구동 모터 상태를 확인했습니다.", time: "05-18", icon: "⌕", tone: "good" },
  ],
  "ROBOT-04": [
    { title: "대기 모드 전환", detail: "제2활주로 구역 B-2에서 작업을 대기 중입니다.", time: "11:02", icon: "●", tone: "active" },
    { title: "수동 종료", detail: "현장 작업자가 세션을 수동 종료했습니다.", time: "05:48", icon: "■", tone: "warn" },
    { title: "청소 작업 시작", detail: "제2활주로 구역 B-2에 진입했습니다.", time: "05:20", icon: "●", tone: "good" },
    { title: "충전 완료", detail: "배터리가 97%까지 충전되었습니다.", time: "05-17", icon: "ϟ", tone: "good" },
  ],
};
const navItems: { id: Page; label: string; icon: UiIconName }[] = [{ id: "dashboard", label: "대시보드", icon: "robot" }, { id: "maintenance", label: "정비", icon: "wrench" }, { id: "robots", label: "로봇", icon: "robot" }, { id: "routes", label: "동선 / 주행 로그", icon: "routes" }, { id: "history", label: "내 작업 기록", icon: "clipboard" }, { id: "orders", label: "구매 · 서식", icon: "clipboard" }];

type UiIconName = "distance" | "routes" | "progress" | "pause" | "cancel" | "pauseCancel" | "robot" | "wrench" | "clipboard" | "check" | "battery" | "offline" | "debris" | "coverage" | "speed" | "clock" | "megaphone" | "settings" | "pin" | "start" | "stop";
function UiIcon({ name, size = 20 }: { name: UiIconName; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true as const };
  switch (name) {
    case "distance": return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M5 16l4-4 3 2 6-7M14 7h4v4" /></svg>;
    case "routes": return <svg {...common}><path d="M5 18c5 0 3-12 8-12s2 12 6 12" /><circle cx="5" cy="18" r="2" /><circle cx="13" cy="6" r="2" /><circle cx="19" cy="18" r="2" /></svg>;
    case "progress": return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /><path d="M12 3a9 9 0 0 1 8.5 6" /></svg>;
    case "pause": return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M9 8v8M15 8v8" /></svg>;
    case "cancel": return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="m9 9 6 6m0-6-6 6" /></svg>;
    case "pauseCancel": return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M8 8v8m3-8v8m4-5 3 3m0-3-3 3" /></svg>;
    case "robot": return <svg {...common}><rect x="4" y="7" width="16" height="13" rx="3" /><path d="M12 3v4m-4 5h.01M16 12h.01M8 16h8M2 11v5m20-5v5" /></svg>;
    case "wrench": return <svg {...common}><path d="M14.5 6.5a5 5 0 0 0-6.8 6.8L3 18l3 3 4.7-4.7a5 5 0 0 0 6.8-6.8L14 14l-4-4z" /></svg>;
    case "clipboard": return <svg {...common}><rect x="5" y="5" width="14" height="16" rx="2" /><path d="M9 5V3h6v2m-6 6h6m-6 4h6" /></svg>;
    case "check": return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="m8 12 2.5 2.5L16 9" /></svg>;
    case "battery": return <svg {...common}><rect x="3" y="7" width="17" height="10" rx="2" /><path d="M22 10v4M7 10v4m4-4v4m4-4v4" /></svg>;
    case "offline": return <svg {...common}><path d="M3 9a14 14 0 0 1 18 0M6 12a9 9 0 0 1 4-2m8 2a9 9 0 0 0-4-2M9 16a4 4 0 0 1 6 0m-3 4h.01M4 4l16 16" /></svg>;
    case "debris": return <svg {...common}><path d="M5 8h14l-1 12H6L5 8zm-1-4h16M9 4V2h6v2M10 11v5m4-5v5" /></svg>;
    case "coverage": return <svg {...common}><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></svg>;
    case "speed": return <svg {...common}><path d="M4 17a9 9 0 1 1 16 0M12 13l4-4M7 18h10" /><circle cx="12" cy="13" r="1" /></svg>;
    case "clock": return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>;
    case "megaphone": return <svg {...common}><path d="M3 11v2h4l10 5V6L7 11H3zm4 2 1 6h4l-2-4m9-5 3-2m-3 7 3 2" /></svg>;
    case "settings": return <svg {...common}><circle cx="12" cy="12" r="3" /><path d="m19 13 2 1-2 4-2-1-2 2v2H9v-2l-2-2-2 1-2-4 2-1v-3l-2-1 2-4 2 1 2-2V2h6v2l2 2 2-1 2 4-2 1z" transform="translate(0 1) scale(.92)" /></svg>;
    case "pin": return <svg {...common}><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0z" /><circle cx="12" cy="10" r="2.5" /></svg>;
    case "start": return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="m10 8 6 4-6 4z" fill="currentColor" stroke="none" /></svg>;
    case "stop": return <svg {...common}><circle cx="12" cy="12" r="9" /><rect x="9" y="9" width="6" height="6" rx="1" fill="currentColor" stroke="none" /></svg>;
    default: return null;
  }
}
function Status({ value }: { value: string }) { const kind = ["완료", "청소중", "정상"].includes(value) ? "good" : ["정비 필요", "교체 임박"].includes(value) ? "danger" : ["충전중", "이물질 수거 완료"].includes(value) ? "warn" : value === "진행 중" ? "active" : "idle"; const symbol: UiIconName | undefined = value === "진행 중" ? "progress" : value === "보류" ? "pause" : value === "취소" ? "cancel" : undefined; return <span className={`status ${kind}`}><i />{symbol && <span className="status-symbol"><UiIcon name={symbol} size={14} /></span>}{value}</span>; }
function Metric({ icon, label, value, sub }: { icon?: UiIconName; label: string; value: string; sub: string }) { return <article className="metric"><span className="metric-icon"><UiIcon name={icon ?? "robot"} /></span><div><p>{label}</p><strong>{value}</strong><small>{sub}</small></div></article>; }
function MockBadge({ name }: { name: string }) { return <span className="mock-badge">DB 연결 예정 · {name}</span>; }
function ImagePlaceholder({ label, compact = false }: { label: string; compact?: boolean }) { return <div className={`image-placeholder ${compact ? "compact-placeholder" : ""}`} role="img" aria-label={`${label} 이미지 개발 예정`}><b>×</b><small>{label} 이미지<br />개발 예정</small></div>; }
function RobotMark({ small = false, large = false, name = "보라매 청소 로봇" }: { small?: boolean; large?: boolean; name?: string }) {
  return <span className={`robot-mark${small ? " small" : ""}${large ? " large" : ""}`}><img src="/robots/boramae-cleaning-robot-cute-v2.png" alt={name} loading={small ? "lazy" : "eager"} decoding="async" /></span>;
}
const partIconPositions: Record<PartIconKey, string> = { motor: "0% 0%", track: "50% 0%", battery: "100% 0%", compute: "0% 100%", camera: "50% 100%", wiring: "100% 100%" };
function partIconForScannedCode(code: string): PartIconKey {
  const normalizedCode = code.toUpperCase();
  if (normalizedCode.includes("MOT")) return "motor";
  if (normalizedCode.includes("BAT")) return "battery";
  if (normalizedCode.includes("CAM")) return "camera";
  if (normalizedCode.includes("CMP")) return "compute";
  if (normalizedCode.includes("WIR")) return "wiring";
  return "track";
}
function PartIcon({ iconKey, label }: { iconKey: PartIconKey; label: string }) {
  return <span className="part-icon" role="img" aria-label={label} style={{ backgroundImage: "url(/parts/part-icons-casual-v1.png)", backgroundPosition: partIconPositions[iconKey] }} />;
}
function ScannedPartRow({ part, time }: { part: Part; time?: string }) {
  return <div className="scanned"><span className="scanned-part"><PartIcon iconKey={part.iconKey} label={part.name} /><i aria-hidden="true">✓</i></span><div className="scanned-identity"><b>부품 코드 · {part.id}</b><small>{part.name}</small><small>일련번호 (목) · {part.serialNumber}</small><small className="qr-payload">QR 내용 · BORAMAE:PART/{part.serialNumber}</small></div>{time && <time>{time}</time>}</div>;
}
function PanelHeader({ title, mock, action }: { title: string; mock?: string; action?: React.ReactNode }) { return <div className="panel-title"><div><h3>{title}</h3>{mock && <MockBadge name={mock} />}</div>{action}</div>; }

export default function Home() {
  const [authState, setAuthState] = useState<"checking" | "signed-out" | "signed-in">("checking");
  useEffect(() => {
    let active = true;
    fetch("/api/demo-auth/session", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((result) => { if (active) setAuthState(result?.authenticated ? "signed-in" : "signed-out"); })
      .catch(() => { if (active) setAuthState("signed-out"); });
    return () => { active = false; };
  }, []);
  const [page, setPage] = useState<Page>("dashboard"); const [previousPage, setPreviousPage] = useState<Page>("dashboard"); const [selected, setSelected] = useState(mockRobots[0]); const [collapsed, setCollapsed] = useState(false); const [drawer, setDrawer] = useState(false); const [scanned, setScanned] = useState<string[]>([]); const [step, setStep] = useState(2); const [noticeOpen, setNoticeOpen] = useState<string | null>(null); const [notices, setNotices] = useState(1);
  const [workLogs, setWorkLogs] = useState<WorkLog[]>(mockWorkLogs);
  const [startedAt, setStartedAt] = useState(() => new Date().toISOString());
  useEffect(() => {
    const restore = () => {
      const state = navigationFromUrl(window.location.href);
      setPage(state.page as Page);
      setSelected(mockRobots.find((robot) => robot.id === state.robot)!);
      setDrawer(false);
    };
    restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);
  const selectRobot = (robot: Robot) => {
    setSelected(robot);
    window.history.replaceState(null, "", navigationUrl(window.location.href, page, robot.id));
  };
  const completeMaintenance = (memo: string) => {
    if (step !== 3 || !scanned.includes(demoScannedPart.serialNumber)) return;
    const record = createMaintenanceLog({ robot: selected, part: demoScannedPart, memo, startedAt, endedAt: new Date().toISOString(), id: `TASK-${selected.id}-${startedAt}` });
    setWorkLogs((rows) => rows.some((row) => row.id === record.id) ? rows : [record, ...rows]);
    setStep(4);
  };
  const resetMaintenance = () => { setScanned([]); setStartedAt(new Date().toISOString()); };
  const [density, setDensity] = useState(() => { if (typeof window === "undefined") return "comfortable"; try { return (JSON.parse(window.localStorage.getItem("boramae-settings") ?? "{}").density as string) || "comfortable"; } catch { return "comfortable"; } });
  const [alerts, setAlerts] = useState(() => { if (typeof window === "undefined") return { maintenance: true, task: true }; try { return JSON.parse(window.localStorage.getItem("boramae-settings") ?? "{}").alerts ?? { maintenance: true, task: true }; } catch { return { maintenance: true, task: true }; } });
  useEffect(() => { try { window.localStorage.setItem("boramae-settings", JSON.stringify({ density, alerts })); } catch { /* Settings remain available for this visit. */ } }, [density, alerts]);
  const addScannedPart = (robotId: string) => {
    if (!mockRobotParts[robotId]) return;
    setScanned((items) => items.includes(demoScannedPart.serialNumber) ? items : [...items, demoScannedPart.serialNumber]);
  };
  const signOut = async () => {
    try {
      const response = await fetch("/api/demo-auth/logout", { method: "POST", credentials: "same-origin" });
      if (response.ok) setAuthState("signed-out");
    } catch { /* Keep the current session visible if sign-out could not reach the server. */ }
  };
  if (authState === "checking") return <main className="auth-shell"><p className="auth-loading">로그인 상태를 확인하고 있습니다.</p></main>;
  if (authState === "signed-out") return <LoginScreen onSuccess={() => setAuthState("signed-in")} />;
  const navigate = (next: Page) => { if (next === "maintenance" && page !== "maintenance") { setPreviousPage(page); resetMaintenance(); setStep(2); } window.history.pushState(null, "", navigationUrl(window.location.href, next, navigationFromUrl(window.location.href).robot)); setPage(next); setDrawer(false); setNoticeOpen(null); }; const title = page === "robot-detail" ? "로봇 상세 정보" : page === "parts" ? "부품 전체 보기" : page === "heatmap" ? "히트맵 분석" : page === "notices" ? "공지사항" : page === "settings" ? "설정" : navItems.find((item) => item.id === page)?.label ?? "대시보드";
  return <main className={`app-shell ${collapsed ? "sidebar-collapsed" : ""} density-${density}`}>
    {drawer && <button className="drawer-backdrop" aria-label="메뉴 닫기" onClick={() => setDrawer(false)} />}<aside className={`sidebar ${drawer ? "drawer-open" : ""}`}><div className="brand"><span className="crest" aria-hidden="true"><img src="/robots/boramae-cleaning-robot-mark-v1.png" alt="" /></span><div><b>제11전투비행단</b><small>정비 관리 시스템</small></div></div><nav>{navItems.map((item) => <button key={item.id} className={page === item.id ? "nav active" : "nav"} onClick={() => navigate(item.id)}><span><UiIcon name={item.icon} size={21} /></span><label>{item.label}</label></button>)}</nav><div className="nav-divider" /><button className={`nav ${page === "notices" ? "active" : ""}`} onClick={() => navigate("notices")}><span><UiIcon name="megaphone" size={21} /></span><label>공지사항</label>{notices > 0 && <em className="nav-count">{notices}</em>}</button><button className={`nav ${page === "settings" ? "active" : ""}`} onClick={() => navigate("settings")}><span><UiIcon name="settings" size={21} /></span><label>설정</label></button></aside>
    <section className="workspace"><header className="topbar"><button className="menu" aria-label="메뉴 열기" onClick={() => { if (window.innerWidth < 720) setDrawer(true); else setCollapsed((value) => !value); }}>☰</button><h1>{title}</h1><div className="top-actions"><button className="bell" onClick={() => { setNotices(0); navigate("notices"); }} aria-label="알림 확인"><img src="/icons/notification-bell.svg" alt="" />{notices > 0 && <em>{notices}</em>}</button><span className="avatar">최</span><div className="profile"><b>최준수 병장</b><small>Operator　|　제11전투비행단</small></div><button className="logout-button" onClick={signOut}>로그아웃</button></div></header><div className="content">{page === "dashboard" && <Dashboard navigate={navigate} select={selectRobot} workLogs={workLogs} maintenanceAlerts={alerts.maintenance} />}{page === "maintenance" && <Maintenance selected={selected} select={selectRobot} scanned={scanned} addScan={addScannedPart} onBack={() => navigate(previousPage)} resetScanned={resetMaintenance} step={step} setStep={setStep} complete={completeMaintenance} startedAt={startedAt} />}{page === "robots" && <Robots selected={selected} select={selectRobot} navigate={navigate} workLogs={workLogs} />}{page === "robot-detail" && <RobotDetail robot={selected} parts={mockRobotParts[selected.id]} close={() => navigate("robots")} />}{page === "parts" && <PartsPage robot={selected} parts={mockRobotParts[selected.id]} close={() => navigate("robots")} openOrders={() => navigate("orders")} />}{(page === "routes" || page === "heatmap") && <Routes page={page} navigate={navigate} />}{page === "history" && <History logs={workLogs} />}{page === "orders" && <OrderManagement initialRobot={selected.name} />}{page === "notices" && <Notices selected={noticeOpen} setSelected={setNoticeOpen} />}{page === "settings" && <Settings density={density} setDensity={setDensity} alerts={alerts} setAlerts={setAlerts} />}</div></section>
  </main>;
}

function Dashboard({ navigate, select, workLogs, maintenanceAlerts }: { navigate: (page: Page) => void; select: (robot: Robot) => void; workLogs: WorkLog[]; maintenanceAlerts: boolean }) {
  const today = localStamp().date;
  const weekStart = new Date(`${today}T00:00:00+09:00`); weekStart.setUTCDate(weekStart.getUTCDate() - 6);
  const since = localStamp(weekStart).date;
  const todayCompleted = workLogs.filter((row) => row.status === "완료" && row.date === today).length;
  const weekCompleted = workLogs.filter((row) => row.status === "완료" && row.date! >= since && row.date! <= today).length;
  const weeklyDistance = mockSessions.filter((row) => row.date >= since && row.date <= today).reduce((sum, row) => sum + row.distance, 0);
  const warnings = mockRobots.flatMap((robot) => mockRobotParts[robot.id].filter((part) => part.health <= 10).map((part) => ({ robot, part })));
  return <>
    <section className="welcome"><h2>환영합니다, 최준수 병장님</h2><p>오늘도 안전한 정비 작업 되시기 바랍니다.</p></section>
    <section className="metrics"><Metric icon="robot" label="담당 로봇" value={`${mockRobots.length}대`} sub="전체 보유 로봇" /><Metric icon="wrench" label="정비 필요" value={`${new Set(warnings.map((item) => item.robot.id)).size}대`} sub="잔여 수명 10% 이하" /><Metric icon="clipboard" label="오늘 정비 완료" value={`${todayCompleted}건`} sub={`최근 7일 ${weekCompleted}건`} /><Metric icon="distance" label="최근 7일 주행 거리" value={`${weeklyDistance.toFixed(1)} km`} sub={`${since} ~ ${today}`} /></section>
    <section className="dashboard-grid"><div className="panel robot-panel"><PanelHeader title="담당 로봇 상태" action={<button onClick={() => navigate("robots")}>전체 로봇 보기</button>} />
      {mockRobots.map((robot) => <button className="robot-row" key={robot.id} onClick={() => { select(robot); navigate("robots"); }}><RobotMark /><div><b>{robot.name}</b><Status value={robot.status} /><small><UiIcon name="pin" size={13} /> {robot.location}</small></div><div className="battery">배터리 {robot.battery}%<progress value={robot.battery} max="100" /></div></button>)}
    </div><div className="right-stack"><div className="panel"><PanelHeader title="부품 교체 알림" />
      {maintenanceAlerts ? warnings.map(({ robot, part }) => <button className="alert alert-button" key={part.serialNumber} onClick={() => { select(robot); navigate("parts"); }}><span>⚠</span><div><b>{robot.name} · {part.name}</b><p>사용률 {100-part.health}% / 잔여 수명 {part.health}%<br />교체를 권장합니다.</p><small>{part.serialNumber}</small></div></button>) : <p className="empty-state">정비 교체 알림이 꺼져 있습니다.</p>}
      {maintenanceAlerts && !warnings.length && <p className="empty-state">교체 임박 부품이 없습니다.</p>}
    </div><div className="panel compact"><PanelHeader title="최근 정비 기록" action={<button onClick={() => navigate("history")}>전체 기록 보기</button>} /><div className="table-scroll"><table><thead><tr><th>날짜</th><th>로봇</th><th>작업 내용</th><th>부품 일련번호</th></tr></thead><tbody>{workLogs.filter((row) => row.status === "완료").slice(0, 4).map((row) => <tr key={row.id}><td>{row.date} {row.end}</td><td>{row.robot}</td><td>{row.detail}</td><td>{row.serialNumber}</td></tr>)}</tbody></table></div></div><button className="quick-action" onClick={() => navigate("maintenance")}><UiIcon name="robot" size={28} /><div><b>원터치 QR 정비 시작</b><small>QR 코드를 스캔하여 정비를 시작합니다.</small></div></button></div></section>
  </>;
}

function Maintenance({ selected, select, scanned, addScan, onBack, resetScanned, step, setStep, complete, startedAt }: { selected: Robot; select: (robot: Robot) => void; scanned: string[]; addScan: (robotId: string) => void; onBack: () => void; resetScanned: () => void; step: number; setStep: (step: number) => void; complete: (memo: string) => void; startedAt: string }) {
  const [memo, setMemo] = useState("아두이노 UNO R4 WiFi 단일 부품 교체 및 상태 확인");
  const parts = scanned.includes(demoScannedPart.serialNumber) ? [demoScannedPart] : [];

  return <>
    <div className="detail-toolbar maintenance-toolbar"><button className="secondary back-button" onClick={onBack}><span aria-hidden="true">←</span> 이전 화면</button><MockBadge name="mockRobotParts" /></div>
    <div className="crumb">정비　›　QR 정비</div>
    <h2 className="page-heading">QR 정비</h2>
    <p className="page-copy">로봇을 선택하고 단일 부품 포장에 부착된 QR 코드를 스캔하여 정비를 진행하세요.</p>
    <div className="stepper"><span className="done">✓　로봇 선택</span><span className={step === 2 ? "current" : step > 2 ? "done" : ""}>2　QR 스캔</span><span className={step === 3 ? "current" : step > 3 ? "done" : ""}>3　정비 내용 확인</span><span className={step === 4 ? "current" : ""}>4　완료</span></div>
    {step === 4 ? <section className="panel completion-card"><div className="success-mark">✓</div><h2>정비가 완료되었습니다</h2><p>{selected.name}의 정비 처리가 완료되었습니다.</p><MockBadge name="mockMaintenanceLogs" /><dl><dt>작업자</dt><dd>최준수 병장</dd><dt>스캔 부품</dt><dd>{parts.length}개 · 아두이노 UNO R4 WiFi</dd><dt>정비 내용</dt><dd>{memo}</dd></dl><button className="primary confirm" onClick={() => { resetScanned(); setStep(2); }}>새 정비 시작</button></section>
      : step === 3 ? <section className="maintenance-confirm-grid">
        <div className="panel"><PanelHeader title="정비 내용 확인" mock="mockMaintenanceLogs" /><dl className="detail-dl"><dt>선택 로봇</dt><dd>{selected.name} · {selected.id}</dd><dt>부품 수</dt><dd>{parts.length}개</dd><dt>작업자</dt><dd>최준수 병장</dd><dt>정비 시작</dt><dd>{localStamp(startedAt).full}</dd></dl><label className="field-label">정비 비고<textarea value={memo} onChange={(event) => setMemo(event.target.value)} /></label><button className="secondary" onClick={() => setStep(2)}>이전 단계</button><button className="primary confirm" onClick={() => complete(memo)}>정비 완료 처리　→</button></div>
        <div className="panel"><h3>스캔 부품 ({parts.length})</h3>{parts.map((part) => <ScannedPartRow key={part.serialNumber} part={part} />)}</div>
      </section>
      : <section className="maintenance-grid">
        <div className="panel"><PanelHeader title="1. 정비할 로봇 선택" mock="mockRobots" />{mockRobots.map((robot) => <button key={robot.id} className={"select-robot " + (selected.id === robot.id ? "selected" : "")} onClick={() => { select(robot); resetScanned(); }}><RobotMark small name={robot.name} /><div className="robot-choice-info"><b>{robot.name}</b><Status value={robot.status} /><small className="robot-location"><UiIcon name="pin" size={13} /><span>{robot.location}</span></small></div><span className="robot-choice-battery">배터리 {robot.battery}%</span></button>)}</div>
        <div className="panel scan-panel"><PanelHeader title="2. 단일 부품 QR 스캔" mock="mockScannedParts" /><QrScanner key={selected.id} onScan={() => addScan(selected.id)} registered={parts.length > 0} /><h4>스캔된 단일 부품 ({parts.length}) <MockBadge name="mockRobotParts" /></h4>{parts.map((part) => <ScannedPartRow key={part.serialNumber} part={part} />)}{parts.length === 0 && <div className="empty-state scan-empty">단일 부품 포장의 QR 코드를 스캔해 주세요.</div>}<button className="primary confirm" disabled={parts.length === 0} onClick={() => setStep(3)}>정비 내용 확인　→</button></div>
        <div className="maintenance-side"><div className="panel"><PanelHeader title="선택된 로봇 정보" mock="mockRobots" /><div className="robot-detail"><RobotMark name={selected.name} /><div><b>{selected.name}</b><p>로봇 ID　{selected.id}</p><p>현재 위치　{selected.location}</p><Status value={selected.status} /></div></div></div><div className="panel summary"><PanelHeader title="정비 요약" mock="mockMaintenanceLogs" /><p>스캔된 부품 수 <b>{parts.length}개</b></p><p>예상 소요 시간 <b>15분</b></p><p>작업자 <b>최준수 병장</b></p><p>정비 시작 시간 <b>{localStamp(startedAt).time}</b></p></div></div>
      </section>}
  </>;
}
function prioritizeParts(parts: Part[]) { return [...parts].sort((a, b) => a.health - b.health); }
function Robots({ selected, select, navigate, workLogs }: { selected: Robot; select: (robot: Robot) => void; navigate: (page: Page) => void; workLogs: WorkLog[] }) { const [search, setSearch] = useState(""); const [status, setStatus] = useState("전체 상태"); const [location, setLocation] = useState("전체 위치"); const rows = mockRobots.filter((robot) => (robot.name.includes(search) || robot.id.includes(search)) && (status === "전체 상태" || robot.status === status) && (location === "전체 위치" || robot.location.includes(location))); const activities: RobotActivity[] = [...workLogs.filter((row) => row.type === "정비 완료" && row.robotId === selected.id).map((row) => ({ title: "부품 정비 완료", detail: `${row.detail} · ${row.serialNumber}`, time: `${row.date} ${row.end}`, icon: "✓", tone: "good" as const })), ...(mockRobotActivities[selected.id] ?? [])].slice(0, 8); return <><h2 className="page-heading">로봇 현황</h2><section className="metrics robot-metrics"><Metric icon="robot" label="전체 로봇" value="4대" sub="전체 보유 로봇 수" /><Metric icon="progress" label="가동 중" value="2대" sub="50%" /><Metric icon="wrench" label="정비 필요" value="1대" sub="25%" /><Metric icon="battery" label="충전 중" value="1대" sub="25%" /><Metric icon="offline" label="오프라인" value="0대" sub="0%" /></section><section className="robots-layout"><div><div className="panel"><PanelHeader title="로봇 목록" mock="mockRobots" /><div className="filters"><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="⌕  로봇 이름 또는 ID 검색" /><select value={status} onChange={(event) => setStatus(event.target.value)}><option>전체 상태</option><option>청소중</option><option>정비 필요</option><option>충전중</option><option>대기중</option></select><select value={location} onChange={(event) => setLocation(event.target.value)}><option>전체 위치</option><option>제1활주로</option><option>제2활주로</option><option>격납고</option><option>충전 스테이션</option></select></div><div className="robot-list">{rows.map((robot) => <button className={`robot-list-row ${selected.id === robot.id ? "selected" : ""}`} key={robot.id} onClick={() => select(robot)}><RobotMark small /><div><b>{robot.name}</b><small>{robot.id}</small></div><Status value={robot.status} /><span>{robot.location}</span><span>배터리 <b>{robot.battery}%</b></span><span className="robot-distance"><UiIcon name="distance" size={14} /> {robot.distance} km</span></button>)}{rows.length === 0 && <div className="empty-state">조건에 맞는 로봇이 없습니다.</div>}</div></div><div className="panel parts"><PanelHeader title={`부품 상태 요약 (${selected.name})`} mock="mockRobotParts" action={<button onClick={() => navigate("parts")}>전체 보기</button>} /><p className="parts-priority-note">교체 임박 순 · 잔여 수명이 적은 부품부터</p><PartCards parts={prioritizeParts(mockRobotParts[selected.id]).slice(0, 4)} /></div></div><aside><div className="panel selected-detail"><PanelHeader title="선택된 로봇 상세 정보" mock="mockRobots" /><RobotMark /><h2>{selected.name}</h2><Status value={selected.status} /><dl><dt>로봇 ID</dt><dd>{selected.id}</dd><dt>현재 위치</dt><dd>{selected.location}</dd><dt>배터리</dt><dd>{selected.battery}%</dd><dt>누적 주행거리</dt><dd>{selected.distance} km</dd><dt>가동 시간</dt><dd>128시간 30분</dd></dl><button className="secondary" onClick={() => navigate("robot-detail")}>상세 보기</button></div><div className="panel timeline"><PanelHeader title={`최근 활동 · ${selected.name}`} mock="mockRobotActivities" />{activities.map((activity) => <div key={`${selected.id}-${activity.title}-${activity.time}`}><span className={`activity-icon ${activity.tone}`}>{activity.icon}</span><p><b>{activity.title}</b><small>{activity.time}</small><em>{activity.detail}</em></p></div>)}</div></aside></section></>; }
function PartCards({ parts }: { parts: Part[] }) { return <div className="part-grid">{parts.map((part) => <article key={part.serialNumber}><div className="part-card-head"><PartIcon iconKey={part.iconKey} label={part.name} /><div><b>{part.name}</b><small>부품 코드 · {part.id}</small></div></div><small className="part-serial">일련번호 (목) · {part.serialNumber}</small><small className="part-qr">QR 라벨 {part.qrSerial ?? "미발급"}</small><p>잔여 수명 <strong>{part.health}%</strong></p><Status value={part.state} /><progress value={part.health} max="100" /></article>)}</div>; }
function RobotDetail({ robot, parts, close }: { robot: Robot; parts: Part[]; close: () => void }) {
  return <>
    <div className="detail-toolbar"><button className="secondary close-button" onClick={close}>× 닫기</button><MockBadge name="mockRobots" /></div>
    <section className="detail-layout">
      <div className="panel detail-hero"><RobotMark name={robot.name} large /><h2>{robot.name}</h2><Status value={robot.status} /><p>{robot.id}</p></div>
      <div className="panel"><PanelHeader title="기기 상세 정보" mock="mockRobots" /><dl className="detail-dl"><dt>현재 위치</dt><dd>{robot.location}</dd><dt>배터리</dt><dd>{robot.battery}%</dd><dt>누적 주행거리</dt><dd>{robot.distance} km</dd><dt>가동 시간</dt><dd>128시간 30분</dd><dt>마지막 상태 변경</dt><dd>2026-05-20 14:25</dd></dl></div>
      <div className="panel detail-wide"><PanelHeader title="장착 부품" mock="mockRobotParts" /><PartCards parts={parts} /></div>
    </section>
  </>;
}
function PartsPage({ robot, parts, close, openOrders }: { robot: Robot; parts: Part[]; close: () => void; openOrders: () => void }) {
  return <>
    <div className="detail-toolbar"><div><button className="secondary close-button" onClick={close}>× 닫기</button><span className="crumb-inline">로봇 › {robot.name}</span></div><MockBadge name="mockRobotParts" /></div>
    <div className="panel"><PanelHeader title={"부품 전체 보기 · " + robot.name} mock="mockRobotParts" action={<button onClick={openOrders}>부품 구매 요청</button>} /><div className="parts-table">
      <div className="parts-table-head"><span>부품명</span><span>부품 코드</span><span>일련번호 (목)</span><span>QR 라벨</span><span>분류</span><span>상태</span><span>잔여 수명</span><span>교체 기준</span></div>
      {parts.map((part) => <div className="parts-table-row" key={part.serialNumber}><div className="parts-table-item"><PartIcon iconKey={part.iconKey} label={part.name} /><b>{part.name}</b></div><span>{part.id}</span><span>{part.serialNumber}</span><span>{part.qrSerial ?? "미발급"}</span><span>{part.type}</span><Status value={part.state} /><strong>{part.health}%</strong><span>{part.due}</span></div>)}
    </div></div>
  </>;
}

function Routes({ page, navigate }: { page: Page; navigate: (page: Page) => void }) {
  const [date, setDate] = useState("전체 날짜");
  const [robotId, setRobotId] = useState("전체 로봇");
  const [zone, setZone] = useState("전체 구역");
  const [status, setStatus] = useState("전체 상태");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(mockSessions[0].id);
  const filtered = mockSessions.filter((session) => (date === "전체 날짜" || session.date === date) && (robotId === "전체 로봇" || session.robotId === robotId) && (zone === "전체 구역" || session.zone === zone) && (status === "전체 상태" || session.status === status) && session.id.includes(query));
  const selected = filtered.find((item) => item.id === selectedId) ?? filtered[0];
  return <>
    <div className="tabs"><button className={page === "routes" ? "tab-active" : ""} onClick={() => navigate("routes")}>세션 목록</button><button className={page === "heatmap" ? "tab-active" : ""} onClick={() => navigate("heatmap")}>히트맵 분석</button></div>
    <div className="filters route-filter">
      <select value={date} onChange={(event) => setDate(event.target.value)}><option>전체 날짜</option><option>2026-05-20</option><option>2026-05-19</option><option>2026-05-18</option></select>
      <select value={robotId} onChange={(event) => setRobotId(event.target.value)}><option>전체 로봇</option>{mockRobots.map((robot) => <option value={robot.id} key={robot.id}>{robot.name}</option>)}</select>
      <select value={zone} onChange={(event) => setZone(event.target.value)}><option>전체 구역</option><option>제1활주로</option><option>제2활주로</option><option>격납고 B</option><option>충전 스테이션 1</option></select>
      <select value={status} onChange={(event) => setStatus(event.target.value)}><option>전체 상태</option>{Array.from(new Set(mockSessions.map((item) => item.status))).map((item) => <option key={item}>{item}</option>)}</select>
      <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="세션 ID 검색" />
    </div>
    {page === "heatmap" ? <Heatmap sessions={filtered} /> : <section className="route-layout"><div className="panel session-list">
      <PanelHeader title={`세션 목록 (${filtered.length})`} mock="mockSessions" />
      {filtered.map((session) => {
        const robot = mockRobots.find((item) => item.id === session.robotId)!;
        return <button className={`session ${selected?.id === session.id ? "selected" : ""}`} key={session.id} onClick={() => setSelectedId(session.id)}>
          <RobotMark small />
          <div><b>{session.id}</b><small><span className="session-robot-name">{robot.name}</span><span className="session-zone">{session.zone}</span></small><p><span>⌁ {session.distance} km</span><span>▣ {session.coverage}%</span><span>♙ {session.weight} kg</span></p></div>
          <Status value={session.status} />
        </button>;
      })}
      {filtered.length === 0 && <div className="empty-state">조건에 맞는 세션이 없습니다.</div>}
    </div><RouteDetail session={selected} /></section>}
  </>;
}
function RouteDetail({ session }: { session?: Session }) {
  if (!session) return <div className="panel empty-state">세션을 선택해 주세요.</div>;
  const robot = mockRobots.find((item) => item.id === session.robotId)!;
  const points = sessionPath(session);
  const metrics = sessionMetrics(session);
  const events = sessionEvents(session);
  const [sx, sy] = points[0], [ex, ey] = points[points.length-1];
  return <div className="panel route-detail">
    <div className="route-head"><div><h2>{session.id} <Status value={session.status} /></h2><p>{robot.name} · {session.zone} · {session.date} {session.start} ~ {session.end}</p></div></div>
    <div className="map"><img className="map-image" src="/maps/boramae-airfield-map-mock.svg" alt="활주로·유도로 예시 지도" /><span className="map-label">2D 주행 경로</span>
      <svg className="route-overlay" viewBox="0 0 1000 500" preserveAspectRatio="none" aria-label={`${session.id} 주행 경로`}><polyline points={points.map((point: number[]) => point.join(",")).join(" ")} fill="none" stroke="#124a9e" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />{points.filter((_: number[], i: number) => i % 3 === 0).map(([x,y]: number[], i: number) => <circle key={i} cx={x} cy={y} r="4" fill="white" stroke="#124a9e" strokeWidth="2" />)}<circle cx={sx} cy={sy} r="14" fill="#168b5a" stroke="white" strokeWidth="3" /><text x={sx} y={sy} textAnchor="middle" dominantBaseline="central" fill="white" fontSize="11">S</text><circle cx={ex} cy={ey} r="14" fill="#d94b4b" stroke="white" strokeWidth="3" /><text x={ex} y={ey} textAnchor="middle" dominantBaseline="central" fill="white" fontSize="11">E</text></svg>
      <div className="legend"><b>주행 경로</b><span><i style={{ background: "#124a9e" }} />선택 세션의 이동 동선</span><small>S 시작 · E 종료</small></div>
    </div>
    <h3>세션 요약</h3><div className="session-metrics"><Metric icon="distance" label="주행 거리" value={`${session.distance} km`} sub="해당 세션" /><Metric icon="coverage" label="커버리지" value={`${session.coverage}%`} sub="청소 구역 기준" /><Metric icon="debris" label="이물질 수거량" value={`${session.weight} kg`} sub="해당 세션" /><Metric icon="speed" label="평균 주행 속도" value={`${metrics.speed} km/h`} sub="거리 ÷ 실제 주행 시간" /><Metric icon="clock" label="세션 시간" value={`${metrics.duration}분`} sub={`${session.start} ~ ${session.end}`} /><Metric icon="pause" label="정지 시간" value={`${metrics.stopped}분`} sub="예시 세션 정지 기록" /></div>
    <div className="route-timeline"><h3>주행 이벤트 타임라인</h3><div className="timeline-track">{events.map((event, index) => <div className="timeline-event" key={index}><span className={`event-node event-${index}`}><UiIcon name={event.icon as UiIconName} size={15} /></span><small>{event.time}</small><b>{event.label}</b></div>)}</div></div>
  </div>;
}
function Heatmap({ sessions }: { sessions: Session[] }) {
  const average = sessions.length ? Math.round(sessions.reduce((sum, item) => sum + item.coverage, 0)/sessions.length) : 0;
  const counts = heatmapCells(sessions);
  const max = Math.max(1, ...counts);
  const occupied = counts.filter((count) => count > 0).length;
  return <section className="heatmap-layout"><div className="panel"><PanelHeader title="2D 히트맵" /><div className="heatmap"><img className="map-image" src="/maps/boramae-airfield-map-mock.svg" alt="활주로 예시 지도" />{counts.map((count, i) => <span key={i} data-visits={count} title={`구역 ${Math.floor(i/8)+1}-${i%8+1} · 경로 샘플 ${count}회`} style={{ opacity: count ? .15+.8*count/max : 0 }} />)}</div><div className="heat-legend"><span className="heat-low" /> 낮은 주행 밀도 <span className="heat-high" /> 높은 주행 밀도</div>{!sessions.length && <p className="empty-state">조건에 맞는 주행 경로가 없습니다.</p>}</div>
    <div className="panel"><PanelHeader title="히트맵 요약" /><div className="heat-summary"><Metric icon="clipboard" label="분석 세션" value={`${sessions.length}건`} sub="현재 필터 기준" /><Metric icon="coverage" label="평균 커버리지" value={`${average}%`} sub="선택 세션 평균" /><Metric icon="distance" label="총 주행거리" value={`${sessions.reduce((sum, item) => sum+item.distance, 0).toFixed(1)} km`} sub="선택 세션 합계" /><Metric icon="routes" label="경로 통과 격자" value={`${occupied} / 48`} sub="경로 좌표 기반" /></div><p className="heat-explanation">선택한 세션의 2D 경로를 같은 간격으로 샘플링해 격자별 통과 밀도를 표시합니다. 색은 현재 검색 결과 내 상대 밀도이며, 실제 체류시간을 뜻하지 않습니다.</p></div>
  </section>;
}

function History({ logs }: { logs: WorkLog[] }) {
  const [page, setPage] = useState(1);
  const [type, setType] = useState("전체 작업"), [robot, setRobot] = useState("전체 로봇"), [status, setStatus] = useState("전체 상태"), [query, setQuery] = useState(""), [from, setFrom] = useState(""), [to, setTo] = useState("");
  const [showStats, setShowStats] = useState(false);
  const filtered: WorkLog[] = filterWorkLogs(logs, { type, robot, status, query, from, to });
  const summary = workSummary(filtered);
  const pageCount = Math.max(1, Math.ceil(filtered.length/10));
  const currentPage = Math.min(page, pageCount);
  const rows = filtered.slice((currentPage-1)*10, currentPage*10);
  const resetPage = (action: () => void) => { action(); setPage(1); };
  const types = Array.from(new Set(logs.map((row) => row.type)));
  return <>
    <section className="history-head"><h2 className="page-heading">내 작업 기록</h2><button className="secondary" aria-expanded={showStats} onClick={() => setShowStats((value) => !value)}><UiIcon name="clipboard" size={16} /> {showStats ? "통계 닫기" : "통계 보기"}</button></section>
    <section className="metrics history-metrics"><Metric icon="clipboard" label="전체 작업" value={`${summary.total}건`} sub="현재 검색 조건" /><Metric icon="progress" label="진행 중" value={`${summary.active}건`} sub="현재 검색 조건" /><Metric icon="check" label="완료" value={`${summary.completed}건`} sub="현재 검색 조건" /><Metric icon="pauseCancel" label="보류 / 취소" value={`${summary.deferred}건`} sub="현재 검색 조건" /><Metric icon="clock" label="평균 작업 시간" value={`${summary.average}분`} sub="완료 작업 기준" /></section>
    <section className="panel history">
      <div className="filters history-filters">
        <select aria-label="작업 유형 필터" value={type} onChange={(e) => resetPage(() => setType(e.target.value))}><option>전체 작업</option>{types.map((value) => <option key={value}>{value}</option>)}</select>
        <select aria-label="작업 로봇 필터" value={robot} onChange={(e) => resetPage(() => setRobot(e.target.value))}><option>전체 로봇</option>{mockRobots.map((item) => <option key={item.id}>{item.name}</option>)}</select>
        <select aria-label="작업 상태 필터" value={status} onChange={(e) => resetPage(() => setStatus(e.target.value))}><option>전체 상태</option>{["완료", "진행 중", "보류", "취소"].map((value) => <option key={value}>{value}</option>)}</select>
        <input aria-label="작업 검색" value={query} onChange={(e) => resetPage(() => setQuery(e.target.value))} placeholder="작업명, 장소, 부품 일련번호 검색" />
        <label>시작일<input aria-label="작업 시작일" type="date" value={from} onChange={(e) => resetPage(() => setFrom(e.target.value))} /></label><label>종료일<input aria-label="작업 종료일" type="date" value={to} onChange={(e) => resetPage(() => setTo(e.target.value))} /></label>
        <button onClick={() => { setType("전체 작업"); setRobot("전체 로봇"); setStatus("전체 상태"); setQuery(""); setFrom(""); setTo(""); setPage(1); }}>초기화</button>
      </div>
      {from && to && from > to && <p role="alert">종료일을 시작일 이후로 선택해 주세요.</p>}
      {showStats && <div className="work-statistics"><h3>검색 결과 통계</h3><p>완료율 {summary.total ? Math.round(summary.completed/summary.total*100) : 0}% · 전체 {summary.total}건</p>{types.map((value) => { const count = filtered.filter((row) => row.type === value).length; return <div className="stat-row" key={value}><span>{value}</span><progress value={count} max={Math.max(summary.total,1)} /><b>{count}건</b></div>; })}</div>}
      <h3>작업 목록 ({filtered.length})</h3><div className="table-scroll"><table className="work-table"><thead><tr>{["작업 ID", "날짜", "작업 유형", "로봇", "작업 장소", "작업 내용", "부품 일련번호", "시작 시간", "종료 시간", "상태"].map((label) => <th key={label}>{label}</th>)}</tr></thead><tbody>{rows.map((row) => <tr key={row.id}><td>{row.id}</td><td>{row.date}</td><td>{row.type}</td><td>{row.robot}</td><td>{row.place}</td><td>{row.detail}</td><td>{row.serialNumber}</td><td>{row.start}</td><td>{row.end}</td><td><Status value={row.status} /></td></tr>)}</tbody></table></div>
      {!rows.length && <p className="empty-state">조건에 맞는 작업이 없습니다.</p>}
      <div className="pager"><button aria-label="이전 작업 페이지" disabled={currentPage === 1} onClick={() => setPage(currentPage-1)}>이전</button>{Array.from({ length: pageCount }, (_, i) => i+1).map((value) => <button aria-label={`작업 ${value}페이지`} aria-current={currentPage === value ? "page" : undefined} className={currentPage === value ? "active" : ""} key={value} onClick={() => setPage(value)}>{value}</button>)}<button aria-label="다음 작업 페이지" disabled={currentPage === pageCount} onClick={() => setPage(currentPage+1)}>다음</button></div>
    </section>
  </>;
}

function Notices({ selected, setSelected }: { selected: string | null; setSelected: (value: string | null) => void }) { const notice = mockNotices.find((item) => item.id === selected); return <><section className="page-intro"><div><h2 className="page-heading">공지사항</h2><MockBadge name="mockNotices" /></div><p>시스템 업데이트와 운영 안내를 확인할 수 있습니다.</p></section><section className="notice-layout"><div className="panel notice-list">{mockNotices.map((item) => <button key={item.id} className={selected === item.id ? "selected" : ""} onClick={() => setSelected(item.id)}><span className="notice-category">{item.category}</span><b>{item.title}</b><small>{item.date}</small></button>)}</div><div className="panel notice-detail">{notice ? <><div className="detail-toolbar"><span className="notice-category">{notice.category}</span><button className="close-button" onClick={() => setSelected(null)}>×</button></div><h2>{notice.title}</h2><time>{notice.date}</time><p>{notice.body}</p></> : <div className="empty-state">공지사항을 선택해 주세요.</div>}</div></section></>; }
function Settings({ density, setDensity, alerts, setAlerts }: { density: string; setDensity: (value: string) => void; alerts: { maintenance: boolean; task: boolean }; setAlerts: (value: { maintenance: boolean; task: boolean }) => void }) { return <><section className="page-intro"><div><h2 className="page-heading">설정</h2><p>로컬 데모 환경의 사용자 환경을 설정합니다.</p></div><MockBadge name="localStorageSettings" /></section><section className="settings-grid"><div className="panel"><PanelHeader title="내 계정" mock="mockUser" /><div className="account-card"><span className="avatar">최</span><div><b>최준수 병장</b><small>Operator · 제11전투비행단</small><small>계정 정보 수정은 개발 예정입니다.</small></div></div></div><div className="panel"><PanelHeader title="알림 설정" mock="localSettings" /><label className="setting-row"><span><b>정비 교체 알림</b><small>부품 수명이 낮아지면 알림 표시</small></span><input type="checkbox" checked={alerts.maintenance} onChange={(event) => setAlerts({ ...alerts, maintenance: event.target.checked })} /></label><label className="setting-row"><span><b>작업 상태 알림</b><small>내 작업의 완료·보류 상태 표시</small></span><input type="checkbox" checked={alerts.task} onChange={(event) => setAlerts({ ...alerts, task: event.target.checked })} /></label></div><div className="panel"><PanelHeader title="화면 표시" mock="localSettings" /><label className="setting-row"><span><b>화면 밀도</b><small>목록과 카드의 간격을 조정합니다.</small></span><select value={density} onChange={(event) => setDensity(event.target.value)}><option value="comfortable">편안하게</option><option value="compact">촘촘하게</option></select></label></div><div className="panel"><PanelHeader title="데이터 상태" mock="localDemo" /><div className="planned-list"><p><b>현재 모드</b><span>로컬 목업</span></p><p><b>DB 연결</b><span className="planned">개발 예정</span></p><p><b>외부 연동</b><span>사용하지 않음</span></p><p><b>교체 대상</b><span>mockRobots · mockSessions · mockWorkLogs</span></p></div></div></section></>; }
