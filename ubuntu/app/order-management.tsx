"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";

type Product = { code: string; name: string; category: string; price: number; unit: string; description: string };
type Line = { code: string; name: string; quantity: number; unitPrice: number };
type Stage = "견적 비교" | "발주 기록" | "납품 대기" | "검수 완료" | "지급 대기" | "정산 완료";
type Request = {
  id: string; createdAt: string; organization: string; department: string; applicant: string;
  budgetDepartment: string; budgetCode: string; destination: string; dueDate: string;
  reasonType: string; reason: string; robot: string; lines: Line[]; supplyAmount: number; vat: number; total: number;
  approval: "승인 대기" | "승인 완료" | "반려"; approvalNote: string; stage: Stage | null;
  vendor: string; quoteAmount: number | null; poNumber: string; promisedDate: string;
  deliveryDate: string; inspectionNote: string; paymentDate: string; paymentReference: string;
};
type PrintKind = "구매요청서" | "견적요청서" | "발주서" | "납품검수확인서" | "부품정비요청서";

const mockProducts: Product[] = [
  { code: "ROBOT-BASE-001", name: "보라매 자율주행 청소 로봇 본체", category: "기계 본체", price: 9800000, unit: "대", description: "임의 데모 기준가 · 실제 공급 견적 확인 필요" },
  { code: "MOT-001", name: "구동 모터", category: "구동계", price: 320000, unit: "개", description: "상태 점검 후 교체 · 목 단가" },
  { code: "TRK-001", name: "타이어 · 구동 트랙", category: "구동계 / 소모품", price: 180000, unit: "개", description: "마모·균열 발생 시 교체 · 목 단가" },
  { code: "BAT-001", name: "4S LiFePO₄ 배터리팩", category: "전원", price: 540000, unit: "팩", description: "제조사 수명 기준 확인 필요 · 목 단가" },
  { code: "CMP-001", name: "Jetson Orin Nano", category: "제어 / 컴퓨팅", price: 690000, unit: "개", description: "부팅·발열 점검 후 교체 · 목 단가" },
  { code: "CAM-001", name: "전방 카메라 모듈", category: "인지 센서", price: 210000, unit: "개", description: "영상·초점 이상 시 교체 · 목 단가" },
  { code: "WIR-001", name: "배선 · 커넥터 하네스", category: "전장", price: 85000, unit: "개", description: "피복·접촉 상태 점검 후 교체 · 목 단가" },
];
const mockPurchaseRequests: Request[] = [
  { id: "BOR-PR-2026-012", createdAt: "2026-05-20", organization: "보라매 데모 기관", department: "시설운영팀", applicant: "최준수", budgetDepartment: "운영예산팀", budgetCode: "소모품비(목)", destination: "납품 장소 입력", dueDate: "2026-06-10", reasonType: "정비·수리", reason: "구동 트랙 마모에 따른 교체분 보충", robot: "보라매 2호기", lines: [{ code: "TRK-001", name: "타이어 · 구동 트랙", quantity: 2, unitPrice: 180000 }], supplyAmount: 360000, vat: 36000, total: 396000, approval: "승인 대기", approvalNote: "", stage: null, vendor: "", quoteAmount: null, poNumber: "", promisedDate: "", deliveryDate: "", inspectionNote: "", paymentDate: "", paymentReference: "" },
  { id: "BOR-PR-2026-011", createdAt: "2026-05-19", organization: "보라매 데모 기관", department: "시설운영팀", applicant: "박민수", budgetDepartment: "운영예산팀", budgetCode: "소모품비(목)", destination: "납품 장소 입력", dueDate: "2026-06-03", reasonType: "소모품 보충", reason: "정기 교체용 구동 부품 재고 확보", robot: "보라매 1호기", lines: [{ code: "MOT-001", name: "구동 모터", quantity: 1, unitPrice: 320000 }, { code: "TRK-001", name: "타이어 · 구동 트랙", quantity: 2, unitPrice: 180000 }], supplyAmount: 680000, vat: 68000, total: 748000, approval: "승인 완료", approvalNote: "부서 검토 완료 (목)", stage: "견적 비교", vendor: "", quoteAmount: null, poNumber: "", promisedDate: "", deliveryDate: "", inspectionNote: "", paymentDate: "", paymentReference: "" },
  { id: "BOR-PR-2026-010", createdAt: "2026-05-18", organization: "보라매 데모 기관", department: "시설운영팀", applicant: "최준수", budgetDepartment: "자산취득비(목)", budgetCode: "자산취득비", destination: "납품 장소 입력", dueDate: "2026-06-01", reasonType: "신규 도입", reason: "로봇 운용 시범 확대용 본체 도입 검토", robot: "공용 / 신규 자산", lines: [{ code: "ROBOT-BASE-001", name: "보라매 자율주행 청소 로봇 본체", quantity: 1, unitPrice: 9800000 }], supplyAmount: 9800000, vat: 980000, total: 10780000, approval: "승인 완료", approvalNote: "예산 검토 완료 (목)", stage: "납품 대기", vendor: "데모 공급사", quoteAmount: 9800000, poNumber: "BOR-PO-2026-004", promisedDate: "2026-06-01", deliveryDate: "", inspectionNote: "", paymentDate: "", paymentReference: "" },
  { id: "BOR-PR-2026-009", createdAt: "2026-05-15", organization: "보라매 데모 기관", department: "시설운영팀", applicant: "이정훈", budgetDepartment: "소모품비(목)", budgetCode: "소모품비", destination: "납품 장소 입력", dueDate: "2026-05-25", reasonType: "소모품 보충", reason: "전방 카메라 교체분 구매", robot: "보라매 3호기", lines: [{ code: "CAM-001", name: "전방 카메라 모듈", quantity: 1, unitPrice: 210000 }], supplyAmount: 210000, vat: 21000, total: 231000, approval: "승인 완료", approvalNote: "승인 기록 (목)", stage: "정산 완료", vendor: "데모 공급사", quoteAmount: 210000, poNumber: "BOR-PO-2026-003", promisedDate: "2026-05-22", deliveryDate: "2026-05-22", inspectionNote: "수량·외관 확인 완료 (목)", paymentDate: "2026-05-29", paymentReference: "회계 지급 기록 (목)" },
];
const templateForms: { title: PrintKind; file: string; description: string }[] = [
  { title: "구매요청서", file: "01_로봇부품_구매요청서.pdf", description: "기관 내부 검토·예산 확인용" },
  { title: "견적요청서", file: "02_견적요청서.pdf", description: "업체에 조건·가격을 문의하는 문서" },
  { title: "발주서", file: "03_발주서.pdf", description: "승인 후 기관 절차에 따라 사용하는 양식" },
  { title: "납품검수확인서", file: "04_납품검수확인서.pdf", description: "납품 수량·상태 확인 기록" },
  { title: "부품정비요청서", file: "05_부품정비요청서.pdf", description: "로봇·부품 정비 요청 기록" },
];
const emptyRequest = () => ({ organization: "보라매 데모 기관", department: "시설운영팀", applicant: "최준수", budgetDepartment: "운영예산팀", budgetCode: "소모품비(목)", destination: "", dueDate: "", reasonType: "정비·수리", reason: "", robot: "", });
const csvForms = [
  { title: "구매요청서 CSV", file: "purchase-request-template.csv", description: "요청 정보·품목·금액 입력용" },
  { title: "부품정비요청서 CSV", file: "maintenance-request-template.csv", description: "로봇·단일 부품·정비 내용 기록용" },
  { title: "납품검수확인서 CSV", file: "delivery-inspection-template.csv", description: "납품·검수 수량과 판정 기록용" },
];
const today = () => { const date = new Date(); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`; };
const won = (amount: number) => `${amount.toLocaleString("ko-KR")}원`;
const stageNames = ["승인", "견적", "발주", "납품", "검수", "정산"];

export default function OrderManagement({ initialRobot }: { initialRobot: string }) {
  const [tab, setTab] = useState<"request" | "records" | "forms">("request");
  const [records, setRecords] = useState<Request[]>(() => {
    if (typeof window === "undefined") return mockPurchaseRequests;
    try {
      const saved = window.localStorage.getItem("boramae-mock-purchase-requests");
      const parsed: unknown = saved ? JSON.parse(saved) : null;
      return Array.isArray(parsed) ? parsed as Request[] : mockPurchaseRequests;
    } catch { return mockPurchaseRequests; }
  });
  const [cart, setCart] = useState<Record<string, number>>({ "TRK-001": 2 });
  const [form, setForm] = useState(emptyRequest);
  const [selectedId, setSelectedId] = useState("BOR-PR-2026-012");
  const [filter, setFilter] = useState("전체 상태");
  const [quoteVendor, setQuoteVendor] = useState("");
  const [quoteAmount, setQuoteAmount] = useState("");
  const [poNumber, setPoNumber] = useState("");
  const [promisedDate, setPromisedDate] = useState("");
  const [deliveryDate, setDeliveryDate] = useState("");
  const [inspectionNote, setInspectionNote] = useState("납품 수량 및 외관 이상 없음 (목)");
  const [paymentDate, setPaymentDate] = useState("");
  const [paymentReference, setPaymentReference] = useState("");
  const [printJob, setPrintJob] = useState<{ request: Request; kind: PrintKind } | null>(null);
  useEffect(() => { try { window.localStorage.setItem("boramae-mock-purchase-requests", JSON.stringify(records)); } catch { /* The current session still works when browser storage is unavailable. */ } }, [records]);
  useEffect(() => {
    if (!printJob) return;
    const previous = document.title;
    document.title = `${printJob.kind}_${printJob.request.id}`;
    const restore = () => { document.title = previous; setPrintJob(null); };
    window.addEventListener("afterprint", restore, { once: true });
    const timer = window.setTimeout(() => window.print(), 120);
    return () => { window.clearTimeout(timer); window.removeEventListener("afterprint", restore); };
  }, [printJob]);

  const selected = records.find((item) => item.id === selectedId) ?? records[0];
  const filtered = records.filter((item) => filter === "전체 상태" || (filter === "승인 대기" ? item.approval === "승인 대기" : filter === "승인 완료" ? item.approval === "승인 완료" : filter === "반려" ? item.approval === "반려" : item.stage === filter));
  const supplyAmount = mockProducts.reduce((sum, product) => sum + product.price * (cart[product.code] ?? 0), 0);
  const vat = Math.round(supplyAmount * 0.1);
  const total = supplyAmount + vat;
  const update = (id: string, patch: Partial<Request>) => setRecords((items) => items.map((item) => item.id === id ? { ...item, ...patch } : item));
  const setQuantity = (code: string, quantity: number) => setCart((items) => { const next = { ...items }; if (quantity <= 0) delete next[code]; else next[code] = Math.min(99, quantity); return next; });
  const submitRequest = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const lines = mockProducts.filter((product) => (cart[product.code] ?? 0) > 0).map((product) => ({ code: product.code, name: product.name, quantity: cart[product.code], unitPrice: product.price }));
    if (!lines.length) return;
    const day = today().replaceAll("-", "");
    const sequence = records.filter((item) => item.id.startsWith(`BOR-PR-${day}`)).length + 1;
    const request: Request = { ...emptyRequest(), ...form, id: `BOR-PR-${day}-${String(sequence).padStart(3, "0")}`, createdAt: today(), robot: form.robot || initialRobot || "공용 / 신규 자산", lines, supplyAmount, vat, total, approval: "승인 대기", approvalNote: "", stage: null, vendor: "", quoteAmount: null, poNumber: "", promisedDate: "", deliveryDate: "", inspectionNote: "", paymentDate: "", paymentReference: "" };
    setRecords((items) => [request, ...items]); setSelectedId(request.id); setTab("records");
  };
  const openPrint = (kind: PrintKind, request = selected) => { if (request) setPrintJob({ kind, request }); };
  const filteredStage = (item: Request) => item.approval !== "승인 완료" ? item.approval : item.stage ?? "승인 완료";

  return <div className="orders-page">
    <section className="page-intro order-intro"><div><h2 className="page-heading">구매 요청 · 주문 관리</h2><p>요청서 작성부터 기관의 발주·검수·정산 상태까지 한곳에서 기록합니다.</p></div><span className="mock-badge">DB 연결 예정 · mockPurchaseRequests</span></section>
    <div className="order-notice"><b>데모 기록 전용</b><span>가격·승인·납품·지급은 모두 임의 목값입니다. 이 화면은 실제 발주, 계약 체결, 전자결재 또는 대금 지급을 수행하지 않습니다.</span></div>
    <nav className="tabs order-tabs" aria-label="구매 관리 메뉴"><button className={tab === "request" ? "tab-active" : ""} onClick={() => setTab("request")}>상품 선택 · 구매 요청</button><button className={tab === "records" ? "tab-active" : ""} onClick={() => setTab("records")}>요청 / 주문 내역 <span className="order-count">{records.length}</span></button><button className={tab === "forms" ? "tab-active" : ""} onClick={() => setTab("forms")}>행정 서식</button></nav>
    {tab === "request" && <form className="order-request-layout" onSubmit={submitRequest}>
      <section className="panel order-products"><div className="panel-title"><div><h3>상품 카탈로그</h3><span className="mock-badge">DB 연결 예정 · mockProducts</span></div><span className="order-subtle">단가 기준: 부가세 별도</span></div>
        <div className="product-list">{mockProducts.map((product) => { const quantity = cart[product.code] ?? 0; return <article className={`product-option ${quantity ? "in-cart" : ""}`} key={product.code}><label className="product-check"><input type="checkbox" checked={quantity > 0} onChange={(event) => setQuantity(product.code, event.target.checked ? 1 : 0)} /><span><b>{product.name}</b><small>{product.code} · {product.category}</small><small>{product.description}</small></span></label><div className="product-purchase"><strong>{product.price ? won(product.price) : "무상 포함"}</strong><small>/{product.unit}</small>{quantity > 0 && <div className="quantity-control"><button type="button" aria-label={`${product.name} 수량 감소`} onClick={() => setQuantity(product.code, quantity - 1)}>−</button><output>{quantity}</output><button type="button" aria-label={`${product.name} 수량 증가`} onClick={() => setQuantity(product.code, quantity + 1)}>＋</button></div>}</div></article>; })}</div>
        <div className="software-included"><span>기본 소프트웨어 사용</span><b>0원 · 기본 제공</b><small>기계 본체와 기본 소프트웨어를 구분해 표시한 목업입니다.</small></div>
        <div className="order-total"><div><span>공급가액</span><b>{won(supplyAmount)}</b></div><div><span>부가가치세 (10% 예시)</span><b>{won(vat)}</b></div><div className="total-line"><span>합계</span><strong>{won(total)}</strong></div><small>세율·과세 여부·예산 처리는 실제 구매기관의 기준을 확인하세요.</small></div>
      </section>
      <section className="panel request-form"><div className="panel-title"><div><h3>구매 요청 정보</h3><span className="mock-badge">입력값은 이 브라우저 목업에만 저장</span></div></div>
        <div className="request-fields"><label>기관 / 고객사명<input required value={form.organization} onChange={(e) => setForm({ ...form, organization: e.target.value })} /></label><label>요청 부서<input required value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} /></label><label>요청자<input required value={form.applicant} onChange={(e) => setForm({ ...form, applicant: e.target.value })} /></label><label>예산 부서<input value={form.budgetDepartment} onChange={(e) => setForm({ ...form, budgetDepartment: e.target.value })} /></label><label>예산 과목<input value={form.budgetCode} onChange={(e) => setForm({ ...form, budgetCode: e.target.value })} /></label><label>관련 로봇<select value={form.robot || initialRobot} onChange={(e) => setForm({ ...form, robot: e.target.value })}><option value="공용 / 신규 자산">공용 / 신규 자산</option>{["보라매 1호기", "보라매 2호기", "보라매 3호기", "보라매 4호기"].map((name) => <option key={name}>{name}</option>)}</select></label><label>구매 사유<select value={form.reasonType} onChange={(e) => setForm({ ...form, reasonType: e.target.value })}>{["신규 도입", "기존 장비 교체", "정비·수리", "소모품 보충", "긴급 구매"].map((reason) => <option key={reason}>{reason}</option>)}</select></label><label>희망 납기일<input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} /></label><label className="field-wide">납품 장소<input placeholder="기관 내 납품 장소" value={form.destination} onChange={(e) => setForm({ ...form, destination: e.target.value })} /></label><label className="field-wide">구매 사유 / 참고사항<textarea required minLength={5} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="필요성, 수량 산출 근거, 호환성 등" /></label></div>
        <div className="request-footnote">요청 등록 후에도 기관 내부 결재·예산 확인·구매 방식 결정이 필요합니다. 특정 업체 선정 사유나 비교견적은 기관 기준에 맞춰 별도로 기록하세요.</div><button className="order-primary" type="submit" disabled={!supplyAmount}>구매 요청 등록 <span>→</span></button>
      </section>
    </form>}
    {tab === "records" && <section className="order-records-layout"><div className="panel order-record-list"><div className="panel-title"><div><h3>요청 / 주문 내역 ({filtered.length})</h3><span className="mock-badge">DB 연결 예정 · mockPurchaseRequests</span></div><select aria-label="상태 필터" value={filter} onChange={(e) => setFilter(e.target.value)}><option>전체 상태</option><option>승인 대기</option><option>승인 완료</option><option>반려</option>{stageNames.map((name) => <option key={name === "정산" ? "정산 완료" : name === "견적" ? "견적 비교" : name === "승인" ? "승인 완료" : name === "검수" ? "검수 완료" : name === "발주" ? "발주 기록" : "납품 대기"}>{name === "정산" ? "정산 완료" : name === "견적" ? "견적 비교" : name === "승인" ? "승인 완료" : name === "검수" ? "검수 완료" : name === "발주" ? "발주 기록" : "납품 대기"}</option>)}</select></div>
        <div className="order-record-items">{filtered.map((item) => <button key={item.id} className={`order-record-item ${item.id === selected?.id ? "selected" : ""}`} onClick={() => { setSelectedId(item.id); setQuoteVendor(item.vendor); setQuoteAmount(item.quoteAmount?.toString() ?? ""); setPoNumber(item.poNumber); setPromisedDate(item.promisedDate); setDeliveryDate(item.deliveryDate); setInspectionNote(item.inspectionNote || "납품 수량 및 외관 이상 없음 (목)"); setPaymentDate(item.paymentDate); setPaymentReference(item.paymentReference); }}><span className="request-id">{item.id}</span><b>{item.organization} · {item.lines.length}개 품목</b><small>{item.createdAt}　·　{item.robot}</small><span className={`request-status ${item.approval === "반려" ? "is-rejected" : item.stage === "정산 완료" ? "is-done" : item.approval === "승인 대기" ? "is-waiting" : ""}`}>{filteredStage(item)}</span><strong>{won(item.total)}</strong></button>)}{!filtered.length && <div className="empty-state">해당 상태의 구매 요청이 없습니다.</div>}</div>
      </div>
      {selected && <div className="panel order-record-detail"><div className="panel-title"><div><h3>{selected.id}</h3><span className="mock-badge">DB 연결 예정 · mockOrders</span></div><button className="order-print-button" onClick={() => openPrint("구매요청서", selected)}>요청서 인쇄 / PDF</button></div><p className="record-lead">{selected.organization} · {selected.department} · {selected.applicant}</p><div className="procurement-flow">{stageNames.map((name, index) => { const progress = selected.approval !== "승인 완료" ? 0 : ({ "견적 비교": 1, "발주 기록": 2, "납품 대기": 3, "검수 완료": 4, "지급 대기": 5, "정산 완료": 6 }[selected.stage ?? "견적 비교"]); const reached = index < progress; const current = index === progress && selected.stage !== "정산 완료"; return <span key={name} className={reached ? "reached" : current ? "current" : ""}><i>{reached ? "✓" : index + 1}</i>{name}</span>; })}</div>
        <div className="record-lines"><b>요청 품목</b>{selected.lines.map((line) => <p key={line.code}><span>{line.name}<small>{line.code} · {line.quantity}개 × {won(line.unitPrice)}</small></span><strong>{won(line.quantity * line.unitPrice)}</strong></p>)}<div><span>공급가액 / VAT</span><b>{won(selected.supplyAmount)} / {won(selected.vat)}</b></div><div className="record-total"><span>합계</span><strong>{won(selected.total)}</strong></div></div>
        <dl className="record-meta"><dt>요청 사유</dt><dd>{selected.reasonType} · {selected.reason}</dd><dt>예산 항목</dt><dd>{selected.budgetDepartment} / {selected.budgetCode}</dd><dt>로봇 / 납품처</dt><dd>{selected.robot} / {selected.destination}</dd><dt>승인 상태</dt><dd>{selected.approval}{selected.approvalNote && ` · ${selected.approvalNote}`}</dd>{selected.vendor && <><dt>견적 업체 / 금액</dt><dd>{selected.vendor} / {won(selected.quoteAmount ?? selected.total)}</dd></>}{selected.poNumber && <><dt>발주 기록</dt><dd>{selected.poNumber} · 납기 {selected.promisedDate || "미정"}</dd></>}{selected.deliveryDate && <><dt>납품 / 검수</dt><dd>{selected.deliveryDate} · {selected.inspectionNote}</dd></>}{selected.paymentDate && <><dt>회계 지급</dt><dd>{selected.paymentDate} · {selected.paymentReference}</dd></>}</dl>
        <OrderActions key={selected.id} request={selected} quoteVendor={quoteVendor} setQuoteVendor={setQuoteVendor} quoteAmount={quoteAmount} setQuoteAmount={setQuoteAmount} poNumber={poNumber} setPoNumber={setPoNumber} promisedDate={promisedDate} setPromisedDate={setPromisedDate} deliveryDate={deliveryDate} setDeliveryDate={setDeliveryDate} inspectionNote={inspectionNote} setInspectionNote={setInspectionNote} paymentDate={paymentDate} setPaymentDate={setPaymentDate} paymentReference={paymentReference} setPaymentReference={setPaymentReference} onUpdate={update} />
        <p className="order-legal-note">문서는 작성·승인·발주 권한을 대신하지 않습니다. PDF는 목업 출력물이며 실제 계약·발주 또는 지급 효력이 없습니다. 기관 공식 양식과 절차를 확인하세요.</p>
      </div>}</section>}
    {tab === "forms" && <section className="forms-page">
      <div className="panel form-library">
        <div className="panel-title"><div><h3>행정 서식함</h3><span className="mock-badge">DB 연결 예정 · mockForms</span></div><span className="order-subtle">기본 양식 · PDF / CSV</span></div>
        <p className="form-library-intro">PDF는 열어서 출력하고, CSV는 다운로드해 Excel에서 작성할 수 있습니다.</p>
        <div className="form-template-grid">
          {templateForms.map((item) => <article key={item.file} className="form-template"><span className="form-template-icon">PDF</span><div><b>{item.title}</b><small>{item.description}</small></div><a href={`/forms/${encodeURIComponent(item.file)}`} target="_blank" rel="noreferrer">양식 열기 ↗</a></article>)}
          {csvForms.map((item) => <article key={item.file} className="form-template"><span className="form-template-icon csv-icon">CSV</span><div><b>{item.title}</b><small>{item.description}</small></div><a href={`/forms/${item.file}`} download={item.file}>다운로드 ↓</a></article>)}
        </div>
      </div>
      <div className="panel generated-forms"><div className="panel-title"><div><h3>요청 건에 연결된 문서</h3><span className="mock-badge">mockPurchaseRequests</span></div><button onClick={() => setTab("records")}>내역에서 선택</button></div>{selected ? <><p>{selected.id} · {selected.organization} · 합계 {won(selected.total)}</p><div className="generated-form-actions">{templateForms.map((item) => <button key={item.title} onClick={() => openPrint(item.title, selected)}>{item.title} 미리보기 / 출력</button>)}</div></> : <div className="empty-state">먼저 구매 요청을 등록해 주세요.</div>}<div className="request-footnote">선택한 요청의 정보를 문서에 자동으로 채웁니다. 기관의 결재선과 문서번호 체계는 담당자에게 확인해 주세요.</div></div>
    </section>}
    {printJob && <div className="order-print-stage"><PrintableDocument request={printJob.request} kind={printJob.kind} /></div>}
  </div>;
}

function OrderActions({ request, quoteVendor, setQuoteVendor, quoteAmount, setQuoteAmount, poNumber, setPoNumber, promisedDate, setPromisedDate, deliveryDate, setDeliveryDate, inspectionNote, setInspectionNote, paymentDate, setPaymentDate, paymentReference, setPaymentReference, onUpdate }: {
  request: Request; quoteVendor: string; setQuoteVendor: (value: string) => void; quoteAmount: string; setQuoteAmount: (value: string) => void;
  poNumber: string; setPoNumber: (value: string) => void; promisedDate: string; setPromisedDate: (value: string) => void;
  deliveryDate: string; setDeliveryDate: (value: string) => void; inspectionNote: string; setInspectionNote: (value: string) => void;
  paymentDate: string; setPaymentDate: (value: string) => void; paymentReference: string; setPaymentReference: (value: string) => void;
  onUpdate: (id: string, patch: Partial<Request>) => void;
}) {
  if (request.approval === "승인 대기") return <div className="order-action-box"><b>기관 결재 상태 (목업)</b><small>데모 동작입니다. 실제 권한 검증·결재 알림은 연결되어 있지 않습니다.</small><div className="action-buttons"><button className="order-primary" onClick={() => onUpdate(request.id, { approval: "승인 완료", approvalNote: "부서장 검토·예산 확인 완료 (목)", stage: "견적 비교" })}>승인 기록 (목)</button><button className="order-secondary" onClick={() => onUpdate(request.id, { approval: "반려", approvalNote: "요청 사유 보완 필요 (목)" })}>반려 기록 (목)</button></div></div>;
  if (request.approval === "반려") return <div className="order-action-box"><b>반려된 요청</b><small>보완 후 새 구매 요청으로 다시 등록할 수 있습니다.</small></div>;
  if (request.stage === "견적 비교") return <div className="order-action-box"><b>견적 비교 기록</b><small>기관의 비교견적·구매 방식 결정 결과를 목업으로 기록합니다.</small><div className="action-inputs"><label>업체명<input value={quoteVendor} onChange={(e) => setQuoteVendor(e.target.value)} placeholder="데모 공급사" /></label><label>공급가액<input type="number" min="0" value={quoteAmount} onChange={(e) => setQuoteAmount(e.target.value)} placeholder={String(request.supplyAmount)} /></label></div><button className="order-primary" onClick={() => { if (!quoteVendor.trim()) return; onUpdate(request.id, { vendor: quoteVendor.trim(), quoteAmount: Number(quoteAmount || request.supplyAmount), stage: "발주 기록" }); }}>견적 비교 기록 완료 (목)</button></div>;
  if (request.stage === "발주 기록") return <div className="order-action-box"><b>발주 / 계약 대장 기록</b><small>이미 체결된 실제 문서번호를 적는 목업 단계입니다. 이 앱에서 계약이나 발주를 보내지 않습니다.</small><div className="action-inputs"><label>발주·계약 문서번호<input value={poNumber} onChange={(e) => setPoNumber(e.target.value)} placeholder="기관 문서번호 (목)" /></label><label>예정 납기일<input type="date" value={promisedDate} onChange={(e) => setPromisedDate(e.target.value)} /></label></div><button className="order-primary" onClick={() => { if (!poNumber.trim()) return; onUpdate(request.id, { poNumber: poNumber.trim(), promisedDate, stage: "납품 대기" }); }}>기록 후 납품 대기 전환 (목)</button></div>;
  if (request.stage === "납품 대기") return <div className="order-action-box"><b>납품·검수 결과 기록</b><small>실제 납품이 끝난 뒤 기관 담당자가 확인한 결과를 기록합니다.</small><div className="action-inputs"><label>납품 확인일<input type="date" value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} /></label><label>검수 메모<input value={inspectionNote} onChange={(e) => setInspectionNote(e.target.value)} /></label></div><button className="order-primary" onClick={() => { if (!deliveryDate) return; onUpdate(request.id, { deliveryDate, inspectionNote, stage: "검수 완료" }); }}>검수 완료 기록 (목)</button></div>;
  if (request.stage === "검수 완료") return <div className="order-action-box"><b>기관 회계 처리</b><small>검수 완료 후 기관의 지급 절차로 넘겼다는 상태만 기록합니다.</small><button className="order-primary" onClick={() => onUpdate(request.id, { stage: "지급 대기" })}>지급 대기 등록 (목)</button></div>;
  if (request.stage === "지급 대기") return <div className="order-action-box"><b>지급 상태 기록</b><small>계좌·카드 정보는 입력하지 않습니다. 실제 이체는 기관 회계 시스템에서 처리하세요.</small><div className="action-inputs"><label>회계 지급일<input type="date" value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} /></label><label>회계 전표 등 참조번호<input value={paymentReference} onChange={(e) => setPaymentReference(e.target.value)} placeholder="목업 참조번호" /></label></div><button className="order-primary" onClick={() => { if (!paymentDate) return; onUpdate(request.id, { paymentDate, paymentReference: paymentReference || "회계 지급 기록 (목)", stage: "정산 완료" }); }}>지급 완료 기록 (목)</button></div>;
  return <div className="order-action-box order-complete"><b>✓ 정산 완료로 기록됨</b><small>완료 상태만 보관합니다. 실제 지급 내역이 아닙니다.</small></div>;
}

function PrintableDocument({ request, kind }: { request: Request; kind: PrintKind }) {
  return <article className="print-document"><header><span>BORAMAE · DEMO</span><small>데모 목업 · 실제 계약/발주 효력 없음</small></header><h1>{kind}</h1><p className="print-document-subtitle">기관 내부 검토를 돕기 위한 예시 문서입니다. 공식 양식과 승인 절차를 확인해 주세요.</p><div className="print-document-meta"><span>문서번호<strong>{request.id}-{kind === "구매요청서" ? "01" : kind === "견적요청서" ? "02" : kind === "발주서" ? "03" : kind === "납품검수확인서" ? "04" : "05"}</strong></span><span>작성일<strong>{request.createdAt}</strong></span><span>처리 상태<strong>{request.approval} · {request.stage ?? "승인 전"}</strong></span></div><h2>요청 기본 정보</h2><table><tbody><tr><th>기관 / 부서</th><td>{request.organization} / {request.department}</td><th>요청자</th><td>{request.applicant}</td></tr><tr><th>예산 부서 / 과목</th><td>{request.budgetDepartment} / {request.budgetCode}</td><th>관련 로봇</th><td>{request.robot}</td></tr><tr><th>납품 장소</th><td>{request.destination || "미정"}</td><th>희망 납기</th><td>{request.dueDate || "미정"}</td></tr><tr><th>구매 사유</th><td colSpan={3}>{request.reasonType} · {request.reason}</td></tr></tbody></table><h2>구매 대상 및 금액</h2><table><thead><tr><th>품목 / 코드</th><th>수량</th><th>단가 (공급가)</th><th>공급가액</th></tr></thead><tbody>{request.lines.map((line) => <tr key={line.code}><td>{line.name}<small>{line.code}</small></td><td>{line.quantity}</td><td>{won(line.unitPrice)}</td><td>{won(line.quantity * line.unitPrice)}</td></tr>)}<tr><th colSpan={3}>공급가액</th><td>{won(request.supplyAmount)}</td></tr><tr><th colSpan={3}>부가가치세 (예시 10%)</th><td>{won(request.vat)}</td></tr><tr><th colSpan={3}>합계</th><td><b>{won(request.total)}</b></td></tr></tbody></table><h2>구매 진행 및 확인</h2><table><tbody><tr><th>견적 업체 / 금액</th><td>{request.vendor || "미기록"} / {request.quoteAmount == null ? "미기록" : won(request.quoteAmount)}</td><th>발주·계약 문서번호</th><td>{request.poNumber || "미기록"}</td></tr><tr><th>납품 / 검수일</th><td>{request.deliveryDate || "미기록"}</td><th>검수 의견</th><td>{request.inspectionNote || "미기록"}</td></tr><tr><th>회계 지급일 / 참조</th><td colSpan={3}>{request.paymentDate || "미기록"} / {request.paymentReference || "미기록"}</td></tr></tbody></table><div className="print-approval-box"><b>기관 내부 결재 확인란 (실제 서명·결재 아님)</b><span>요청자 __________　부서장 __________　예산 담당 __________　구매 담당 __________</span></div><footer>본 문서는 Boramae RaaS 데모가 목 데이터로 생성했습니다. 계약·발주·검수·지급을 대체하지 않으며, 실제 사용 전 기관 공식 서식·문서번호·세무·조달 절차를 확인해야 합니다.</footer></article>;
}
