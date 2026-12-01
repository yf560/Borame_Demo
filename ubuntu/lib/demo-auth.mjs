import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const cookieName = "boramae_demo_session";
const lifetime = 8 * 60 * 60;
const equal = (left, right) => timingSafeEqual(createHash("sha256").update(left).digest(), createHash("sha256").update(right).digest());

function readSession(request, env) {
  if (!env.BORAMAE_LOGIN_USERNAME || !env.BORAMAE_SESSION_SECRET) return null;
  const token = request.headers.get("cookie")?.split(";").map((value) => value.trim()).find((value) => value.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1);
  if (!token || token.length > 4096) return null;
  try {
    const [payload, signature, extra] = token.split(".");
    if (!payload || !signature || extra) return null;
    const expected = createHmac("sha256", env.BORAMAE_SESSION_SECRET).update(payload).digest("base64url");
    if (!equal(signature, expected)) return null;
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (claims.username !== env.BORAMAE_LOGIN_USERNAME || !Number.isFinite(claims.expiresAt) || claims.expiresAt <= Math.floor(Date.now() / 1000)) return null;
    return claims.username;
  } catch { return null; }
}

export function createSession(username, secret, expiresAt = Math.floor(Date.now() / 1000) + lifetime) {
  const payload = Buffer.from(JSON.stringify({ username, expiresAt })).toString("base64url");
  return `${payload}.${createHmac("sha256", secret).update(payload).digest("base64url")}`;
}

export async function handleDemoAuth(request, env = process.env) {
  const url = new URL(request.url);
  const respond = (body, status = 200, headers = {}) => Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
  let origin;
  try { origin = env.APP_ORIGIN ? new URL(env.APP_ORIGIN).origin : url.origin; }
  catch { return respond({ message: "서버 주소 설정을 확인해 주세요." }, 503); }
  const cookie = (token, maxAge) => `${cookieName}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${origin.startsWith("https:") ? "; Secure" : ""}`;
  if (request.method === "POST" && request.headers.get("origin") !== origin) return respond({ message: "요청을 확인할 수 없습니다." }, 403);
  if (url.pathname === "/api/demo-auth/session" && request.method === "GET") {
    const username = readSession(request, env);
    return respond({ authenticated: Boolean(username), ...(username ? { username } : {}) });
  }
  if (url.pathname === "/api/demo-auth/logout" && request.method === "POST") return respond({ authenticated: false }, 200, { "Set-Cookie": cookie("", 0) });
  if (url.pathname !== "/api/demo-auth/login" || request.method !== "POST") return respond({ message: "요청을 찾을 수 없습니다." }, 404);
  if (!env.BORAMAE_LOGIN_USERNAME || !env.BORAMAE_LOGIN_PASSWORD || !env.BORAMAE_SESSION_SECRET || env.BORAMAE_SESSION_SECRET.length < 32) return respond({ message: "로그인 설정이 완료되지 않았습니다." }, 503);
  let body;
  try {
    // Bound streaming reads too, including requests without Content-Length.
    const reader = request.body?.getReader();
    if (!reader) return respond({ message: "로그인 정보를 확인해 주세요." }, 400);
    const chunks = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 4096) { await reader.cancel(); return respond({ message: "요청이 너무 큽니다." }, 413); }
      chunks.push(Buffer.from(value));
    }
    body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch { return respond({ message: "로그인 정보를 확인해 주세요." }, 400); }
  if (!body || typeof body.username !== "string" || typeof body.password !== "string" || !equal(body.username, env.BORAMAE_LOGIN_USERNAME) || !equal(body.password, env.BORAMAE_LOGIN_PASSWORD)) return respond({ message: "아이디 또는 비밀번호를 확인해 주세요." }, 401);
  return respond({ authenticated: true, username: body.username }, 200, { "Set-Cookie": cookie(createSession(body.username, env.BORAMAE_SESSION_SECRET), lifetime) });
}
