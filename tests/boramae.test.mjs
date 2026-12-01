import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);
  return worker.fetch(new Request("http://localhost/", { headers: { accept: "text/html" } }), {
    ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) },
  }, { waitUntil() {}, passThroughOnException() {} });
}

test("serves the Boramae maintenance app shell", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);
  const html = await response.text();
  assert.match(html, /<title>보라매 로봇 정비 관리<\/title>/);
  assert.match(html, /로그인 상태를 확인하고 있습니다/);
  assert.doesNotMatch(html, /Your site is taking shape|Starter Project/);
});

test("includes the purchase lifecycle, linked forms, and future schema notes", async () => {
  const [page, orders, schema, pdf] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/order-management.tsx", import.meta.url), "utf8"),
    readFile(new URL("../docs/database-schema.md", import.meta.url), "utf8"),
    readFile(new URL("../public/forms/01_로봇부품_구매요청서.pdf", import.meta.url)),
  ]);
  assert.match(page, /id: "orders", label: "구매 · 서식"/);
  assert.match(orders, /구매 요청 등록/);
  assert.match(orders, /견적 비교 기록 완료/);
  assert.match(orders, /검수 완료 기록/);
  assert.match(orders, /지급 완료 기록/);
  assert.match(orders, /boramae-mock-purchase-requests/);
  assert.match(orders, /실제 발주, 계약 체결, 전자결재 또는 대금 지급을 수행하지 않습니다/);
  assert.match(schema, /purchase_requests/);
  assert.match(schema, /현재 D1 마이그레이션이나 API에는 포함하지 않는다/);
  assert.ok(pdf.byteLength > 10_000, "purchase request template PDF should be present");
});
