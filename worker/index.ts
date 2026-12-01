/** Cloudflare Worker entry point for the vinext-starter template. */
import { handleImageOptimization, DEFAULT_DEVICE_SIZES, DEFAULT_IMAGE_SIZES } from "vinext/server/image-optimization";
import handler from "vinext/server/app-router-entry";

interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  BORAMAE_LOGIN_USERNAME?: string;
  BORAMAE_LOGIN_PASSWORD?: string;
  BORAMAE_SESSION_SECRET?: string;
  IMAGES: {
    input(stream: ReadableStream): {
      transform(options: Record<string, unknown>): {
        output(options: { format: string; quality: number }): Promise<{ response(): Response }>;
      };
    };
  };
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

// Image security config. SVG sources with .svg extension auto-skip the
// optimization endpoint on the client side (served directly, no proxy).
// To route SVGs through the optimizer (with security headers), set
// dangerouslyAllowSVG: true in next.config.js and uncomment below:
// const imageConfig: ImageConfig = { dangerouslyAllowSVG: true };

const worker = {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    const authResponse = await handleDemoAuth(request, env);
    if (authResponse) return authResponse;

    if (url.pathname === "/_vinext/image") {
      const allowedWidths = [...DEFAULT_DEVICE_SIZES, ...DEFAULT_IMAGE_SIZES];
      return handleImageOptimization(request, {
        fetchAsset: (path) => env.ASSETS.fetch(new Request(new URL(path, request.url))),
        transformImage: async (body, { width, format, quality }) => {
          const result = await env.IMAGES.input(body).transform(width > 0 ? { width } : {}).output({ format, quality });
          return result.response();
        },
      }, allowedWidths);
    }

    return handler.fetch(request, env, ctx);
  },
};

export default worker;

const sessionCookieName = "boramae_demo_session";
const sessionLifetimeSeconds = 8 * 60 * 60;
const encoder = new TextEncoder();

async function handleDemoAuth(request: Request, env: Env): Promise<Response | null> {
  const url = new URL(request.url);
  if (!url.pathname.startsWith("/api/demo-auth/")) return null;
  const baseHeaders = { "Cache-Control": "no-store", "Content-Type": "application/json; charset=utf-8" };
  const respond = (body: Record<string, unknown>, status = 200, extra: Record<string, string> = {}) =>
    new Response(JSON.stringify(body), { status, headers: { ...baseHeaders, ...extra } });

  if (url.pathname === "/api/demo-auth/session" && request.method === "GET") {
    const username = await readSession(request, env);
    return respond({ authenticated: Boolean(username), ...(username ? { username } : {}) });
  }
  if (url.pathname === "/api/demo-auth/login" && request.method === "POST") {
    const origin = request.headers.get("Origin");
    if (origin && origin !== url.origin) return respond({ message: "요청을 확인할 수 없습니다." }, 403);
    if (!env.BORAMAE_LOGIN_USERNAME || !env.BORAMAE_LOGIN_PASSWORD || !env.BORAMAE_SESSION_SECRET) {
      return respond({ message: "로그인 설정이 완료되지 않았습니다." }, 503);
    }
    let body: { username?: unknown; password?: unknown };
    try {
      const rawBody = await request.text();
      if (rawBody.length > 4096) return respond({ message: "요청이 너무 큽니다." }, 413);
      body = JSON.parse(rawBody) as { username?: unknown; password?: unknown };
    } catch {
      return respond({ message: "로그인 정보를 확인해 주세요." }, 400);
    }
    const username = typeof body.username === "string" ? body.username : "";
    const password = typeof body.password === "string" ? body.password : "";
    const [validUsername, validPassword] = await Promise.all([
      secureEqual(username, env.BORAMAE_LOGIN_USERNAME),
      secureEqual(password, env.BORAMAE_LOGIN_PASSWORD),
    ]);
    if (!validUsername || !validPassword) return respond({ message: "아이디 또는 비밀번호를 확인해 주세요." }, 401);
    const token = await createSession(username, env.BORAMAE_SESSION_SECRET);
    const secure = url.protocol === "https:" ? "; Secure" : "";
    return respond({ authenticated: true, username }, 200, {
      "Set-Cookie": sessionCookieName + "=" + token + "; Path=/; HttpOnly; SameSite=Lax; Max-Age=" + sessionLifetimeSeconds + secure,
    });
  }
  if (url.pathname === "/api/demo-auth/logout" && request.method === "POST") {
    const origin = request.headers.get("Origin");
    if (origin && origin !== url.origin) return respond({ message: "요청을 확인할 수 없습니다." }, 403);
    const secure = url.protocol === "https:" ? "; Secure" : "";
    return respond({ authenticated: false }, 200, {
      "Set-Cookie": sessionCookieName + "=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0" + secure,
    });
  }
  return respond({ message: "요청을 찾을 수 없습니다." }, 404);
}

async function secureEqual(left: string, right: string): Promise<boolean> {
  const [leftDigest, rightDigest] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(left)),
    crypto.subtle.digest("SHA-256", encoder.encode(right)),
  ]);
  const leftBytes = new Uint8Array(leftDigest);
  const rightBytes = new Uint8Array(rightDigest);
  let difference = 0;
  for (let index = 0; index < leftBytes.length; index += 1) difference |= leftBytes[index] ^ rightBytes[index];
  return difference === 0;
}

async function createSession(username: string, secret: string): Promise<string> {
  const expiresAt = Math.floor(Date.now() / 1000) + sessionLifetimeSeconds;
  const payload = encodeBase64Url(encoder.encode(JSON.stringify({ username, expiresAt })));
  const signature = await crypto.subtle.sign("HMAC", await sessionKey(secret), encoder.encode(payload));
  return payload + "." + encodeBase64Url(new Uint8Array(signature));
}

async function readSession(request: Request, env: Env): Promise<string | null> {
  if (!env.BORAMAE_LOGIN_USERNAME || !env.BORAMAE_SESSION_SECRET) return null;
  const cookie = request.headers.get("Cookie")?.split(";").map((value) => value.trim()).find((value) => value.startsWith(sessionCookieName + "="));
  const token = cookie?.slice(sessionCookieName.length + 1);
  if (!token) return null;
  try {
    const [payload, encodedSignature, extra] = token.split(".");
    if (!payload || !encodedSignature || extra) return null;
    const signature = decodeBase64Url(encodedSignature);
    const valid = await crypto.subtle.verify("HMAC", await sessionKey(env.BORAMAE_SESSION_SECRET), signature, encoder.encode(payload));
    if (!valid) return null;
    const claims = JSON.parse(new TextDecoder().decode(decodeBase64Url(payload))) as { username?: unknown; expiresAt?: unknown };
    if (claims.username !== env.BORAMAE_LOGIN_USERNAME || typeof claims.expiresAt !== "number" || claims.expiresAt <= Math.floor(Date.now() / 1000)) return null;
    return claims.username;
  } catch {
    return null;
  }
}

async function sessionKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

function encodeBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function decodeBase64Url(value: string): Uint8Array {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(base64 + "=".repeat((4 - (base64.length % 4)) % 4));
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}
