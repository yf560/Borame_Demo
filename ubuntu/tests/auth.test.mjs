import assert from "node:assert/strict";
import test from "node:test";
import { createSession, handleDemoAuth, cookieName } from "../lib/demo-auth.mjs";
const env = { APP_ORIGIN: "https://boramae.test", BORAMAE_LOGIN_USERNAME: "test-user", BORAMAE_LOGIN_PASSWORD: "test-password", BORAMAE_SESSION_SECRET: "a".repeat(64) };
const post = (value, origin = env.APP_ORIGIN) => new Request("http://localhost:3000/api/demo-auth/login", { method: "POST", headers: { origin }, body: typeof value === "string" ? value : JSON.stringify(value) });
test("valid login creates secure HttpOnly session behind HTTPS proxy", async () => {
  const response = await handleDemoAuth(post({ username: "test-user", password: "test-password" }), env);
  assert.equal(response.status, 200);
  assert.match(response.headers.get("set-cookie"), /HttpOnly; SameSite=Lax; Max-Age=28800; Secure/);
  const session = await handleDemoAuth(new Request("http://localhost/api/demo-auth/session", { headers: { cookie: response.headers.get("set-cookie").split(";")[0] } }), env);
  assert.deepEqual(await session.json(), { authenticated: true, username: "test-user" });
});
test("rejects wrong password, foreign/missing Origin, malformed and oversized JSON", async () => {
  assert.equal((await handleDemoAuth(post({ username: "test-user", password: "wrong" }), env)).status, 401);
  assert.equal((await handleDemoAuth(post({}, "https://other.test"), env)).status, 403);
  assert.equal((await handleDemoAuth(new Request("http://localhost/api/demo-auth/login", { method: "POST", body: "{}" }), env)).status, 403);
  assert.equal((await handleDemoAuth(post("{"), env)).status, 400);
  assert.equal((await handleDemoAuth(post("x".repeat(4097)), env)).status, 413);
  assert.equal((await handleDemoAuth(post(null), env)).status, 401);
});
test("rejects expired/tampered sessions and logs out", async () => {
  for (const token of [createSession("test-user", env.BORAMAE_SESSION_SECRET, 1), createSession("other", env.BORAMAE_SESSION_SECRET), "broken.token"]) {
    const response = await handleDemoAuth(new Request("http://localhost/api/demo-auth/session", { headers: { cookie: `${cookieName}=${token}` } }), env);
    assert.deepEqual(await response.json(), { authenticated: false });
  }
  const response = await handleDemoAuth(new Request("http://localhost/api/demo-auth/logout", { method: "POST", headers: { origin: env.APP_ORIGIN } }), env);
  assert.match(response.headers.get("set-cookie"), /Max-Age=0; Secure/);
});
test("missing credentials fail closed", async () => {
  assert.equal((await handleDemoAuth(post({}), { APP_ORIGIN: env.APP_ORIGIN })).status, 503);
});
