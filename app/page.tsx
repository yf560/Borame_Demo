"use client";

import { useMemo, useState } from "react";

type Page = "dashboard" | "maintenance" | "robots" | "routes" | "history";
type Robot = { id: string; name: string; status: string; location: string; battery: number; distance: number; health: number };

const robots: Robot[] = [
  { id: "ROBOT-01", name: "보라매 1호기", status: "청소중", location: "제1활주로 · 구역 A-1", battery: 82, distance: 41.2, health: 78 },
  { id: "ROBOT-02", name: "보라매 2호기", status: "정비 필요", location: "격납고 B", battery: 45, distance: 28.7, health: 7 },
  { id: "ROBOT-03", name: "보라매 3호기", status: "충전중", location: "충전 스테이션 1", battery: 21, distance: 15.3, health: 62 },
  { id: "ROBOT-04", name: "보라매 4호기", status: "대기중", location: "제2활주로 · 구역 B-2", battery: 97, distance: 63.8, health: 91 },
];

const workRows = [
  ["TASK-20260520-028", "부품 수거", "보라매 1호기", "제1활주로", "Gecko 패치 SP5 수거", "10:15", "10:52", "완료"],
  ["TASK-20260520-027", "정비 지원", "보라매 2호기", "격납고 B", "배터리 교체 지원", "09:22", "10:05", "완료"],
  ["TASK-20260520-026", "부품 배송", "보라매 3호기", "충전 스테이션", "Gecko 패치 SP3 배송", "08:45", "09:15", "완료"],
  ["TASK-20260520-025", "정비 지원", "보라매 1호기", "격납고 A", "모터 패치 교체 지원", "08:10", "진행 중", "진행 중"],
  ["TASK-20260520-024", "부품 수거", "보라매 4호기", "제2활주로", "메인 브러시 수거", "07:30", "-", "보류"],
];

const navItems: { id: Page; label: string; icon: string }[] = [
  { id: "dashboard", label: "대시보드", icon: "⌂" },
  { id: "maintenance", label: "정비", icon: "⌕" },
  { id: "robots", label: "로봇", icon: "▣" },
  { id: "routes", label: "동선 / 주행 로그", icon: "⌁" },
  { id: "history", label: "내 작업 기록", icon: "▤" },
];

function Status({ value }: { value: string }) {
  const kind = value === "완료" || value === "청소중" ? "good" : value === "정비 필요" ? "danger" : value === "충전중" ? "warn" : value === "진행 중" ? "active" : "idle";
  return <span className={`status ${kind}`}><i />{value}</span>;
}

function Metric({ icon, label, value, sub }: { icon: string; label: string; value: string; sub: string }) {
  return <article className="metric"><span className="metric-icon">{icon}</span><div><p>{label}</p><strong>{value}</strong><small>{sub}</small></div></article>;
}

function RobotMark({ small = false }: { small?: boolean }) { return <span className={`robot-mark ${small ? "small" : ""}`}>◉</span>; }

export default function Home() {
  const [page, setPage] = useState<Page>("dashboard");
  const [selected, setSelected] = useState(robots[0]);
  const [scanned, setScanned] = useState(["GECO-SP5-001", "GECO-SP3-002", "GECO-MOT-003"]);
  const [search, setSearch] = useState("");
  const [notices, setNotices] = useState(3);
  const title = navItems.find((item) => item.id === page)?.label ?? "대시보드";
  const filteredRobots = useMemo(() => robots.filter((robot) => robot.name.includes(search) || robot.id.includes(search)), [search]);
  const addScan = () => setScanned((items) => items.includes("GECO-BR-007") ? items : [...items, "GECO-BR-007"]);

  return <main className="app-shell">
    <aside className="sidebar">
      <div className="brand"><span className="crest">✦</span><div><b>제11전투비행단</b><small>정비 관리 시스템</small></div></div>
      <nav>{navItems.map((item) => <button key={item.id} className={page === item.id ? "nav active" : "nav"} onClick={() => setPage(item.id)}><span>{item.icon}</span>{item.label}</button>)}</nav>
      <div className="nav-divider" />
      <button className="nav"><span>⌁</span>공지사항</button><button className="nav"><span>⚙</span>설정</button>
      <div className="connection"><b><i />온라인</b><span>서버 연결 정상</span><small>2026-05-20 14:35:22</small></div>
    </aside>
    <section className="workspace">
      <header className="topbar"><button className="menu" aria-label="메뉴 열기">☰</button><h1>{title}</h1><div className="top-actions"><button className="bell" onClick={() => setNotices(0)} aria-label="알림 확인">♧{notices > 0 && <em>{notices}</em>}</button><span className="avatar">최</span><div className="profile"><b>최준수 병장</b><small>Operator　|　제11전투비행단</small></div><span>⌄</span></div></header>
      <div className="content">
        {page === "dashboard" && <Dashboard onPage={setPage} onRobot={setSelected} />}
        {page === "maintenance" && <Maintenance selected={selected} select={setSelected} scanned={scanned} addScan={addScan} />}
        {page === "robots" && <Robots selected={selected} select={setSelected} search={search} setSearch={setSearch} rows={filteredRobots} />}
        {page === "routes" && <Routes />}
        {page === "history" && <History />}
      </div>
    </section>
  </main>;
}

