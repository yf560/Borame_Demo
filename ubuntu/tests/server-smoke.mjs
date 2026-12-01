import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import { cpSync } from "node:fs";

const socket = createServer();
socket.listen(0, "127.0.0.1");
await once(socket, "listening");
const port = socket.address().port;
await new Promise((resolve) => socket.close(resolve));
const origin = `http://127.0.0.1:${port}`;
const standalone = process.argv.includes("--standalone");
if (standalone) {
  cpSync(new URL("../public/", import.meta.url), new URL("../.next/standalone/public/", import.meta.url), { recursive: true });
  cpSync(new URL("../.next/static/", import.meta.url), new URL("../.next/standalone/.next/static/", import.meta.url), { recursive: true });
}
const command = standalone ? [fileURLToPath(new URL("../.next/standalone/server.js", import.meta.url))] : [fileURLToPath(new URL("../node_modules/next/dist/bin/next", import.meta.url)), "start", "--hostname", "127.0.0.1", "--port", String(port)];
const app = spawn(process.execPath, command, {
  cwd: fileURLToPath(new URL("../", import.meta.url)),
  env: { ...process.env, PORT: String(port), HOSTNAME: "127.0.0.1", APP_ORIGIN: origin, BORAMAE_LOGIN_USERNAME: "smoke-user", BORAMAE_LOGIN_PASSWORD: "smoke-password", BORAMAE_SESSION_SECRET: "smoke-secret-".repeat(6), NEXT_TELEMETRY_DISABLED: "1" },
  stdio: ["ignore", "pipe", "pipe"],
});
let output = "";
app.stdout.on("data", (chunk) => { output += chunk; });
app.stderr.on("data", (chunk) => { output += chunk; });
try {
  let healthy = false;
  for (let attempt = 0; attempt < 150; attempt++) {
    if (app.exitCode !== null) throw new Error(output);
    try { healthy = (await fetch(`${origin}/api/health`)).ok; } catch { /* Wait for this owned server to bind. */ }
    if (healthy) break;
    await delay(200);
  }
  assert.ok(healthy, output);
  const html = await (await fetch(origin)).text();
  assert.match(html, /보라매 로봇 정비 관리/);
  assert.match(html, /로그인 상태를 확인하고 있습니다/);
  assert.deepEqual(await (await fetch(`${origin}/api/demo-auth/session`)).json(), { authenticated: false });
  const login = await fetch(`${origin}/api/demo-auth/login`, { method: "POST", headers: { origin, "Content-Type": "application/json" }, body: JSON.stringify({ username: "smoke-user", password: "smoke-password" }) });
  assert.equal(login.status, 200);
  const cookie = login.headers.get("set-cookie").split(";")[0];
  assert.equal((await (await fetch(`${origin}/api/demo-auth/session`, { headers: { cookie } })).json()).authenticated, true);
  assert.equal((await fetch(`${origin}/api/demo-auth/logout`, { method: "POST", headers: { origin, cookie } })).status, 200);
  for (const path of ["/qr/arduino-uno-r4-wifi.png", "/robots/boramae-cleaning-robot-cute-v2.png", "/maps/boramae-airfield-map-mock.svg", "/forms/purchase-request-template.csv", "/forms/maintenance-request-template.csv", "/forms/delivery-inspection-template.csv", `/forms/${encodeURIComponent("01_로봇부품_구매요청서.pdf")}`]) {
    const response = await fetch(`${origin}${path}`);
    assert.equal(response.status, 200, path);
    assert.ok((await response.arrayBuffer()).byteLength > 0, path);
  }
  console.log("HTTP smoke passed: page, health, login/session/logout, robot/map/QR images, PDF and CSV files.");
} finally {
  app.kill();
  if (app.exitCode === null) await once(app, "exit");
}
