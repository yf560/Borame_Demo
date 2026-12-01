import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

for (const [file, required] of [
  ["purchase-request-template.csv", ["문서번호", "수량", "공급가액_원", "부가세_원"]],
  ["maintenance-request-template.csv", ["문서번호", "로봇자산번호", "부품일련번호", "요청내용"]],
  ["delivery-inspection-template.csv", ["문서번호", "납품수량", "합격수량", "불합격수량", "검수자"]],
]) {
  test(`${file}: Korean Excel encoding and a matching empty input row`, async () => {
    const contents = await readFile(new URL(`../public/forms/${file}`, import.meta.url), "utf8");
    assert.equal(contents.charCodeAt(0), 0xfeff, "UTF-8 BOM keeps Korean column names readable in Excel");
    const [header, blank, ...remaining] = contents.slice(1).trimEnd().split(/\r?\n/);
    const columns = header.split(",");
    assert.equal(new Set(columns).size, columns.length, "column names must be unique");
    assert.equal(blank.split(",").length, columns.length, "input row must align with column names");
    assert.ok(blank.split(",").every((cell) => cell === ""), "template must not contain submitted data");
    assert.equal(remaining.length, 0);
    for (const name of required) assert.ok(columns.includes(name), `missing ${name}`);
  });
}