function Dashboard({ onPage, onRobot }: { onPage: (p: Page) => void; onRobot: (r: Robot) => void }) {
  return <><section className="welcome"><h2>환영합니다, 최준수 병장님</h2><p>오늘도 안전한 정비 작업 되시기 바랍니다.</p></section><section className="metrics"><Metric icon="▣" label="담당 로봇" value="4대" sub="전체 4대" /><Metric icon="⌕" label="정비 필요" value="1건" sub="즉시 확인 필요" /><Metric icon="▤" label="오늘 정비 완료" value="2건" sub="이번 주 5건" /><Metric icon="⌁" label="이번 주 주행 거리" value="42.7 km" sub="전체 로봇 합계" /></section><section className="dashboard-grid"><div className="panel robot-panel"><div className="panel-title"><h3>담당 로봇 상태</h3><button onClick={() => onPage("robots")}>전체 로봇 보기　›</button></div>{robots.map((robot) => <button className="robot-row" key={robot.id} onClick={() => { onRobot(robot); onPage("robots"); }}><RobotMark /><div><b>{robot.name}</b><Status value={robot.status} /><small>⌖　{robot.location}</small></div><div className="battery">배터리 {robot.battery}%<progress value={robot.battery} max="100" /></div></button>)}</div><div className="right-stack"><div className="panel"><div className="panel-title"><h3>알림</h3><button>전체 알림 보기　›</button></div><div className="alert"><span>⚠</span><div><b>보라매 2호기</b><p>SP5 패치 수명 93%<br />교체를 권장합니다.</p><small>2026-05-20 14:25</small></div><strong>›</strong></div></div><div className="panel compact"><div className="panel-title"><h3>최근 정비 기록</h3><button onClick={() => onPage("history")}>전체 기록 보기　›</button></div><table><thead><tr><th>날짜</th><th>로봇</th><th>작업 내용</th><th>부품</th></tr></thead><tbody>{workRows.slice(0, 4).map((row) => <tr key={row[0]}><td>05-20</td><td>{row[2]}</td><td>{row[4]}</td><td>{row[0].slice(-3)}</td></tr>)}</tbody></table></div><button className="quick-action" onClick={() => onPage("maintenance")}><span>▣</span><div><b>원터치 QR 정비 시작</b><small>QR 코드를 스캔하여 정비를 시작합니다.</small></div><strong>›</strong></button></div></section></>;
}

function Maintenance({ selected, select, scanned, addScan }: { selected: Robot; select: (r: Robot) => void; scanned: string[]; addScan: () => void }) {
  return <><div className="crumb">정비　›　QR 정비</div><h2 className="page-heading">QR 정비</h2><p className="page-copy">로봇을 선택하고 부품 패키지의 QR 코드를 스캔하여 정비를 진행하세요.</p><div className="stepper"><span className="done">✓　로봇 선택</span><span className="current">2　 QR 스캔</span><span>3　 정비 내용 확인</span><span>4　 완료</span></div><section className="maintenance-grid"><div className="panel"><h3>1. 정비할 로봇 선택</h3>{robots.map((robot) => <button key={robot.id} className={`select-robot ${selected.id === robot.id ? "selected" : ""}`} onClick={() => select(robot)}><RobotMark small /><div><b>{robot.name}</b><Status value={robot.status} /><small>⌖　{robot.location}</small></div><span>배터리 {robot.battery}%</span></button>)}<button className="secondary">↻　로봇 상태 새로고침</button></div><div className="panel scan-panel"><div className="scan-title"><h3>2. 부품 패키지 QR 스캔</h3><Status value="청소중" /></div><button className="scanner" onClick={addScan}><div className="scan-corners"><span /><span /><span /><span /></div><span className="qr">▦</span><b>카메라 스캔 영역</b><small>클릭하여 테스트 QR을 추가합니다</small></button><div className="scanner-tip">부품 패키지의 QR 코드를 스캔하세요.</div><h4>스캔된 부품 목록 ({scanned.length})</h4>{scanned.map((code, i) => <div className="scanned" key={code}><span>✓</span><b>{code}</b><small>{["Gecko 패치 SP5", "Gecko 패치 SP3", "Gecko 모터 패치", "메인 브러시"][i]}</small><time>10:42:{15 + i * 6}</time></div>)}</div><div className="maintenance-side"><div className="panel"><h3>선택된 로봇 정보</h3><div className="robot-detail"><RobotMark /><div><b>{selected.name}</b><p>로봇 ID　{selected.id}</p><p>현재 위치　{selected.location}</p><Status value={selected.status} /></div></div></div><div className="panel summary"><h3>정비 요약</h3><p>스캔된 부품 수 <b>{scanned.length}개</b></p><p>예상 소요 시간 <b>15분</b></p><p>작업자 <b>최준수 병장</b></p><p>정비 시작 시간 <b>10:42:10</b></p></div><button className="confirm">✓　정비 내용 확인 <strong>→</strong></button></div></section></>;
}

function Robots({ selected, select, search, setSearch, rows }: { selected: Robot; select: (r: Robot) => void; search: string; setSearch: (v: string) => void; rows: Robot[] }) {
  return <><h2 className="page-heading">로봇 현황</h2><section className="metrics robot-metrics"><Metric icon="▣" label="전체 로봇" value="4대" sub="전체 보유 로봇 수" /><Metric icon="●" label="가동 중" value="2대" sub="50%" /><Metric icon="!" label="정비 필요" value="1대" sub="25%" /><Metric icon="ϟ" label="충전 중" value="1대" sub="25%" /><Metric icon="—" label="오프라인" value="0대" sub="0%" /></section><section className="robots-layout"><div><div className="panel"><div className="panel-title"><h3>로봇 목록</h3></div><div className="filters"><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="⌕  로봇 이름 또는 ID 검색" /><button>전체 상태⌄</button><button>전체 위치⌄</button></div><div className="robot-list">{rows.map((robot) => <button className={`robot-list-row ${selected.id === robot.id ? "selected" : ""}`} key={robot.id} onClick={() => select(robot)}><RobotMark small /><div><b>{robot.name}</b><small>{robot.id}</small></div><Status value={robot.status} /><span>{robot.location}</span><span>배터리 <b>{robot.battery}%</b></span><span>{robot.distance} km</span><strong>›</strong></button>)}</div></div><div className="panel parts"><div className="panel-title"><h3>부품 상태 요약 ({selected.name})</h3><button>전체 보기</button></div><div className="part-grid">{[["Gecko 패치 SP5", "GECO-SP5-001", selected.health], ["Gecko 패치 SP3", "GECO-SP3-002", 62], ["Gecko 모터 패치", "GECO-MOT-003", 85], ["메인 브러시", "BRUSH-001", 91]].map(([name, id, health]) => <article key={String(id)}><b>{name}</b><small>{id}</small><p>수명 <strong>{health}%</strong></p><progress value={Number(health)} max="100" /></article>)}</div></div></div><aside><div className="panel selected-detail"><h3>선택된 로봇 상세 정보</h3><RobotMark /><h2>{selected.name}</h2><Status value={selected.status} /><dl><dt>로봇 ID</dt><dd>{selected.id}</dd><dt>현재 위치</dt><dd>{selected.location}</dd><dt>배터리</dt><dd>{selected.battery}%</dd><dt>누적 주행거리</dt><dd>{selected.distance} km</dd><dt>가동 시간</dt><dd>128시간 30분</dd></dl><button className="secondary">상세 보기</button></div><div className="panel timeline"><h3>최근 활동</h3>{["청소 작업 시작", "이물질 수거 완료", "충전 완료", "정기 점검 완료"].map((item, i) => <div key={item}><span>{["●", "▣", "ϟ", "⌕"][i]}</span><p><b>{item}</b><small>{i === 0 ? "10:30" : i === 1 ? "10:15" : "05-19"}</small></p></div>)}</div></aside></section></>;
}

function Routes() { const sessions = ["SESS-20260520-004", "SESS-20260520-003", "SESS-20260520-002", "SESS-20260520-001", "SESS-20260519-010"]; return <><div className="tabs"><b>세션 목록</b><span>히트맵 분석</span></div><div className="filters route-filter"><button>▣　2026-05-20⌄</button><button>전체 로봇⌄</button><button>전체 구역⌄</button><button>세션 상태⌄</button><button className="primary">⌕　검색</button></div><section className="route-layout"><div className="panel session-list"><h3>세션 목록 (8)</h3>{sessions.map((session, i) => <button className={i === 0 ? "session selected" : "session"} key={session}><RobotMark small /><div><b>{session}</b><small>보라매 {i + 1}호기　·　제1활주로</small><p>⌁　{[12.5, 8.7, 15.3, 6.2, 11.8][i]} km　　▣　{[92, 88, 95, 62, 90][i]}%　　♙　2.3 kg</p></div><Status value={i === 1 ? "정비 필요" : "정상"} /></button>)}</div><div className="panel route-detail"><div className="route-head"><div><h2>SESS-20260520-004　<Status value="정상" /></h2><p>보라매 1호기　·　제1활주로 (구역 A-1)　·　10:15 ~ 11:02</p></div><button>⇩　상세 데이터</button></div><div className="map"><span className="map-label">2D<br /><b>3D</b></span><div className="runway" /><div className="path one" /><div className="path two" /><div className="path three" /><span className="start">▶</span><span className="stop">■</span><div className="legend">속도 (km/h)<br /><i /> 0 ~ 2<br /><i /> 2 ~ 5<br /><i /> 5 ~ 8<br /><i /> 8 ~ 12</div></div><h3>세션 요약</h3><div className="session-metrics">{[["주행 거리", "12.5 km"], ["커버리지", "92%"], ["이물질 수거량", "2.3 kg"], ["평균 속도", "5.6 km/h"], ["주행 시간", "47분"], ["정지 시간", "3분 12초"]].map(([l, v]) => <Metric key={l} icon="" label={l} value={v} sub="전체 구역 기준" />)}</div><div className="timeline route-timeline"><h3>주행 이벤트 타임라인</h3><div className="line"><span>▶<small>10:15<br />시작</small></span><span>●<small>10:23<br />구역 진입</small></span><span>▣<small>10:37<br />이물질 수거</small></span><span>●<small>10:48<br />구역 이동</small></span><span>■<small>11:02<br />작업 종료</small></span></div></div></div></section></>;
}

function History() { return <><section className="history-head"><h2 className="page-heading">내 작업 기록</h2><button className="secondary">▥　통계 보기</button></section><section className="metrics"><Metric icon="▤" label="전체 작업" value="28건" sub="2026년 5월 기준" /><Metric icon="♙" label="진행 중" value="3건" sub="처리 필요" /><Metric icon="✓" label="완료" value="22건" sub="정상 처리" /><Metric icon="⌁" label="보류 / 취소" value="3건" sub="확인 필요" /><Metric icon="◷" label="평균 작업 시간" value="42분" sub="완료 작업 기준" /></section><section className="panel history"><div className="filters"><button>2026-05-13　~　2026-05-20⌄</button><button>전체 작업⌄</button><button>전체 로봇⌄</button><button>전체 상태⌄</button><input placeholder="⌕ 작업명, 장소 검색" /><button className="primary">검색</button></div><h3>작업 목록 (28)</h3><div className="table-scroll"><table className="work-table"><thead><tr>{["작업 ID", "작업 유형", "로봇", "작업 장소", "작업 내용", "시작 시간", "종료 시간", "소요 시간", "상태"].map((label) => <th key={label}>{label}</th>)}</tr></thead><tbody>{workRows.map((row) => <tr key={row[0]}>{row.map((item, i) => <td key={i}>{i === 7 ? <Status value={item} /> : item}</td>)}</tr>)}</tbody></table></div><div className="pager">‹　 <b>1</b>　2　3　 ›</div></section></>;
}
